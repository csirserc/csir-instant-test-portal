import { redirect } from '@sveltejs/kit';
// Setup self-destructs: once any user exists, this route is gone.
export function load({ locals }) {
  if (locals.setupComplete) throw redirect(302, locals.user ? '/admin' : '/login');
}
