import { error } from '@sveltejs/kit';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';

const TYPES = { png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg' };

export async function GET({ params }) {
  // Only logo.* files may be served — no path traversal.
  if (!/^logo\.(png|svg|webp|jpe?g)$/.test(params.file)) throw error(404, 'Not found');
  const ext = params.file.split('.').pop().toLowerCase();
  try {
    const data = await readFile(join(process.env.UPLOAD_DIR || join(process.cwd(), 'static', 'uploads'), params.file));
    return new Response(data, {
      headers: {
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=86400'
      }
    });
  } catch {
    throw error(404, 'Not found');
  }
}
