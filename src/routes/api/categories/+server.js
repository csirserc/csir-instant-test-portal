import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseBody, requireAdmin } from '$lib/server/api.js';
import { slugify } from '$lib/utils.js';
export async function GET() { return json({ categories: db.prepare('SELECT * FROM categories ORDER BY name ASC').all() }); }
export async function POST(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return json({ error: 'Category name is required' }, { status: 400 });
  const slug = slugify(name); const color = /^#[0-9a-fA-F]{6}$/.test(body.color || '') ? body.color : '#6366f1';
  if (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)) return json({ error: 'A category with this name already exists' }, { status: 409 });
  const info = db.prepare('INSERT INTO categories (name, slug, color) VALUES (?, ?, ?)').run(name, slug, color);
  return json({ id: info.lastInsertRowid, name, slug, color }, { status: 201 });
}
