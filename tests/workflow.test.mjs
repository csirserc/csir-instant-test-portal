// End-to-end API & workflow test — Node built-in fetch only. No dependencies.
// Run:  PORTAL_URL=http://172.17.11.19:3000 node tests/workflow.test.mjs
// Requires a fresh install (no users yet) OR ADMIN_USER / ADMIN_PASS env vars.
import assert from 'node:assert/strict';

const BASE = (process.env.PORTAL_URL || 'http://localhost:5173').replace(/\/$/, '');
const runId = Date.now().toString(36);
const ADMIN_USER = process.env.ADMIN_USER || `wfadmin_${runId}`;
const ADMIN_PASS = process.env.ADMIN_PASS || 'Admin@123456';
const STAFF_USER = `wfstaff_${runId}`;
const STAFF_PASS = 'Staff@123456';
const PHONE = String(9000000000 + Math.floor(Math.random() * 99999999)).slice(0, 10);

let passed = 0, failed = 0;
const results = [];
async function step(name, fn) {
  try { await fn(); passed++; results.push(['PASS', name]); console.log(`  PASS  ${name}`); }
  catch (err) { failed++; results.push(['FAIL', name]); console.error(`  FAIL  ${name}\n        ${err.message}`); }
}

async function req(method, path, { body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  const setCookie = res.headers.get('set-cookie') || '';
  return { status: res.status, text, json, cookie: setCookie.split(';')[0] || cookie || '' };
}
function assertStatus(res, expected, what = '') {
  assert.equal(res.status, expected, `${what} expected HTTP ${expected}, got ${res.status}: ${res.text.slice(0, 200)}`);
}

let adminCookie = '', staffCookie = '', categoryId = null, testId = null, publicId = null, staffId = null;

console.log(`\nWorkflow test against ${BASE}  (run ${runId})\n`);

await step('1. Health & empty-state: / 200, footer + /eula present, no tech leaks', async () => {
  const res = await fetch(BASE + '/');
  assert.equal(res.status, 200);
  const html = await res.text();
  // Visible UI only: strip <script>/<style> runtime blocks (hydration bootstrap is not UI branding).
  const visible = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  assert.ok(visible.includes('Made by ICTD of CSIR-SERC'), 'footer credit missing');
  assert.ok(visible.includes('/eula'), 'EULA link missing');
  for (const leak of ['sveltekit', 'tailwind', 'daisyui', 'bits-ui', 'powered by']) {
    assert.ok(!visible.toLowerCase().includes(leak), `tech-stack leak found: ${leak}`);
  }
});

await step('2. First-run setup: weak password 400, strong admin created', async () => {
  const weak = await req('POST', '/api/setup', { body: { username: ADMIN_USER, full_name: 'WF Admin', password: 'weak' } });
  assert.equal(weak.status, 400, 'weak password must be rejected');
  const setup = await req('POST', '/api/setup', { body: { username: ADMIN_USER, full_name: 'WF Admin', password: ADMIN_PASS } });
  if (setup.status === 409) {
    assert.ok(process.env.ADMIN_USER && process.env.ADMIN_PASS, 'setup already completed — set ADMIN_USER / ADMIN_PASS env vars to run against an existing install');
    const login = await req('POST', '/api/auth/login', { body: { username: ADMIN_USER, password: ADMIN_PASS } });
    assertStatus(login, 200, 'admin login (pre-existing setup)');
    adminCookie = login.cookie;
  } else {
    assertStatus(setup, 201, 'setup');
    adminCookie = setup.cookie;
    assert.ok(adminCookie, 'setup must set a session cookie');
  }
});

await step('3. Auth & RBAC: staff created; staff gets 403 on delete / backup / settings', async () => {
  const created = await req('POST', '/api/users', { cookie: adminCookie, body: { username: STAFF_USER, full_name: 'WF Staff', password: STAFF_PASS, role: 'staff' } });
  assertStatus(created, 201, 'create staff');
  staffId = created.json.id;
  const login = await req('POST', '/api/auth/login', { body: { username: STAFF_USER, password: STAFF_PASS } });
  assertStatus(login, 200, 'staff login');
  staffCookie = login.cookie;
  assert.equal((await req('DELETE', '/api/admin/tests/999999', { cookie: staffCookie })).status, 403, 'staff DELETE must be 403');
  assert.equal((await req('GET', '/api/backup', { cookie: staffCookie })).status, 403, 'staff backup must be 403');
  assert.equal((await req('PUT', '/api/settings', { cookie: staffCookie, body: { portal_name: 'X' } })).status, 403, 'staff settings must be 403');
});

await step('4. Category & active test creation returns a random public_id', async () => {
  const cat = await req('POST', '/api/categories', { cookie: adminCookie, body: { name: `WF Category ${runId}`, color: '#1a56db' } });
  assertStatus(cat, 201, 'create category');
  categoryId = cat.json.id;
  const created = await req('POST', '/api/tests', {
    cookie: adminCookie,
    body: {
      title: `WF Test ${runId}`, description: 'Workflow smoke test', category_id: categoryId,
      frequency: 'One-Time', status: 'active', duration_minutes: 30, pass_percentage: 40, negative_marking: 0,
      questions: [
        { question_text: 'Q1: 2+2=?', option_a: '3', option_b: '4', option_c: '5', option_d: '6', correct_option: 'B' },
        { question_text: 'Q2: Capital of France?', option_a: 'London', option_b: 'Berlin', option_c: 'Paris', option_d: 'Rome', correct_option: 'C' },
        { question_text: 'Q3: Water formula?', option_a: 'CO2', option_b: 'O2', option_c: 'NaCl', option_d: 'H2O', correct_option: 'D' }
      ]
    }
  });
  assertStatus(created, 201, 'create test');
  testId = created.json.id; publicId = created.json.public_id;
  assert.match(publicId, /^[A-Za-z0-9_-]{10}$/, 'public_id must be a 10-char URL-safe token');
});

await step('5. Security: unauthenticated GET /api/tests/[publicId] leaks no correct_option', async () => {
  const res = await req('GET', `/api/tests/${publicId}`);
  assertStatus(res, 200, 'public test fetch');
  assert.ok(!res.text.includes('correct_option'), 'correct_option leaked to candidates');
  assert.equal(res.json.questions.length, 3);
});

let sessionId = null;
await step('6. Candidate session: answer 1, resume restores it, batch-sync answers 2+3', async () => {
  const start = await req('POST', '/api/sessions/start', { body: { publicId, name: 'Workflow Candidate', phone: PHONE } });
  assertStatus(start, 201, 'session start');
  sessionId = start.json.sessionId;
  const q1 = start.json.questionOrder[0];
  const patch = await req('PATCH', `/api/sessions/${sessionId}/answer`, { body: { answers: { [q1]: 'B' } } });
  assertStatus(patch, 200, 'save answer 1');
  const resume = await req('POST', '/api/sessions/start', { body: { publicId, name: 'Workflow Candidate', phone: PHONE } });
  assertStatus(resume, 200, 'resume');
  assert.equal(resume.json.status, 'in_progress');
  assert.equal(resume.json.savedAnswers[String(q1)], 'B', 'answer 1 must be restored on resume');
  const batch = await req('PATCH', `/api/sessions/${sessionId}/answer`, { body: { answers: { [start.json.questionOrder[1]]: 'A', [start.json.questionOrder[2]]: 'D' } } });
  assertStatus(batch, 200, 'batch sync');
});

await step('7. Submission grading: correct=2, wrong=1, review shows wrong pick + correct answer', async () => {
  const sub = await req('POST', `/api/sessions/${sessionId}/submit`);
  assertStatus(sub, 200, 'submit');
  assert.equal(sub.json.correct_count, 2);
  assert.equal(sub.json.wrong_count, 1);
  const wrong = sub.json.review.find((r) => !r.isCorrect);
  assert.ok(wrong, 'review must contain the wrong question');
  assert.equal(wrong.selected_original, 'A', 'candidate wrong choice must be reported');
  assert.equal(wrong.correct_option, 'C', 'correct answer must be reported in review');
});

await step('8. Duplicate attempt blocked: re-start returns submitted, score unchanged', async () => {
  const again = await req('POST', '/api/sessions/start', { body: { publicId, name: 'Workflow Candidate', phone: PHONE } });
  assertStatus(again, 200, 'duplicate start');
  assert.equal(again.json.status, 'submitted');
  assert.equal(again.json.results.correct_count, 2);
});

await step('9. Admin results + CSV export + A4 report all return 200 with the score', async () => {
  const resultsRes = await req('GET', `/api/admin/tests/${testId}/results`, { cookie: adminCookie });
  assertStatus(resultsRes, 200, 'results API');
  assert.equal(resultsRes.json.summary.submittedCount, 1);
  const csv = await fetch(`${BASE}/api/admin/tests/${testId}/export`, { headers: { Cookie: adminCookie } });
  assert.equal(csv.status, 200, 'CSV export');
  assert.ok((await csv.text()).includes('Workflow Candidate'), 'CSV must contain the candidate');
  const a4 = await fetch(`${BASE}/admin/reports/${testId}/a4`, { headers: { Cookie: adminCookie } });
  assert.equal(a4.status, 200, 'A4 report');
  assert.ok((await a4.text()).includes('Workflow Candidate'), 'A4 must contain the candidate');
});

await step('10. Teardown: delete test, category, staff — zero synthetic data remains', async () => {
  assertStatus(await req('DELETE', `/api/admin/tests/${testId}`, { cookie: adminCookie }), 200, 'delete test');
  assertStatus(await req('DELETE', `/api/categories/${categoryId}`, { cookie: adminCookie }), 200, 'delete category');
  assertStatus(await req('DELETE', `/api/users/${staffId}`, { cookie: adminCookie }), 200, 'delete staff user');
  const remaining = await req('GET', '/api/tests', { cookie: adminCookie });
  assert.ok(!remaining.json.tests.some((t) => t.id === testId), 'test must be gone');
});

console.log('\nSummary');
console.table(results);
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
