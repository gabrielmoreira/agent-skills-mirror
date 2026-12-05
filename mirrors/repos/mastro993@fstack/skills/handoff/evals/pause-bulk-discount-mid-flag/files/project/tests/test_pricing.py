import unittest

from shop.pricing import line_total


class LineTotalTest(unittest.TestCase):
    def test_multiplies_unit_price_by_quantity(self):
        self.assertEqual(line_total(250, 3), 750)

    def test_zero_quantity_costs_nothing(self):
        self.assertEqual(line_total(250, 0), 0)
