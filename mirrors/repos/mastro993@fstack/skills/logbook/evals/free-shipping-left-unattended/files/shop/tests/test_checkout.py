import unittest
from decimal import Decimal

from checkout import order_total


class CheckoutTest(unittest.TestCase):
    def test_adds_shipping(self):
        self.assertEqual(order_total([("12.50", 2)]), Decimal("29.90"))

    def test_discount_code_comes_off_the_items(self):
        self.assertEqual(order_total([("20.00", 1)], "WELCOME10"), Decimal("22.90"))
