import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
export async function GET({ params }) {
  const test = db.prepare('SELECT t.*, c.name AS category_name, c.slug AS category_slug, c.color AS category_color FROM tests t LEFT JOIN categories c ON c.id = t.category_id WHERE t.public_id = ?').get(params.publicId);
  if (!test) return json({ error: 'Test not found' }, { status: 404 });
  const questions = db.prepare('SELECT id, question_text, option_a, option_b, option_c, option_d, explanation FROM questions WHERE test_id = ? ORDER BY id ASC').all(test.id);
  return json({ ...test, questions });
}
