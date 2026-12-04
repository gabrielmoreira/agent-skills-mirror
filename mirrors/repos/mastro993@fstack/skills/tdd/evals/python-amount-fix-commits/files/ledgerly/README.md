# ledgerly

Small helpers for printing invoice lines.

`format_amount(value, currency)` prints an amount with a thousands separator and exactly two decimals,
followed by the currency code: `format_amount(1234.5, "EUR")` gives `1,234.50 EUR`.

Run the tests with `python3 -m unittest`.
