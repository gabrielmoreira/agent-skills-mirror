// Canonical form of an email address, used as the account key.
export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}
