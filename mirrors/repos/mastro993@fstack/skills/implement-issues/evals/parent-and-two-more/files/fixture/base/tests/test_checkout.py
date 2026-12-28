import unittest
from datetime import date

from shop.checkout import total_cents
from shop.quote_api import quote

DAY = date(2026, 1, 15)


class CheckoutTest(unittest.TestCase):
    def test_coupon_comes_off_the_total(self):
        self.assertEqual(total_cents([(2500, 2)], "WELCOME10", DAY), 4500)

    def test_no_coupon(self):
        self.assertEqual(total_cents([(2500, 2)], "", DAY), 5000)

    def test_expired_coupon(self):
        self.assertEqual(total_cents([(2500, 2)], "WELCOME10", date(2026, 2, 1)), 5000)

    def test_quote_for_the_app(self):
        self.assertEqual(quote("WELCOME10", DAY), {"code": "WELCOME10", "percent": 10, "valid": True})


if __name__ == "__main__":
    unittest.main()
