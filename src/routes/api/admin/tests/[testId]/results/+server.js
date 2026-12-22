import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { requireUser } from '$lib/server/api.js';
export async function GET(event) {
  const { error } = requireUser(event); if (error) return error;
  const testId = Number(event.params.testId); if (!Number.isInteger(testId)) return json({ error: 'Invalid test id' }, { status: 400 });
  const test = db.prepare('SELECT t.*, c.name AS category_name, c.slug AS category_slug FROM tests t LEFT JOIN categories c ON c.id = t.category_id WHERE t.id = ?').get(testId);
  if (!test) return json({ error: 'Test not found' }, { status: 404 });
  const totalQuestions = db.prepare('SELECT COUNT(*) AS count FROM questions WHERE test_id = ?').get(testId).count;
  const stats = db.prepare(`SELECT COUNT(*) AS totalAttended, COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS inProgressCount, COALESCE(SUM(CASE WHEN status = 'submitted' THEN 1 ELSE 0 END), 0) AS submittedCount, COALESCE(AVG(CASE WHEN status = 'submitted' THEN score END), 0) AS averageScore, COALESCE(MAX(CASE WHEN status = 'submitted' THEN score END), 0) AS highestScore, COALESCE(MIN(CASE WHEN status = 'submitted' THEN score END), 0) AS lowestScore, COALESCE(AVG(CASE WHEN status = 'submitted' THEN correct_count END), 0) AS averageCorrect FROM sessions WHERE test_id = ?`).get(testId);
  const rows = db.prepare('SELECT id, candidate_name, phone_number, status, correct_count, wrong_count, unanswered_count, score, tab_switches, started_at, submitted_at FROM sessions WHERE test_id = ? ORDER BY id DESC').all(testId);
  const candidates = rows.map((r) => ({ ...r, percentage: totalQuestions ? Number(Math.max(0, Math.min(100, (Number(r.score || 0) / totalQuestions) * 100)).toFixed(2)) : 0, passed: totalQuestions ? Math.max(0, Math.min(100, (Number(r.score || 0) / totalQuestions) * 100)) >= test.pass_percentage : false }));
  const submitted = candidates.filter((c) => c.status === 'submitted');
  return json({ test: { ...test, totalQuestions }, summary: { totalAttended: Number(stats.totalAttended ?? 0), inProgressCount: Number(stats.inProgressCount ?? 0), submittedCount: Number(stats.submittedCount ?? 0), totalQuestions, averageScore: Number(Number(stats.averageScore ?? 0).toFixed(2)), highestScore: Number(stats.highestScore ?? 0), lowestScore: Number(stats.lowestScore ?? 0), averageCorrect: Number(Number(stats.averageCorrect ?? 0).toFixed(2)), passRate: submitted.length ? Number((submitted.filter((c) => c.passed).length / submitted.length * 100).toFixed(2)) : 0 }, candidates });
}
