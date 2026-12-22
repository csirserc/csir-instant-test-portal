import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { hashPassword, validatePassword } from '$lib/server/auth.js';
import { parseBody, requireAdmin } from '$lib/server/api.js';
export async function PUT(event) {
  const { user: admin, error } = requireAdmin(event); if (error) return error;
  const id = Number(event.params.id); if (!Number.isInteger(id)) return json({ error: 'Invalid user id' }, { status: 400 });
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id); if (!target) return json({ error: 'User not found' }, { status: 404 });
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : target.full_name;
  const role = ['admin', 'staff'].includes(body.role) ? body.role : target.role;
  if (fullName.length < 2) return json({ error: 'Full name is required' }, { status: 400 });
  if (target.role === 'admin' && role === 'staff' && db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c <= 1) return json({ error: 'Cannot demote the last administrator' }, { status: 400 });
  if (typeof body.password === 'string' && body.password) {
    const check = validatePassword(body.password); if (!check.valid) return json({ error: check.errors[0], errors: check.errors }, { status: 400 });
    const { hash, salt } = hashPassword(body.password);
    db.prepare('UPDATE users SET full_name = ?, role = ?, password_hash = ?, salt = ? WHERE id = ?').run(fullName, role, hash, salt, id);
  } else db.prepare('UPDATE users SET full_name = ?, role = ? WHERE id = ?').run(fullName, role, id);
  return json({ id, username: target.username, full_name: fullName, role });
}
export async function DELETE(event) {
  const { user: admin, error } = requireAdmin(event); if (error) return error;
  const id = Number(event.params.id); if (!Number.isInteger(id)) return json({ error: 'Invalid user id' }, { status: 400 });
  if (id === admin.id) return json({ error: 'You cannot delete your own account' }, { status: 400 });
  const target = db.prepare('SELECT role FROM users WHERE id = ?').get(id); if (!target) return json({ error: 'User not found' }, { status: 404 });
  if (target.role === 'admin' && db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get().c <= 1) return json({ error: 'Cannot delete the last administrator' }, { status: 400 });
  db.prepare('DELETE FROM users WHERE id = ?').run(id); return json({ ok: true });
}
