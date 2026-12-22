import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody, requireUser, requireAdmin, cleanQuestion, FREQUENCIES, STATUSES } from '$lib/server/api.js';
function validateMeta(body) {
  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim())) return { error: 'Test title is required' };
  if (body.frequency !== undefined && !FREQUENCIES.includes(body.frequency)) return { error: 'Invalid frequency' };
  if (body.status !== undefined && !STATUSES.includes(body.status)) return { error: 'Invalid status' };
  if (body.duration_minutes !== undefined && (!Number.isInteger(Number(body.duration_minutes)) || Number(body.duration_minutes) < 1 || Number(body.duration_minutes) > 600)) return { error: 'Duration must be 1-600 minutes' };
  if (body.pass_percentage !== undefined && (Number.isNaN(Number(body.pass_percentage)) || Number(body.pass_percentage) < 0 || Number(body.pass_percentage) > 100)) return { error: 'Pass percentage must be 0-100' };
  if (body.negative_marking !== undefined && (Number.isNaN(Number(body.negative_marking)) || Number(body.negative_marking) < 0)) return { error: 'Negative marking must be >= 0' };
  return null;
}
export async function GET(event) {
  const { user, error } = requireUser(event); if (error) return error;
  const id = Number(event.params.testId); if (!Number.isInteger(id)) return json({ error: 'Invalid test id' }, { status: 400 });
  const test = db.prepare('SELECT * FROM tests WHERE id = ?').get(id); if (!test) return json({ error: 'Test not found' }, { status: 404 });
  if (user.role === 'staff' && test.created_by !== user.id) return json({ error: 'Staff can only view their own tests' }, { status: 403 });
  return json({ ...test, questions: db.prepare('SELECT * FROM questions WHERE test_id = ? ORDER BY id ASC').all(id) });
}
export async function PUT(event) {
  const { user, error } = requireUser(event); if (error) return error;
  const id = Number(event.params.testId); if (!Number.isInteger(id)) return json({ error: 'Invalid test id' }, { status: 400 });
  const existing = db.prepare('SELECT * FROM tests WHERE id = ?').get(id); if (!existing) return json({ error: 'Test not found' }, { status: 404 });
  if (user.role === 'staff' && existing.created_by !== user.id) return json({ error: 'Staff can only edit their own tests' }, { status: 403 });
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const metaError = validateMeta(body); if (metaError) return json(metaError, { status: 400 });
  let cleaned = null;
  if (Array.isArray(body.questions)) {
    if (body.questions.length === 0) return json({ error: 'At least one question is required' }, { status: 400 });
    cleaned = [];
    for (const [i, q] of body.questions.entries()) { const { question, error: qError } = cleanQuestion(q, i); if (qError) return json({ error: qError }, { status: 400 }); cleaned.push(question); }
  }
  const update = db.transaction((meta, qs) => {
    db.prepare('UPDATE tests SET title = ?, description = ?, category_id = ?, frequency = ?, status = ?, duration_minutes = ?, pass_percentage = ?, negative_marking = ?, shuffle_questions = ?, shuffle_options = ?, show_review = ?, starts_at = ?, ends_at = ? WHERE id = ?').run(meta.title, meta.description, meta.category_id, meta.frequency, meta.status, meta.duration_minutes, meta.pass_percentage, meta.negative_marking, meta.shuffle_questions, meta.shuffle_options, meta.show_review, meta.starts_at, meta.ends_at, id);
    if (qs) {
      db.prepare('DELETE FROM questions WHERE test_id = ?').run(id);
      const ins = db.prepare('INSERT INTO questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      for (const q of qs) ins.run(id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option, q.explanation);
    }
  });
  update({ title: body.title?.trim() ?? existing.title, description: body.description !== undefined ? (body.description.trim() || null) : existing.description, category_id: body.category_id !== undefined ? (body.category_id ? Number(body.category_id) : null) : existing.category_id, frequency: body.frequency ?? existing.frequency, status: body.status ?? existing.status, duration_minutes: Number(body.duration_minutes ?? existing.duration_minutes), pass_percentage: Number(body.pass_percentage ?? existing.pass_percentage), negative_marking: Number(body.negative_marking ?? existing.negative_marking), shuffle_questions: body.shuffle_questions !== undefined ? (body.shuffle_questions ? 1 : 0) : existing.shuffle_questions, shuffle_options: body.shuffle_options !== undefined ? (body.shuffle_options ? 1 : 0) : existing.shuffle_options, show_review: body.show_review !== undefined ? (body.show_review ? 1 : 0) : existing.show_review, starts_at: body.starts_at !== undefined ? (body.starts_at || null) : existing.starts_at, ends_at: body.ends_at !== undefined ? (body.ends_at || null) : existing.ends_at }, cleaned);
  return json(db.prepare('SELECT * FROM tests WHERE id = ?').get(id));
}
export async function DELETE(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const id = Number(event.params.testId); if (!Number.isInteger(id)) return json({ error: 'Invalid test id' }, { status: 400 });
  if (db.prepare('DELETE FROM tests WHERE id = ?').run(id).changes === 0) return json({ error: 'Test not found' }, { status: 404 });
  return json({ ok: true });
}
