import unittest

from shop.shipping import FLAT_SHIPPING, shipping_cost


def order(*prices):
    return {"items": [{"sku": f"SKU-{i}", "price": p, "qty": 1} for i, p in enumerate(prices)]}


class ShippingCostTest(unittest.TestCase):
    def test_free_from_the_threshold(self):
        self.assertEqual(shipping_cost(order(60, 40)), 0)

    def test_flat_fee_below_the_threshold(self):
        self.assertEqual(shipping_cost(order(30, 20)), FLAT_SHIPPING)


if __name__ == "__main__":
    unittest.main()
