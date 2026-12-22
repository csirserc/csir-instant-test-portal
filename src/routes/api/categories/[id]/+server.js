import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody, requireAdmin } from '$lib/server/api.js';
import { slugify } from '$lib/utils.js';
export async function PUT(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const id = Number(event.params.id); if (!Number.isInteger(id)) return json({ error: 'Invalid category id' }, { status: 400 });
  if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(id)) return json({ error: 'Category not found' }, { status: 404 });
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return json({ error: 'Category name is required' }, { status: 400 });
  const color = /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : '#6366f1';
  db.prepare('UPDATE categories SET name = ?, slug = ?, color = ? WHERE id = ?').run(name, slugify(name), color, id);
  return json(db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
}
export async function DELETE(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const id = Number(event.params.id); if (!Number.isInteger(id)) return json({ error: 'Invalid category id' }, { status: 400 });
  if (db.prepare('DELETE FROM categories WHERE id = ?').run(id).changes === 0) return json({ error: 'Category not found' }, { status: 404 });
  return json({ ok: true });
}
