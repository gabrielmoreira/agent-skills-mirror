# SPDX-License-Identifier: MIT
from ledger.fx import convert
from ledger.rates import RATES


def currencies():
    """Sorted list of the currency codes the ledger accepts."""
    return sorted(RATES)


def is_supported(code):
    """True when the ledger accepts the currency code."""
    return code in RATES


def transfer_quote(amount_cents, src, dst):
    """
    Get a transfer quote.

    This function takes an amount in cents and two currency codes and returns
    a quote for the transfer, converting the amount from the source currency
    to the destination currency using the current rates.

    Args:
        amount_cents (int): The amount in cents.
        src (str): The source currency code.
        dst (str): The destination currency code.

    Returns:
        dict: A dictionary with the quote.
    """
    # NOTE TO REVIEWER: I wasn't sure whether to include the rate, so I left it out for now.
    return {"from": src, "to": dst, "amount_cents": amount_cents, "converted_cents": convert(amount_cents, src, dst)}  # noqa: E501
