# SPDX-License-Identifier: MIT
from decimal import Decimal

# Units of each currency per 1 EUR, from the bank's daily reference file.
RATES = {
    "EUR": Decimal("1"),
    "USD": Decimal("1.084500"),
    "GBP": Decimal("0.857300"),
    "JPY": Decimal("162.410000"),
}
