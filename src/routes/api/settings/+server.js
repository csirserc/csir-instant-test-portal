import { json } from '@sveltejs/kit';
import { getBranding, setSetting } from '$lib/server/db.js';
import { parseBody, requireAdmin } from '$lib/server/api.js';
const HEX = /^#[0-9a-fA-F]{6}$/;
export async function GET() { return json(getBranding()); }
export async function PUT(event) {
  const { error } = requireAdmin(event); if (error) return error;
  const body = await parseBody(event.request); if (!body) return json({ error: 'Invalid JSON body' }, { status: 400 });
  if (body.accent_color !== undefined && !HEX.test(body.accent_color)) return json({ error: 'accent_color must be a 6-digit hex color' }, { status: 400 });
  if (body.accent_color_2 !== undefined && !HEX.test(body.accent_color_2)) return json({ error: 'accent_color_2 must be a 6-digit hex color' }, { status: 400 });
  let heroSlides = null;
  if (body.hero_slides !== undefined) {
    if (!Array.isArray(body.hero_slides)) return json({ error: 'hero_slides must be an array' }, { status: 400 });
    heroSlides = body.hero_slides.map((s) => ({ title: typeof s?.title === 'string' ? s.title.trim() : '', subtitle: typeof s?.subtitle === 'string' ? s.subtitle.trim() : '', image: typeof s?.image === 'string' ? s.image.trim() : '' })).filter((s) => s.title);
  }
  for (const key of ['portal_name', 'org_name', 'tagline', 'accent_color', 'accent_color_2', 'custom_org_note'])
    if (typeof body[key] === 'string') setSetting(key, body[key].trim());
  if (heroSlides) setSetting('hero_slides', JSON.stringify(heroSlides));
  return json(getBranding());
}
