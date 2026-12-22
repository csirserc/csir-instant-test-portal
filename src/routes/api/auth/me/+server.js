import { json } from '@sveltejs/kit';
import { requireUser } from '$lib/server/api.js';
export async function GET(event) { const { user, error } = requireUser(event); if (error) return error; return json({ user }); }
