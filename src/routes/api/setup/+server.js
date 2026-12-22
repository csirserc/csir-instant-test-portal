import { json } from '@sveltejs/kit';
import { isSetupComplete } from '$lib/server/db.js';
import { createUser, createSession, validatePassword } from '$lib/server/auth.js';
import { parseBody, setSessionCookie } from '$lib/server/api.js';
export async function POST({ request, cookies }) {
  if (isSetupComplete()) return json({ error: 'Setup already completed' }, { status: 409 });
  const body = await parseBody(request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) return json({ error: 'Username must be 3-30 letters, numbers or underscores' }, { status: 400 });
  if (fullName.length < 2) return json({ error: 'Full name is required' }, { status: 400 });
  const check = validatePassword(body.password); if (!check.valid) return json({ error: check.errors[0], errors: check.errors }, { status: 400 });
  const id = createUser({ username, full_name: fullName, password: body.password, role: 'admin' });
  const { token, expiresAt } = createSession(id); setSessionCookie(cookies, token, expiresAt);
  return json({ user: { id, username, full_name: fullName, role: 'admin' } }, { status: 201 });
}
