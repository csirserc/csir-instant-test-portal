import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { createUser, validatePassword } from '$lib/server/auth.js';
import { parseBody, requireAdmin } from '$lib/server/api.js';
export async function GET(event) {
  const { error } = requireAdmin(event); if (error) return error;
  return json({ users: db.prepare('SELECT id, username, full_name, role, created_at FROM users ORDER BY id ASC').all() });
}
export async function POST(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) return json({ error: 'Username must be 3-30 letters, numbers or underscores' }, { status: 400 });
  if (fullName.length < 2) return json({ error: 'Full name is required' }, { status: 400 });
  if (!['admin', 'staff'].includes(body.role)) return json({ error: 'Role must be admin or staff' }, { status: 400 });
  const check = validatePassword(body.password); if (!check.valid) return json({ error: check.errors[0], errors: check.errors }, { status: 400 });
  if (db.prepare('SELECT id FROM users WHERE username = ?').get(username)) return json({ error: 'Username already taken' }, { status: 409 });
  const id = createUser({ username, full_name: fullName, password: body.password, role: body.role });
  return json({ id, username, full_name: fullName, role: body.role }, { status: 201 });
}
