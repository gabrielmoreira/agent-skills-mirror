import unittest

from ledgerly import format_amount, line_total


class LineTotalTest(unittest.TestCase):
    def test_multiplies_price_by_quantity(self):
        self.assertEqual(line_total(2.5, 4), 10.0)

    def test_rounds_to_cents(self):
        self.assertEqual(line_total(0.333, 3), 1.0)


class FormatAmountTest(unittest.TestCase):
    def test_whole_amount_gets_two_zero_decimals(self):
        self.assertEqual(format_amount(1200, "EUR"), "1,200.00 EUR")

    def test_amount_with_cents(self):
        self.assertEqual(format_amount(19.99, "USD"), "19.99 USD")


if __name__ == "__main__":
    unittest.main()
