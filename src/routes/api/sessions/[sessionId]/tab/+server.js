import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody } from '$lib/server/api.js';
export async function PATCH({ params, request }) {
  const sessionId = Number(params.sessionId); if (!Number.isInteger(sessionId)) return json({ error: 'Invalid session id' }, { status: 400 });
  const body = await parseBody(request);
  const increment = Number.isInteger(body?.increment) && body.increment > 0 ? body.increment : 1;
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
  if (!session) return json({ error: 'Session not found' }, { status: 404 });
  if (session.status === 'submitted') return json({ error: 'Test already submitted' }, { status: 400 });
  db.prepare('UPDATE sessions SET tab_switches = tab_switches + ? WHERE id = ?').run(increment, sessionId);
  return json({ ok: true, sessionId, tab_switches: session.tab_switches + increment });
}
