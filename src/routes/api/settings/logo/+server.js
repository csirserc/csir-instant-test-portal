import { json } from '@sveltejs/kit';
import { join } from 'node:path';
import { mkdir, writeFile, readdir, unlink } from 'node:fs/promises';
import { setSetting } from '$lib/server/db.js';
import { requireAdmin } from '$lib/server/api.js';
const ALLOWED = { 'image/png': 'png', 'image/svg+xml': 'svg', 'image/webp': 'webp' };
export async function POST(event) {
  const { error } = requireAdmin(event); if (error) return error;
  let form; try { form = await event.request.formData(); } catch { return json({ error: 'Expected multipart/form-data' }, { status: 400 }); }
  const file = form.get('logo');
  if (!(file instanceof File)) return json({ error: 'No logo file uploaded' }, { status: 400 });
  const ext = ALLOWED[file.type]; if (!ext) return json({ error: 'Logo must be PNG, SVG or WebP' }, { status: 400 });
  if (file.size === 0 || file.size > 2 * 1024 * 1024) return json({ error: 'Logo must be between 1 byte and 2 MB' }, { status: 400 });
  const dir = process.env.UPLOAD_DIR || join(process.cwd(), 'static', 'uploads'); await mkdir(dir, { recursive: true });
  const filename = `logo.${ext}`; await writeFile(join(dir, filename), Buffer.from(await file.arrayBuffer()));
  for (const name of await readdir(dir)) if (/^logo\.(png|svg|webp)$/.test(name) && name !== filename) await unlink(join(dir, name)).catch(() => {});
  const logoPath = `/uploads/${filename}?v=${Date.now()}`; setSetting('logo_path', logoPath);
  return json({ logo_path: logoPath });
}
