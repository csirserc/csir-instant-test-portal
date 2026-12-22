import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody, parseAnswers, VALID_OPTIONS } from '$lib/server/api.js';
export async function PATCH({ params, request }) {
  const sessionId = Number(params.sessionId); if (!Number.isInteger(sessionId)) return json({ error: 'Invalid session id' }, { status: 400 });
  const body = await parseBody(request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  if (!body.answers || typeof body.answers !== 'object' || Array.isArray(body.answers)) return json({ error: 'Body must contain an "answers" object' }, { status: 400 });
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
  if (!session) return json({ error: 'Session not found' }, { status: 404 });
  if (session.status === 'submitted') return json({ error: 'Test already submitted' }, { status: 400 });
  const validIds = new Set(db.prepare('SELECT id FROM questions WHERE test_id = ?').all(session.test_id).map((r) => r.id));
  const clean = {};
  for (const [k, v] of Object.entries(body.answers)) { const qid = Number(k); if (validIds.has(qid) && VALID_OPTIONS.includes(v)) clean[qid] = v; }
  const merged = { ...parseAnswers(session.answers_json), ...clean };
  db.prepare('UPDATE sessions SET answers_json = ? WHERE id = ?').run(JSON.stringify(merged), sessionId);
  return json({ ok: true, sessionId, answers: merged });
}
