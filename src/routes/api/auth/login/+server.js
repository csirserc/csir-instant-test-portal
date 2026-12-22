import { json } from '@sveltejs/kit';
import { getUserByUsername, verifyPassword, createSession, recordLoginAttempt, isRateLimited, clearLoginAttempts } from '$lib/server/auth.js';
import { parseBody, getClientIp, setSessionCookie } from '$lib/server/api.js';
export async function POST({ request, cookies }) {
  const body = await parseBody(request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const ip = getClientIp({ request });
  if (isRateLimited(ip, username)) return json({ error: 'Too many failed attempts. Try again in 15 minutes.' }, { status: 429 });
  const user = getUserByUsername(username);
  if (!user || !verifyPassword(password, user.password_hash, user.salt)) { recordLoginAttempt(ip, username, 0); return json({ error: 'Invalid username or password' }, { status: 401 }); }
  clearLoginAttempts(ip, username);
  const { token, expiresAt } = createSession(user.id); setSessionCookie(cookies, token, expiresAt);
  return json({ user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role } });
}
