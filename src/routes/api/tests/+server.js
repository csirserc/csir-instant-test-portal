import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody, requireUser, generateUniquePublicId, cleanQuestion, FREQUENCIES, STATUSES, isTestLive } from '$lib/server/api.js';
function validateMeta(body) {
  if (typeof body.title !== 'string' || !body.title.trim()) return { error: 'Test title is required' };
  if (body.frequency !== undefined && !FREQUENCIES.includes(body.frequency)) return { error: 'Invalid frequency' };
  if (body.status !== undefined && !STATUSES.includes(body.status)) return { error: 'Invalid status' };
  if (body.duration_minutes !== undefined && (!Number.isInteger(Number(body.duration_minutes)) || Number(body.duration_minutes) < 1 || Number(body.duration_minutes) > 600)) return { error: 'Duration must be 1-600 minutes' };
  if (body.pass_percentage !== undefined && (Number.isNaN(Number(body.pass_percentage)) || Number(body.pass_percentage) < 0 || Number(body.pass_percentage) > 100)) return { error: 'Pass percentage must be 0-100' };
  if (body.negative_marking !== undefined && (Number.isNaN(Number(body.negative_marking)) || Number(body.negative_marking) < 0)) return { error: 'Negative marking must be >= 0' };
  return null;
}
export async function GET(event) {
  const { url } = event;
  if (url.searchParams.get('public') === '1') {
    const rows = db.prepare(`SELECT t.id, t.public_id, t.title, t.description, t.status, t.frequency, t.duration_minutes, t.pass_percentage, t.negative_marking, t.starts_at, t.ends_at, c.name AS category_name, c.slug AS category_slug, c.color AS category_color, (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questionCount FROM tests t LEFT JOIN categories c ON c.id = t.category_id WHERE t.status = 'active' ORDER BY t.created_at DESC`).all();
    let tests = rows.filter((t) => isTestLive(t));
    if (url.searchParams.get('category')) tests = tests.filter((t) => t.category_slug === url.searchParams.get('category'));
    return json({ tests });
  }
  const { error } = requireUser(event); if (error) return error;
  const rows = db.prepare(`SELECT t.*, c.name AS category_name, c.slug AS category_slug, c.color AS category_color, COUNT(s.id) AS candidateCount, COALESCE(SUM(CASE WHEN s.status = 'submitted' THEN 1 ELSE 0 END), 0) AS submittedCount, COALESCE(SUM(CASE WHEN s.status = 'in_progress' THEN 1 ELSE 0 END), 0) AS inProgressCount, (SELECT COUNT(*) FROM questions qq WHERE qq.test_id = t.id) AS questionCount FROM tests t LEFT JOIN categories c ON c.id = t.category_id LEFT JOIN sessions s ON s.test_id = t.id GROUP BY t.id ORDER BY t.created_at DESC, t.id DESC`).all().map((r) => ({ ...r, candidateCount: Number(r.candidateCount ?? 0), submittedCount: Number(r.submittedCount ?? 0), inProgressCount: Number(r.inProgressCount ?? 0), questionCount: Number(r.questionCount ?? 0) }));
  let tests = rows;
  const status = url.searchParams.get('status');
  if (status && STATUSES.includes(status)) tests = tests.filter((t) => t.status === status);
  const q = url.searchParams.get('q')?.trim().toLowerCase();
  if (q) tests = tests.filter((t) => t.title.toLowerCase().includes(q));
  return json({ tests });
}
export async function POST(event) {
  const { user, error } = requireUser(event); if (error) return error;
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const metaError = validateMeta(body); if (metaError) return json(metaError, { status: 400 });
  const raw = Array.isArray(body.questions) ? body.questions : [];
  if (raw.length === 0) return json({ error: 'At least one question is required' }, { status: 400 });
  const cleaned = [];
  for (const [i, q] of raw.entries()) { const { question, error: qError } = cleanQuestion(q, i); if (qError) return json({ error: qError }, { status: 400 }); cleaned.push(question); }
  if (body.category_id && !db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(body.category_id))) return json({ error: 'Category not found' }, { status: 400 });
  const insertTest = db.prepare('INSERT INTO tests (public_id, title, description, category_id, frequency, status, duration_minutes, pass_percentage, negative_marking, shuffle_questions, shuffle_options, show_review, starts_at, ends_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insertQ = db.prepare('INSERT INTO questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const create = db.transaction((meta, qs) => {
    const info = insertTest.run(meta.public_id, meta.title, meta.description, meta.category_id, meta.frequency, meta.status, meta.duration_minutes, meta.pass_percentage, meta.negative_marking, meta.shuffle_questions, meta.shuffle_options, meta.show_review, meta.starts_at, meta.ends_at, meta.created_by);
    for (const q of qs) insertQ.run(info.lastInsertRowid, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option, q.explanation);
    return info.lastInsertRowid;
  });
  const id = create({ public_id: generateUniquePublicId(), title: body.title.trim(), description: typeof body.description === 'string' ? body.description.trim() : null, category_id: body.category_id ? Number(body.category_id) : null, frequency: body.frequency || 'One-Time', status: body.status || 'draft', duration_minutes: Number(body.duration_minutes ?? 30), pass_percentage: Number(body.pass_percentage ?? 40), negative_marking: Number(body.negative_marking ?? 0), shuffle_questions: body.shuffle_questions ? 1 : 0, shuffle_options: body.shuffle_options ? 1 : 0, show_review: body.show_review === false ? 0 : 1, starts_at: body.starts_at || null, ends_at: body.ends_at || null, created_by: user.id }, cleaned);
  return json({ id, public_id: db.prepare('SELECT public_id FROM tests WHERE id = ?').get(id).public_id, questionCount: cleaned.length }, { status: 201 });
}
