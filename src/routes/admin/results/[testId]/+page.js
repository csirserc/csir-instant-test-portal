import { error } from '@sveltejs/kit';
export async function load({ params, fetch }) {
  const res = await fetch(`/api/admin/tests/${params.testId}/results`);
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw error(res.status, payload.error || 'Failed to load results');
  return payload;
}
