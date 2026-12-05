import unittest

from shop.pricing import line_total


class LineTotalTest(unittest.TestCase):
    def test_multiplies_unit_price_by_quantity(self):
        self.assertEqual(line_total(250, 3), 750)

    def test_zero_quantity_costs_nothing(self):
        self.assertEqual(line_total(250, 0), 0)

    def test_ten_units_get_ten_percent_off(self):
        self.assertEqual(line_total(250, 10), 2250)

    def test_nine_units_pay_full_price(self):
        self.assertEqual(line_total(300, 9), 2700)

    def test_discount_rounds_down_to_the_cent(self):
        self.assertEqual(line_total(333, 10), 2997)

    def test_bulk_can_be_turned_off(self):
        self.assertEqual(line_total(250, 10, bulk=False), 2500)
