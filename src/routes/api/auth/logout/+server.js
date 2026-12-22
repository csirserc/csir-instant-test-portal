import { json } from '@sveltejs/kit';
import { SESSION_COOKIE, destroySession } from '$lib/server/auth.js';
import { clearSessionCookie } from '$lib/server/api.js';
export async function POST({ cookies }) { destroySession(cookies.get(SESSION_COOKIE)); clearSessionCookie(cookies); return json({ ok: true }); }
