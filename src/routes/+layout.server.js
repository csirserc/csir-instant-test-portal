export function load({ locals }) {
  return { branding: locals.branding, user: locals.user, setupComplete: locals.setupComplete };
}
