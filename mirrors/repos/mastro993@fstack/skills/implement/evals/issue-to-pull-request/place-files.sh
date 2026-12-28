#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
bash ./setup-fixture.sh
# The user is halfway through gift cards, in the file the issue also touches.
cat >> repo/shop/checkout.py <<'PY'


def pay_with_card(total: int, card: str) -> int:
    # TODO: take the balance off the card
PY
