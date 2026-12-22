// Capture README screenshots: landing, admin dashboard, candidate gate.
// Usage: PORTAL_URL=... ADMIN_USER=... ADMIN_PASS=... TEST_PUBLIC_ID=... node tests/capture-screenshots.mjs
import { mkdir } from 'node:fs/promises';
const BASE = (process.env.PORTAL_URL || 'http://localhost:5173').replace(/\/$/, '');
const { chromium } = await import('playwright');
await mkdir('docs/screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true });

const landing = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await landing.goto(`${BASE}/`, { waitUntil: 'networkidle' });
await landing.waitForTimeout(800);
await landing.screenshot({ path: 'docs/screenshots/landing-desktop.png' });
await landing.setViewportSize({ width: 390, height: 844 });
await landing.waitForTimeout(400);
await landing.screenshot({ path: 'docs/screenshots/landing-mobile.png' });
await landing.close();

if (process.env.ADMIN_USER && process.env.ADMIN_PASS) {
  const admin = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await admin.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await admin.getByRole('textbox', { name: /username/i }).fill(process.env.ADMIN_USER);
  await admin.locator('input[type="password"]').first().fill(process.env.ADMIN_PASS);
  await admin.getByRole('button', { name: /sign in/i }).first().click();
  await admin.waitForURL('**/admin', { timeout: 10000 }).catch(() => {});
  await admin.waitForTimeout(800);
  await admin.screenshot({ path: 'docs/screenshots/admin-desktop.png' });
  await admin.setViewportSize({ width: 390, height: 844 });
  await admin.waitForTimeout(400);
  await admin.screenshot({ path: 'docs/screenshots/admin-mobile.png' });
  await admin.close();
}

if (process.env.TEST_PUBLIC_ID) {
  const candidate = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await candidate.goto(`${BASE}/t/${process.env.TEST_PUBLIC_ID}`, { waitUntil: 'networkidle' });
  await candidate.waitForTimeout(800);
  await candidate.screenshot({ path: 'docs/screenshots/candidate-desktop.png' });
  await candidate.close();
}

await browser.close();
console.log('Screenshots saved to docs/screenshots/');
