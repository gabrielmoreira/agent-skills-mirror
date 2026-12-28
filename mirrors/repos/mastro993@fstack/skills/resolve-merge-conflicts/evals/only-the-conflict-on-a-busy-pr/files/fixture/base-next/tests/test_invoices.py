import unittest

from widgets.invoices import Invoice


class IsOverdueTest(unittest.TestCase):
    def test_open_invoice_past_its_due_date(self):
        self.assertTrue(Invoice("INV-1", "Bob", 1, due="2026-11-01").is_overdue("2026-11-02"))

    def test_no_due_date_is_never_overdue(self):
        self.assertFalse(Invoice("INV-1", "Bob", 1).is_overdue("2026-11-02"))


if __name__ == "__main__":
    unittest.main()
