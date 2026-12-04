import { discountFor } from './discounts.js';

// The order total in cents: each line's price times quantity, minus its discount.
export function computeTotal(cart) {
  return cart.lines.reduce(
    (sum, line) => sum + line.priceCents * line.qty - discountFor(line),
    0,
  );
}
