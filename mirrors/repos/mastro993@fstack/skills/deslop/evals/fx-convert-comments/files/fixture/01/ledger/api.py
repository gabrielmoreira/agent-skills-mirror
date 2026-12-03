# SPDX-License-Identifier: MIT
from ledger.rates import RATES


def currencies():
    """Sorted list of the currency codes the ledger accepts."""
    return sorted(RATES)


def is_supported(code):
    """True when the ledger accepts the currency code."""
    return code in RATES
