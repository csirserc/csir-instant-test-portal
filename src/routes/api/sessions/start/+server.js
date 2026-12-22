import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody, parseAnswers, parseOrder, shuffleArray, gradeSession } from '$lib/server/api.js';
export async function POST({ request }) {
  const body = await parseBody(request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const publicId = body.publicId || body.public_id || body.slug || '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (!publicId) return json({ error: 'Test publicId is required' }, { status: 400 });
  if (name.length < 2) return json({ error: 'Please enter your full name' }, { status: 400 });
  if (!/^\d{10}$/.test(phone)) return json({ error: 'Mobile number must be exactly 10 digits' }, { status: 400 });
  const test = db.prepare('SELECT * FROM tests WHERE public_id = ?').get(publicId);
  if (!test) return json({ error: 'Test not found' }, { status: 404 });
  const now = new Date();
  if (test.status === 'draft') return json({ error: 'This test is not published yet' }, { status: 400 });
  if (test.status === 'closed') return json({ error: 'This test is closed' }, { status: 400 });
  if (test.starts_at && new Date(test.starts_at) > now) return json({ error: 'This test has not started yet' }, { status: 400 });
  if (test.ends_at && new Date(test.ends_at) < now) return json({ error: 'This test has ended' }, { status: 400 });
  if (test.status === 'upcoming') return json({ error: 'This test has not started yet' }, { status: 400 });
  const questions = db.prepare('SELECT id, correct_option FROM questions WHERE test_id = ? ORDER BY id ASC').all(test.id);
  const existing = db.prepare('SELECT * FROM sessions WHERE test_id = ? AND phone_number = ?').get(test.id, phone);
  if (existing) {
    const { order, optionMaps } = parseOrder(existing.question_order_json);
    if (existing.status === 'submitted') {
      const graded = gradeSession(existing, db.prepare('SELECT * FROM questions WHERE test_id = ? ORDER BY id ASC').all(test.id), optionMaps);
      const pct = graded.totalQuestions ? Number(Math.max(0, Math.min(100, (existing.score / graded.totalQuestions) * 100)).toFixed(2)) : 0;
      return json({ sessionId: existing.id, testId: test.id, status: 'submitted', candidate_name: existing.candidate_name, phone_number: existing.phone_number, savedAnswers: parseAnswers(existing.answers_json), questionOrder: order, optionMaps, tab_switches: existing.tab_switches, results: { totalQuestions: graded.totalQuestions, correct_count: existing.correct_count, wrong_count: existing.wrong_count, unanswered_count: existing.unanswered_count, score: existing.score, percentage: pct, passed: pct >= test.pass_percentage, pass_percentage: test.pass_percentage, submitted_at: existing.submitted_at } });
    }
    return json({ sessionId: existing.id, testId: test.id, status: 'in_progress', candidate_name: existing.candidate_name, phone_number: existing.phone_number, savedAnswers: parseAnswers(existing.answers_json), questionOrder: order, optionMaps, tab_switches: existing.tab_switches, expiresAt: existing.expires_at, remainingSeconds: existing.expires_at ? Math.max(0, Math.floor((new Date(existing.expires_at) - now) / 1000)) : null, results: null });
  }
  let order = questions.map((q) => q.id);
  if (test.shuffle_questions) order = shuffleArray(order);
  const optionMaps = {};
  if (test.shuffle_options) for (const q of questions) { const perm = shuffleArray(['A', 'B', 'C', 'D']); optionMaps[q.id] = { A: perm[0], B: perm[1], C: perm[2], D: perm[3] }; }
  const expiresAt = new Date(now.getTime() + test.duration_minutes * 60000).toISOString();
  const info = db.prepare(`INSERT INTO sessions (test_id, candidate_name, phone_number, answers_json, question_order_json, status, expires_at) VALUES (?, ?, ?, '{}', ?, 'in_progress', ?)`).run(test.id, name, phone, JSON.stringify({ order, optionMaps }), expiresAt);
  return json({ sessionId: info.lastInsertRowid, testId: test.id, status: 'in_progress', candidate_name: name, phone_number: phone, savedAnswers: {}, questionOrder: order, optionMaps, tab_switches: 0, expiresAt, remainingSeconds: test.duration_minutes * 60, results: null }, { status: 201 });
}
