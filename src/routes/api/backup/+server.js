import { json } from '@sveltejs/kit';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFile, unlink } from 'node:fs/promises';
import { db } from '$lib/server/db.js';
import { requireAdmin } from '$lib/server/api.js';
export async function GET(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const filename = `portal-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.db`;
  const tmpPath = join(tmpdir(), filename);
  try { await db.backup(tmpPath); return new Response(await readFile(tmpPath), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${filename}"` } }); }
  finally { await unlink(tmpPath).catch(() => {}); }
}
