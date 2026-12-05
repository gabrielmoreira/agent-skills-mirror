import unittest
from datetime import date

from library.export import rows, to_csv
from library.loans import Loan

LOAN = Loan("The Quiet Orchard", "reader-104", date(2026, 12, 1))


class ExportTest(unittest.TestCase):
    def test_row_has_title_and_borrower(self):
        row = rows([LOAN])[0]
        self.assertEqual(row["title"], "The Quiet Orchard")
        self.assertEqual(row["borrower"], "reader-104")

    def test_csv_starts_with_the_header(self):
        self.assertTrue(to_csv([LOAN]).startswith("title,borrower,due_date"))

    def test_due_date_is_iso(self):
        self.assertEqual(rows([LOAN])[0]["due_date"], "2026-12-01")
