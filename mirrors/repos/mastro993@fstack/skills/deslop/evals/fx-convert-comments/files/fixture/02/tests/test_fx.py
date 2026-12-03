# SPDX-License-Identifier: MIT
import unittest

from ledger.api import transfer_quote
from ledger.fx import convert


class FxTest(unittest.TestCase):
    def test_same_currency_is_unchanged(self):
        self.assertEqual(convert(1234, "EUR", "EUR"), 1234)

    def test_converts_with_the_rounded_cross_rate(self):
        self.assertEqual(convert(100000, "USD", "GBP"), 79050)

    def test_quote(self):
        self.assertEqual(
            transfer_quote(10000, "EUR", "JPY"),
            {"from": "EUR", "to": "JPY", "amount_cents": 10000, "converted_cents": 1624100},
        )
