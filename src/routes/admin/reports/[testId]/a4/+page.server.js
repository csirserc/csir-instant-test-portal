import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
export function load({ params }) {
  const test = db.prepare(`SELECT t.*, c.name AS category_name FROM tests t LEFT JOIN categories c ON c.id = t.category_id WHERE t.id = ?`).get(Number(params.testId));
  if (!test) throw error(404, 'Test not found');
  const totalQuestions = db.prepare('SELECT COUNT(*) AS c FROM questions WHERE test_id = ?').get(test.id).c;
  const candidates = db.prepare('SELECT * FROM sessions WHERE test_id = ? ORDER BY score DESC, id ASC').all(test.id);
  const submitted = candidates.filter((c) => c.status === 'submitted');
  const buckets = [0, 0, 0, 0, 0];
  for (const c of submitted) {
    const pct = totalQuestions ? Math.max(0, Math.min(100, (Number(c.score || 0) / totalQuestions) * 100)) : 0;
    buckets[Math.min(4, Math.floor(pct / 20))]++;
  }
  return {
    test: { ...test, totalQuestions },
    candidates: candidates.map((c) => ({ ...c, percentage: totalQuestions ? Number(Math.max(0, Math.min(100, (Number(c.score || 0) / totalQuestions) * 100)).toFixed(2)) : 0 })),
    summary: {
      totalAttended: candidates.length, submittedCount: submitted.length,
      averageScore: submitted.length ? Number((submitted.reduce((s, c) => s + Number(c.score || 0), 0) / submitted.length).toFixed(2)) : 0,
      highestScore: submitted.length ? Math.max(...submitted.map((c) => Number(c.score || 0))) : 0,
      passRate: submitted.length ? Number((submitted.filter((c) => (totalQuestions ? Math.max(0, Math.min(100, (Number(c.score || 0) / totalQuestions) * 100)) : 0) >= test.pass_percentage).length / submitted.length * 100).toFixed(2)) : 0
    },
    buckets, bucketLabels: ['0–19%', '20–39%', '40–59%', '60–79%', '80–100%'],
    generatedAt: new Date().toLocaleString()
  };
}
