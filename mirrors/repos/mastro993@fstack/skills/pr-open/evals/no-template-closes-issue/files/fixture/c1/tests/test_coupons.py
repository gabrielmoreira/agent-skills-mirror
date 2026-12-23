import unittest
from datetime import date

from shop.coupons import discount_percent


class CouponTest(unittest.TestCase):
    def test_before_expiry_gets_discount(self):
        self.assertEqual(discount_percent("WELCOME10", date(2026, 1, 30)), 10)

    def test_expiry_date_is_rejected(self):
        self.assertEqual(discount_percent("WELCOME10", date(2026, 1, 31)), 0)

    def test_after_expiry_is_rejected(self):
        self.assertEqual(discount_percent("WELCOME10", date(2026, 2, 1)), 0)


if __name__ == "__main__":
    unittest.main()
