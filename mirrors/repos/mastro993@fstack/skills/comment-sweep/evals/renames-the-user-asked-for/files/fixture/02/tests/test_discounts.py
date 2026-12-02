import unittest
from datetime import date

from shop import discounts
from shop.cart import Cart, Line


class DiscountTest(unittest.TestCase):
    def setUp(self):
        discounts.RULES.clear()
        discounts.add("TEN", 10, date(2026, 1, 1))

    def test_applies_percent_rounding_down(self):
        self.assertEqual(discounts.calc(999, "TEN", date(2026, 1, 5)), 900)

    def test_expired_code_is_ignored(self):
        self.assertEqual(discounts.calc(1000, "TEN", date(2026, 3, 1)), 1000)

    def test_cart_total_uses_code(self):
        cart = Cart([Line("a", 500, 2)], code="TEN")
        self.assertEqual(cart.total_cents(date(2026, 1, 2)), 900)


if __name__ == "__main__":
    unittest.main()
