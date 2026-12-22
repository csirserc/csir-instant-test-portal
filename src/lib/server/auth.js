import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from './db.js';

export const SESSION_COOKIE = 'session';
export const SESSION_TTL_HOURS = 12;
export const MAX_LOGIN_FAILURES = 5;
export const LOCKOUT_MINUTES = 15;

export function validatePassword(password) {
  const errors = [];
  if (typeof password !== 'string' || password.length < 12) errors.push('Password must be at least 12 characters long.');
  if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter.');
  if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter.');
  if (!/[0-9]/.test(password)) errors.push('Password must contain at least one number.');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Password must contain at least one special character.');
  return { valid: errors.length === 0, errors };
}
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return { hash: scryptSync(password, salt, 64).toString('hex'), salt };
}
export function verifyPassword(password, hash, salt) {
  const derived = scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  return derived.length === stored.length && timingSafeEqual(derived, stored);
}
export function createUser(u) {
  const { hash, salt } = hashPassword(u.password);
  const info = db.prepare('INSERT INTO users (username, full_name, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)')
    .run(u.username.trim().toLowerCase(), u.full_name.trim(), hash, salt, u.role === 'staff' ? 'staff' : 'admin');
  return info.lastInsertRowid;
}
export function getUserByUsername(username) {
  return db.prepare('SELECT * FROM users WHERE username = ?').get(String(username ?? '').trim().toLowerCase());
}
export function getUserById(id) {
  return db.prepare('SELECT id, username, full_name, role, created_at FROM users WHERE id = ?').get(id) ?? null;
}
export function createSession(userId, ttlHours = SESSION_TTL_HOURS) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + ttlHours * 3600 * 1000).toISOString();
  db.prepare('INSERT INTO user_sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);
  return { token, expiresAt };
}
export function getSessionUser(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.id, u.username, u.full_name, u.role, s.expires_at
    FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`).get(token);
  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) { db.prepare('DELETE FROM user_sessions WHERE token = ?').run(token); return null; }
  return { id: row.id, username: row.username, full_name: row.full_name, role: row.role };
}
export function destroySession(token) { if (token) db.prepare('DELETE FROM user_sessions WHERE token = ?').run(token); }
export function recordLoginAttempt(ip, username, success = 0) {
  db.prepare('INSERT INTO login_attempts (ip, username, success) VALUES (?, ?, ?)').run(ip || 'unknown', String(username ?? '').trim().toLowerCase(), success ? 1 : 0);
}
export function isRateLimited(ip, username) {
  const row = db.prepare(`
    SELECT COUNT(*) AS count FROM login_attempts WHERE ip = ? AND username = ? AND success = 0
    AND attempted_at >= datetime('now', ?)`).get(ip || 'unknown', String(username ?? '').trim().toLowerCase(), `-${LOCKOUT_MINUTES} minutes`);
  return row.count >= MAX_LOGIN_FAILURES;
}
export function clearLoginAttempts(ip, username) {
  db.prepare('DELETE FROM login_attempts WHERE ip = ? AND username = ?').run(ip || 'unknown', String(username ?? '').trim().toLowerCase());
}
