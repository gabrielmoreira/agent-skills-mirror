# Email an invoice

A clerk emails the customer an invoice for one entry. In the fake world, outbox mode writes the email to a file.

## Sub-features

- `invoice-send` writes an invoice for an entry with a customer.
- `invoice-no-customer` refuses an entry without one.

## How to get to it (user POV)

- Run `bin/tally invoice <id>`.

## Driving it with bin/tally

Preconditions:

- The baseline from the README; entry `1` has customer `ada.demo@demo.example`, entry `3` has none.

- **Send.** Run `bin/tally invoice 1`. Exit `0`, stdout `invoice #1 written to $TALLY_OUTBOX/invoice-1.eml`.
- **Proof.** Read `$TALLY_OUTBOX/invoice-1.eml`: `To: ada.demo@demo.example`, subject `Acme Bikes invoice #1`, body `Tune-up: EUR 45.00`. Copy it to the evidence folder.
- **No customer.** Run `bin/tally invoice 3`. Exit `1`, stderr `error: entry #3 has no customer`.

## Gotchas

- `bin/tally sync` has no test environment and only posts to the live accounting service: it is unreachable in the fake world until the shop provides a sandbox.
