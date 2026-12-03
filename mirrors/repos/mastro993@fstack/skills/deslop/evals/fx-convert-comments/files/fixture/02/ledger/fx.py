# SPDX-License-Identifier: MIT
from decimal import ROUND_HALF_EVEN, Decimal

# Import the rates table
from ledger.rates import RATES

# The bank publishes cross rates rounded to 6 places and settles on those; computing with the
# unrounded ratio drifts by a cent on large transfers, so round the rate before multiplying.
_RATE_PLACES = Decimal("0.000001")


def convert(amount_cents, src, dst):
    # Check if the currencies are the same
    if src == dst:
        return amount_cents  # Return early
    # Get the rate
    rate = (RATES[dst] / RATES[src]).quantize(_RATE_PLACES)
    # Updated to use Decimal as requested in review
    # old_rate = float(RATES[dst]) / float(RATES[src])
    # return int(amount_cents * old_rate)
    # Banker's rounding: the bank rounds half to even, and our totals must match its statements.
    return int((Decimal(amount_cents) * rate).to_integral_value(rounding=ROUND_HALF_EVEN))
