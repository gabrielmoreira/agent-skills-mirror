import unittest

from checkout.pricing import line_total, to_cents


class PricingTest(unittest.TestCase):
    def test_whole_cents_stay_as_they_are(self):
        self.assertEqual(to_cents(12.34), 1234)

    def test_half_cent_rounds_up(self):
        self.assertEqual(to_cents(0.125), 13)

    def test_line_total_multiplies_rounded_price(self):
        self.assertEqual(line_total(1.10, 3), 330)
