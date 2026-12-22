import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { requireUser } from '$lib/server/api.js';
const esc = (v) => { if (v === null || v === undefined) return ''; const t = String(v); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export async function GET(event) {
  const { error } = requireUser(event); if (error) return error;
  const testId = Number(event.params.testId); if (!Number.isInteger(testId)) return json({ error: 'Invalid test id' }, { status: 400 });
  if (!db.prepare('SELECT id FROM tests WHERE id = ?').get(testId)) return json({ error: 'Test not found' }, { status: 404 });
  const totalQuestions = db.prepare('SELECT COUNT(*) AS count FROM questions WHERE test_id = ?').get(testId).count;
  const rows = db.prepare('SELECT id, candidate_name, phone_number, status, correct_count, wrong_count, unanswered_count, score, tab_switches, submitted_at FROM sessions WHERE test_id = ? ORDER BY id ASC').all(testId);
  const header = ['Candidate ID', 'Name', 'Phone Number', 'Status', 'Right Answers', 'Wrong Answers', 'Unanswered', 'Score', 'Total Questions', 'Percentage', 'Tab Switches', 'Submitted At'];
  const lines = [header.map(esc).join(',')];
  for (const r of rows) {
    const sub = r.status === 'submitted';
    lines.push([r.id, r.candidate_name, r.phone_number, r.status, sub ? r.correct_count : 0, sub ? r.wrong_count : 0, sub ? r.unanswered_count : 0, sub ? r.score : 0, totalQuestions, sub && totalQuestions ? Number(Math.max(0, Math.min(100, (Number(r.score || 0) / totalQuestions) * 100)).toFixed(2)) : 0, r.tab_switches, r.submitted_at ?? ''].map(esc).join(','));
  }
  return new Response('\uFEFF' + lines.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="results-test-${testId}.csv"` } });
}
