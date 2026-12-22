// Playwright visual & layout audit — desktop (1440x900) + mobile (390x844).
// Run:  ADMIN_USER=admin ADMIN_PASS='...' TEST_PUBLIC_ID=xxxxx node tests/layout-audit.mjs
// Pages without env credentials are reported as SKIP (not FAIL).
import { mkdir } from 'node:fs/promises';

const BASE = (process.env.PORTAL_URL || 'http://localhost:5173').replace(/\/$/, '');
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 }
];
const issues = [];

function describe(el) {
  const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}` : '';
  return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}`;
}

async function auditPage(browser, { label, path, auth = false }) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    if (auth) {
      await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
      await page.locator('input[name="username"], input[autocomplete="username"]').first().fill(process.env.ADMIN_USER);
      await page.locator('input[type="password"]').first().fill(process.env.ADMIN_PASS);
      await page.getByRole('button', { name: /sign in/i }).first().click().catch(() => page.locator('button[type="submit"]').first().click());
      await page.waitForTimeout(800);
    }
    const response = await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const tag = `${label} @ ${vp.name} (${vp.width}x${vp.height})`;
    if (!response || response.status() >= 400) {
      issues.push(`${tag}: HTTP ${response?.status() ?? 'no response'} for ${path}`);
    } else {
      // 1. Horizontal overflow
      const overflow = await page.evaluate(() => {
        const bad = [];
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) {
            bad.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${String(el.className || '').split(/\s+/).slice(0, 2).join('.')}`);
            if (bad.length >= 10) break;
          }
        }
        return { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, bad };
      });
      if (overflow.scrollWidth > overflow.innerWidth + 1) {
        issues.push(`${tag}: horizontal overflow scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}; offenders: ${overflow.bad.join(', ')}`);
      }
      // 2. M3 input height consistency (~44px, variance <= 4px)
      const heights = await page.evaluate(() => {
        const hs = [];
        for (const el of document.querySelectorAll('input, select')) {
          const r = el.getBoundingClientRect();
          if (r.height > 0 && el.offsetParent !== null) hs.push(Math.round(r.height));
        }
        return hs;
      });
      if (heights.length) {
        const variance = Math.max(...heights) - Math.min(...heights);
        if (variance > 4) issues.push(`${tag}: input/select heights inconsistent: ${[...new Set(heights)].sort((a, b) => a - b).join(', ')}px (variance ${variance}px > 4px)`);
      }
      // 3. Overlap detection (interactive elements, >4px both axes, not ancestors/fixed)
      const overlaps = await page.evaluate(() => {
        const els = [...document.querySelectorAll('button, a, input, select')].filter((el) => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && el.offsetParent !== null && style.position !== 'fixed' && style.position !== 'sticky';
        });
        const found = [];
        for (let i = 0; i < els.length && found.length < 10; i++) {
          for (let j = i + 1; j < els.length; j++) {
            if (els[i].contains(els[j]) || els[j].contains(els[i]) || els[i].parentElement === els[j].parentElement) continue; // same wrapper (e.g. password show/hide toggle inside the field)
            const a = els[i].getBoundingClientRect(); const b = els[j].getBoundingClientRect();
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox > 4 && oy > 4) found.push(`${els[i].tagName.toLowerCase()} vs ${els[j].tagName.toLowerCase()}`);
          }
        }
        return found;
      });
      if (overlaps.length) issues.push(`${tag}: overlapping interactive elements: ${overlaps.join('; ')}`);
      // 4. Broken images + footer
      const broken = await page.evaluate(() => [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src || img.alt || 'img').slice(0, 5));
      if (broken.length) issues.push(`${tag}: broken images: ${broken.join(', ')}`);
      const footerOk = await page.evaluate(() => {
        const f = document.querySelector('footer');
        return !!f && f.getBoundingClientRect().height > 0 && f.textContent.includes('CSIR-SERC');
      });
      if (!footerOk) issues.push(`${tag}: footer missing, hidden, or missing CSIR-SERC credit`);
    }
    await mkdir('tests/screenshots', { recursive: true });
    await page.screenshot({ path: `tests/screenshots/${label}-${vp.name}.png`, fullPage: true });
    await context.close();
    console.log(`  audited ${tag}`);
  }
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm install && npx playwright install chromium');
  process.exit(1);
}

console.log(`\nLayout audit against ${BASE}\n`);
const browser = await chromium.launch({ headless: true });
await auditPage(browser, { label: 'landing', path: '/' });
if (process.env.ADMIN_USER && process.env.ADMIN_PASS) {
  await auditPage(browser, { label: 'admin', path: '/admin', auth: true });
} else console.log('  SKIP  admin (set ADMIN_USER / ADMIN_PASS to audit /admin)');
if (process.env.TEST_PUBLIC_ID) {
  await auditPage(browser, { label: 'candidate', path: `/t/${process.env.TEST_PUBLIC_ID}` });
} else console.log('  SKIP  candidate (set TEST_PUBLIC_ID to audit /t/[publicId])');
await browser.close();

if (issues.length) {
  console.error(`\n${issues.length} layout issue(s) found:`);
  for (const issue of issues) console.error(`  FAIL  ${issue}`);
  process.exit(1);
}
console.log('\nLayout audit: PASS — no overflow, height, overlap, image, or footer issues.');
