// Per-line discount in cents for a cart line. Promotions are elided in this fixture.
export function discountFor(line) {
  return line.promoCents ?? 0;
}
