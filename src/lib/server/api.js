import { json } from '@sveltejs/kit';
import { db, generatePublicId } from './db.js';
import { SESSION_COOKIE, getSessionUser } from './auth.js';
export async function parseBody(request) { try { return await request.json(); } catch { return null; } }
export function getClientIp(event) { return event.getClientAddress?.() || event.request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'; }
const secureCookie = () => (process.env.ORIGIN || '').startsWith('https://');
export function setSessionCookie(cookies, token, expiresAt) { cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', expires: new Date(expiresAt), secure: secureCookie() }); }
export function clearSessionCookie(cookies) { cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', expires: new Date(0), secure: secureCookie() }); }
export function requireUser(event) {
  const user = event.locals.user || getSessionUser(event.cookies.get(SESSION_COOKIE));
  if (!user) return { error: json({ error: 'Unauthorized' }, { status: 401 }) };
  return { user };
}
export function requireAdmin(event) {
  const { user, error } = requireUser(event);
  if (error) return { error };
  if (user.role !== 'admin') return { error: json({ error: 'Forbidden: admin only' }, { status: 403 }) };
  return { user };
}
export function generateUniquePublicId() {
  const check = db.prepare('SELECT id FROM tests WHERE public_id = ?');
  for (let i = 0; i < 10; i++) { const id = generatePublicId(); if (!check.get(id)) return id; }
  throw new Error('Could not generate a unique public_id');
}
export function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}
export const FREQUENCIES = ['One-Time', 'Daily', 'Weekly', 'Monthly', 'Quarterly'];
export const STATUSES = ['draft', 'active', 'upcoming', 'closed'];
export const VALID_OPTIONS = ['A', 'B', 'C', 'D'];
export function cleanQuestion(q, index) {
  const cleaned = {
    question_text: typeof q?.question_text === 'string' ? q.question_text.trim() : '',
    option_a: typeof q?.option_a === 'string' ? q.option_a.trim() : '',
    option_b: typeof q?.option_b === 'string' ? q.option_b.trim() : '',
    option_c: typeof q?.option_c === 'string' ? q.option_c.trim() : '',
    option_d: typeof q?.option_d === 'string' ? q.option_d.trim() : '',
    correct_option: q?.correct_option,
    explanation: typeof q?.explanation === 'string' ? q.explanation.trim() || null : null
  };
  if (!cleaned.question_text || !cleaned.option_a || !cleaned.option_b || !cleaned.option_c || !cleaned.option_d) return { error: `Question ${index + 1} must have question text and all 4 options` };
  if (!VALID_OPTIONS.includes(cleaned.correct_option)) return { error: `Question ${index + 1} must have a correct option of A, B, C, or D` };
  return { question: cleaned };
}
export function parseAnswers(v) { try { const p = JSON.parse(v || '{}'); return p && typeof p === 'object' ? p : {}; } catch { return {}; } }
export function parseOrder(v) {
  try { const p = JSON.parse(v || '{}');
    if (Array.isArray(p)) return { order: p, optionMaps: {} };
    return { order: Array.isArray(p.order) ? p.order : [], optionMaps: p.optionMaps || {} };
  } catch { return { order: [], optionMaps: {} }; }
}
export function isTestLive(test, now = new Date()) {
  if (!test || test.status !== 'active') return false;
  if (test.starts_at && new Date(test.starts_at) > now) return false;
  if (test.ends_at && new Date(test.ends_at) < now) return false;
  return true;
}
export function gradeSession(session, questions, optionMaps = {}) {
  const answers = parseAnswers(session.answers_json);
  let correct = 0, wrong = 0, unanswered = 0; const review = [];
  for (const q of questions) {
    const displayed = answers[String(q.id)] ?? null;
    const original = displayed ? (optionMaps[q.id]?.[displayed] ?? displayed) : null;
    const isCorrect = original === q.correct_option;
    if (!displayed) unanswered++; else if (isCorrect) correct++; else wrong++;
    review.push({ questionId: q.id, question_text: q.question_text, option_a: q.option_a, option_b: q.option_b, option_c: q.option_c, option_d: q.option_d, correct_option: q.correct_option, selected_option: displayed, selected_original: original, isCorrect, explanation: q.explanation || null });
  }
  return { correct, wrong, unanswered, review, totalQuestions: questions.length };
}
