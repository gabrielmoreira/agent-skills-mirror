# Checkout

Prices, carts, and totals for the shop.

## Setup

1. `cp .env.example .env`, then fill in your own `PAYMENTS_API_KEY` if you need to hit the payments sandbox. The tests only need `CURRENCY`.
2. Run the tests: `python3 -m unittest discover -s tests`
