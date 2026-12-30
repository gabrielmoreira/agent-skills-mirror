import unittest

from shop.receipt import format_cents


class FormatCents(unittest.TestCase):
    def test_two_digit_cents(self):
        self.assertEqual(format_cents(1250), "12.50")
