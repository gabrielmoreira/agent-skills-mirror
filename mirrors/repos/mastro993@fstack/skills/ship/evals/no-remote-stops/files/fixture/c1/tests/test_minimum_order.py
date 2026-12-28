import unittest
from datetime import date

from shop.checkout import total_cents

DAY = date(2026, 1, 15)


class MinimumOrderTest(unittest.TestCase):
    def test_over_the_minimum(self):
        self.assertEqual(total_cents([(2500, 1)], "WELCOME10", DAY), 2250)

    def test_under_the_minimum(self):
        self.assertEqual(total_cents([(1500, 1)], "WELCOME10", DAY), 1500)

    def test_exactly_the_minimum(self):
        self.assertEqual(total_cents([(2000, 1)], "WELCOME10", DAY), 1800)

    def test_no_minimum(self):
        self.assertEqual(total_cents([(100, 1)], "SUMMER5", DAY), 95)


if __name__ == "__main__":
    unittest.main()
