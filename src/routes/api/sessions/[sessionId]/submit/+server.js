import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseOrder, gradeSession } from '$lib/server/api.js';
export async function POST({ params }) {
  const sessionId = Number(params.sessionId); if (!Number.isInteger(sessionId)) return json({ error: 'Invalid session id' }, { status: 400 });
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId); if (!session) return json({ error: 'Session not found' }, { status: 404 });
  const test = db.prepare('SELECT * FROM tests WHERE id = ?').get(session.test_id);
  const questions = db.prepare('SELECT * FROM questions WHERE test_id = ? ORDER BY id ASC').all(session.test_id);
  const { optionMaps } = parseOrder(session.question_order_json);
  const graded = gradeSession(session, questions, optionMaps);
  const score = Number((graded.correct - graded.wrong * Number(test.negative_marking || 0)).toFixed(2));
  const pct = (s) => graded.totalQuestions ? Number(Math.max(0, Math.min(100, (s / graded.totalQuestions) * 100)).toFixed(2)) : 0;
  if (session.status === 'submitted') return json({ sessionId, status: 'submitted', totalQuestions: graded.totalQuestions, correct_count: session.correct_count, wrong_count: session.wrong_count, unanswered_count: session.unanswered_count, score: session.score, percentage: pct(session.score), passed: pct(session.score) >= test.pass_percentage, pass_percentage: test.pass_percentage, submitted_at: session.submitted_at, review: test.show_review ? graded.review : [] });
  db.transaction(() => { db.prepare(`UPDATE sessions SET status = 'submitted', correct_count = ?, wrong_count = ?, unanswered_count = ?, score = ?, submitted_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'in_progress'`).run(graded.correct, graded.wrong, graded.unanswered, score, sessionId); })();
  const updated = db.prepare('SELECT submitted_at FROM sessions WHERE id = ?').get(sessionId);
  return json({ sessionId, status: 'submitted', totalQuestions: graded.totalQuestions, correct_count: graded.correct, wrong_count: graded.wrong, unanswered_count: graded.unanswered, score, percentage: pct(score), passed: pct(score) >= test.pass_percentage, pass_percentage: test.pass_percentage, submitted_at: updated.submitted_at, review: test.show_review ? graded.review : [] });
}
