import Database from 'better-sqlite3';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';

const DB_PATH = process.env.DATABASE_PATH || join(process.cwd(), 'portal.db');

function createDb() {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('synchronous = NORMAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL, salt TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','staff')), created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS user_sessions (
      token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at DATETIME NOT NULL);
    CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ip TEXT NOT NULL, username TEXT NOT NULL,
      success INTEGER DEFAULT 0, attempted_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, slug TEXT UNIQUE NOT NULL, color TEXT DEFAULT '#6366f1');
    CREATE TABLE IF NOT EXISTS tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT, public_id TEXT UNIQUE NOT NULL, title TEXT NOT NULL, description TEXT,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      frequency TEXT NOT NULL DEFAULT 'One-Time',
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','upcoming','closed')),
      duration_minutes INTEGER DEFAULT 30, pass_percentage REAL DEFAULT 40, negative_marking REAL DEFAULT 0,
      shuffle_questions INTEGER DEFAULT 0, shuffle_options INTEGER DEFAULT 0, show_review INTEGER DEFAULT 1,
      starts_at DATETIME, ends_at DATETIME,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL, option_a TEXT NOT NULL, option_b TEXT NOT NULL, option_c TEXT NOT NULL, option_d TEXT NOT NULL,
      correct_option TEXT NOT NULL CHECK(correct_option IN ('A','B','C','D')), explanation TEXT);
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      candidate_name TEXT NOT NULL, phone_number TEXT NOT NULL, answers_json TEXT DEFAULT '{}',
      question_order_json TEXT DEFAULT '[]',
      status TEXT DEFAULT 'in_progress' CHECK(status IN ('in_progress','submitted')),
      correct_count INTEGER DEFAULT 0, wrong_count INTEGER DEFAULT 0, unanswered_count INTEGER DEFAULT 0,
      score REAL DEFAULT 0, tab_switches INTEGER DEFAULT 0,
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP, expires_at DATETIME, submitted_at DATETIME,
      UNIQUE(test_id, phone_number));
    CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_login_attempts_key ON login_attempts(ip, username, attempted_at);
    CREATE INDEX IF NOT EXISTS idx_tests_status ON tests(status);
    CREATE INDEX IF NOT EXISTS idx_tests_category ON tests(category_id);
    CREATE INDEX IF NOT EXISTS idx_questions_test ON questions(test_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_test ON sessions(test_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_test_phone ON sessions(test_id, phone_number);
  `);
  return db;
}

export const db = globalThis.__mcqDb ?? (globalThis.__mcqDb = createDb());
export default db;

export function generatePublicId() { return randomBytes(8).toString('base64url').slice(0, 10); }
export function isSetupComplete() { return db.prepare('SELECT COUNT(*) AS count FROM users').get().count > 0; }
export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}
export function setSetting(key, value) {
  db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(key, String(value ?? ''));
}
export function getAllSettings() {
  return Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map((r) => [r.key, r.value]));
}
const DEFAULT_HERO_SLIDES = [
  { kicker: 'CSIR-SERC Assessment Platform', title: 'Instant MCQ Tests, Delivered Instantly', subtitle: 'Create, publish and grade multiple-choice assessments in minutes — with QR sharing, offline-resilient auto-save and instant results.', cta_label: 'Browse Active Tests', cta_href: '#active-tests', accent: 0 },
  { kicker: 'Offline-Resilient by Design', title: 'Internet Drops? Answers Never Do', subtitle: 'Every answer saves locally first, then syncs automatically when the connection returns — candidates resume exactly where they left off.', cta_label: 'See How It Works', cta_href: '#active-tests', accent: 1 },
  { kicker: 'Results in Seconds', title: 'Grade Instantly. Report Professionally.', subtitle: 'Negative marking, pass thresholds and tab-switch alerts — exported as CSV or a print-ready A4 report, signed and verified.', cta_label: 'View Active Tests', cta_href: '#active-tests', accent: 2 }
];

export function getBranding() {
  let heroSlides = [];
  try { const p = JSON.parse(getSetting('hero_slides', '[]')); if (Array.isArray(p)) heroSlides = p; } catch {}
  if (!heroSlides.length) heroSlides = DEFAULT_HERO_SLIDES;
  return {
    portal_name: getSetting('portal_name', 'Instant MCQ Test Portal'),
    org_name: getSetting('org_name', 'CSIR-SERC'),
    tagline: getSetting('tagline', ''),
    accent_color: getSetting('accent_color', '#2563eb'),
    accent_color_2: getSetting('accent_color_2', '#7c3aed'),
    logo_path: getSetting('logo_path', ''),
    custom_org_note: getSetting('custom_org_note', ''),
    hero_slides: heroSlides
  };
}
