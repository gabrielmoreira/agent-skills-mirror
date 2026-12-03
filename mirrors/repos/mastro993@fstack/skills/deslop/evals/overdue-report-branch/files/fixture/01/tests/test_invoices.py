import unittest
from datetime import date

from billing.dates import days_overdue
from billing.invoices import parse_invoice


class ParseInvoiceTest(unittest.TestCase):
    def test_parses_a_valid_invoice(self):
        inv = parse_invoice({"number": "A-1", "amount_cents": 1200, "due": "2026-03-01", "paid": False})
        self.assertEqual(inv.due, date(2026, 3, 1))

    def test_rejects_a_missing_due_date(self):
        with self.assertRaises(ValueError):
            parse_invoice({"number": "A-1", "amount_cents": 1200, "paid": False})

    def test_days_overdue_is_never_negative(self):
        self.assertEqual(days_overdue(date(2026, 3, 10), date(2026, 3, 1)), 0)
