import { db } from '$lib/server/db.js';
import { isTestLive } from '$lib/server/api.js';
export function load() {
  const now = new Date();
  const allTests = db.prepare('SELECT * FROM tests ORDER BY created_at DESC').all();
  const stats = {
    testsConducted: db.prepare("SELECT COUNT(*) AS c FROM tests WHERE status IN ('active','closed')").get().c,
    activeNow: allTests.filter((t) => isTestLive(t, now)).length,
    upcoming: allTests.filter((t) => t.status === 'upcoming' || (t.status === 'active' && t.starts_at && new Date(t.starts_at) > now)).length,
    totalCandidates: db.prepare("SELECT COUNT(*) AS c FROM sessions WHERE status = 'submitted'").get().c
  };
  const rows = db.prepare(`SELECT t.id, t.public_id, t.title, t.description, t.status, t.frequency, t.duration_minutes, t.pass_percentage, t.negative_marking, t.starts_at, t.ends_at, c.name AS category_name, c.slug AS category_slug, c.color AS category_color, (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questionCount FROM tests t LEFT JOIN categories c ON c.id = t.category_id WHERE t.status = 'active' ORDER BY t.created_at DESC`).all();
  return { stats, tests: rows.filter((t) => isTestLive(t, now)), categories: db.prepare('SELECT * FROM categories ORDER BY name ASC').all() };
}
