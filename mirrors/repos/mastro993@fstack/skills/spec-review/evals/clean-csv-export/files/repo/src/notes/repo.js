import { db } from '../db.js';

// Every note of one user, oldest first: [{ id, title, body, createdAt: Date }].
export function listNotes(userId) {
  return db
    .prepare('SELECT id, title, body, created_at FROM notes WHERE user_id = ? ORDER BY created_at')
    .all(userId)
    .map((r) => ({ id: r.id, title: r.title, body: r.body, createdAt: new Date(r.created_at) }));
}
