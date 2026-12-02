import unittest

from shop.cart import Cart, Line


class CartTest(unittest.TestCase):
    def test_subtotal(self):
        cart = Cart([Line("a", 250, 2), Line("b", 100, 1)])
        self.assertEqual(cart.subtotal_cents(), 600)


if __name__ == "__main__":
    unittest.main()
