import unittest
from datetime import date

from shop.coupons import discount_percent


class CouponsTest(unittest.TestCase):
    def test_valid(self):
        self.assertEqual(discount_percent("WELCOME10", date(2026, 1, 30)), 10)

    def test_expired(self):
        self.assertEqual(discount_percent("WELCOME10", date(2026, 2, 1)), 0)

    def test_unknown(self):
        self.assertEqual(discount_percent("NOPE", date(2026, 1, 1)), 0)
