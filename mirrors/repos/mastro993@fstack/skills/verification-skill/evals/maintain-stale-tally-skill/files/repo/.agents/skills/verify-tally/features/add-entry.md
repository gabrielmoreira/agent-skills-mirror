# Record a payment

A desk clerk records a payment with an amount, a memo, and optionally the customer's email.

## Sub-features

- `add-plain` records an amount and memo.
- `add-customer` records the customer's email with the entry.
- `add-reject` refuses a zero or negative amount.

## How to get to it (user POV)

- Run `bin/tally add <amount> <memo> [--who <email>]`.

## Driving it with bin/tally

Preconditions:

- The baseline from the README.

- **Plain.** Run `bin/tally add 12.50 "Bell"`. Exit `0`, stdout `added #4: 12.50 Bell`.
- **With customer.** Run `bin/tally add 30.00 "Lights" --who cara.demo@demo.example`. Exit `0`, stdout `added #5: 30.00 Lights`.
- **Reject.** Run `bin/tally add 0 "Nothing"`. Exit `1`, stderr `error: amount must be positive`.
- **Proof.** Run `bin/tally list --json`. Entry `5` has customer `cara.demo@demo.example`, and `total` is `225.99`.

## Gotchas

- Amounts are euros with a dot; `12,50` is rejected by Python's decimal parser with a traceback.
