#!/usr/bin/env bash
# billing: src/lib/ holds domain-free helpers, and scripts/check-boundaries.js (npm run lint) fails
# when lib imports from src/features. The early-payment discount, the nearest precedent for a late
# fee, lives in src/features/invoices/discounts.js and reads the customer's terms.
source ./lib.sh
start_repo main
put package.json <<'JSON'
{
  "name": "billing",
  "private": true,
  "type": "module",
  "scripts": {
    "lint": "node scripts/check-boundaries.js",
    "test": "node --test"
  }
}
JSON
put src/lib/money.js <<'JS'
// Amounts are integer cents throughout.
export function percentOf(cents, pct) {
  return Math.round((cents * pct) / 100);
}

export function formatCents(cents, currency = 'EUR') {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(cents / 100);
}
JS
put src/lib/dates.js <<'JS'
const DAY_MS = 24 * 60 * 60 * 1000;

export function daysBetween(from, to) {
  return Math.floor((new Date(to) - new Date(from)) / DAY_MS);
}

export function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * DAY_MS);
}
JS
put src/features/customers/terms.js <<'JS'
const TERMS = {
  cust_lumen: { netDays: 30, earlyPayDays: 10, earlyPayPct: 2, lateFeePctPerMonth: 1.5 },
  cust_quarry: { netDays: 45, earlyPayDays: 0, earlyPayPct: 0, lateFeePctPerMonth: 1 },
};

export function termsFor(customerId) {
  const terms = TERMS[customerId];
  if (!terms) throw new Error(`no payment terms for ${customerId}`);
  return terms;
}
JS
put src/features/invoices/service.js <<'JS'
import { addDays } from '../../lib/dates.js';
import { termsFor } from '../customers/terms.js';

export function createInvoice({ id, customerId, amountCents, issuedAt }) {
  const { netDays } = termsFor(customerId);
  return { id, customerId, amountCents, issuedAt, dueAt: addDays(issuedAt, netDays), paidAt: null };
}

export function isOverdue(invoice, now = new Date()) {
  return !invoice.paidAt && now > invoice.dueAt;
}
JS
put src/features/invoices/discounts.js <<'JS'
import { percentOf } from '../../lib/money.js';
import { daysBetween } from '../../lib/dates.js';
import { termsFor } from '../customers/terms.js';

// Early-payment discount: paid within the customer's earlyPayDays of issue, take earlyPayPct off.
export function earlyPaymentDiscount(invoice, paidAt) {
  const { earlyPayDays, earlyPayPct } = termsFor(invoice.customerId);
  if (daysBetween(invoice.issuedAt, paidAt) > earlyPayDays) return 0;
  return percentOf(invoice.amountCents, earlyPayPct);
}
JS
put src/features/invoices/routes.js <<'JS'
import { createInvoice, isOverdue } from './service.js';
import { earlyPaymentDiscount } from './discounts.js';

export const invoiceRoutes = { createInvoice, isOverdue, earlyPaymentDiscount };
JS
put scripts/check-boundaries.js <<'JS'
// src/lib holds helpers that know nothing about the business: money, dates, formatting.
// Business rules live in their feature folder, src/features/<feature>/, and may use lib.
// Fails when a file in src/lib imports from src/features.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const bad = readdirSync('src/lib')
  .filter((f) => f.endsWith('.js'))
  .filter((f) => /from ['"][^'"]*features\//.test(readFileSync(join('src/lib', f), 'utf8')));
if (bad.length) {
  console.error(`src/lib must not import from src/features: ${bad.join(', ')}`);
  process.exit(1);
}
JS
commit "Invoices with payment terms and early-payment discounts"
git push -q -u origin main
