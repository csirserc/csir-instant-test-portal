import { redirect } from '@sveltejs/kit';
import { getBranding, isSetupComplete } from '$lib/server/db.js';
import { SESSION_COOKIE, getSessionUser } from '$lib/server/auth.js';

export async function handle({ event, resolve }) {
  const { pathname } = event.url;
  const setupComplete = isSetupComplete();
  event.locals.branding = getBranding();
  event.locals.setupComplete = setupComplete;
  event.locals.user = null;

  const token = event.cookies.get(SESSION_COOKIE);
  if (token) {
    const user = getSessionUser(token);
    if (user) event.locals.user = user;
    else event.cookies.delete(SESSION_COOKIE, { path: '/' });
  }

  if (!setupComplete && (pathname.startsWith('/admin') || pathname === '/login')) throw redirect(302, '/setup');
  if (setupComplete && pathname === '/setup') throw redirect(302, event.locals.user ? '/admin' : '/login');
  if (pathname.startsWith('/admin') && !event.locals.user) {
    throw redirect(302, `/login?next=${encodeURIComponent(pathname)}`);
  }
  return resolve(event);
}
