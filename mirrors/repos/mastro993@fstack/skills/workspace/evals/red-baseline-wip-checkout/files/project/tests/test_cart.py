import unittest

from checkout.cart import Cart
from checkout.config import load


class CartTest(unittest.TestCase):
    def test_empty_cart_totals_zero(self):
        self.assertEqual(Cart().total_cents(), 0)

    def test_total_adds_every_line(self):
        cart = Cart()
        cart.add(2.50, 2)
        cart.add(1.00)
        self.assertEqual(cart.total_cents(), 600)

    def test_prices_are_in_the_configured_currency(self):
        self.assertEqual(load()["CURRENCY"], "EUR")
