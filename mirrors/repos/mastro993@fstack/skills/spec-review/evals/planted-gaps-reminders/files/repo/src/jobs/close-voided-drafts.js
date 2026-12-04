import { db } from '../db.js';

export async function closeVoidedDrafts() {
  await db.query("DELETE FROM invoices WHERE status = 'void' AND due_date < now() - interval '1 year'");
}
