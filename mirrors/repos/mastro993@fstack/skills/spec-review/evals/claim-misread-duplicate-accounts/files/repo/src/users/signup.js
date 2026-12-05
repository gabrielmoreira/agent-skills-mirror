import { db } from '../db.js';
import { normalizeEmail } from './email.js';
import { hashPassword } from './password.js';

export async function signup(input) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(input.email);
  if (existing) throw new Error('email already registered');
  const email = normalizeEmail(input.email);
  const hash = await hashPassword(input.password);
  return db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email, hash).lastInsertRowid;
}
