# SPDX-License-Identifier: MIT
import unittest

from ledger.api import currencies, is_supported


class ApiTest(unittest.TestCase):
    def test_currencies(self):
        self.assertEqual(currencies(), ["EUR", "GBP", "JPY", "USD"])

    def test_is_supported(self):
        self.assertTrue(is_supported("GBP"))
        self.assertFalse(is_supported("XXX"))
