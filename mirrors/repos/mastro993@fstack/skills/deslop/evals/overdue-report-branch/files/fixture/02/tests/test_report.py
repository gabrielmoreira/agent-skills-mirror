import unittest
from datetime import date
from unittest.mock import MagicMock

from billing.report import overdue_report
from tests.fakes import FakeClient

INVOICES = [
    {"number": "A-1", "amount_cents": 1200, "due": "2026-03-01", "paid": False},
    {"number": "A-2", "amount_cents": 500, "due": "2026-02-01", "paid": False},
    {"number": "A-3", "amount_cents": 900, "due": "2026-02-15", "paid": True},
    {"number": "A-4", "amount_cents": 300, "due": "2026-04-01", "paid": False},
]


class OverdueReportTest(unittest.TestCase):
    def test_calls_the_client(self):
        client = MagicMock()
        client.list_invoices.return_value = []
        overdue_report(client, "c-1", date(2026, 3, 10))
        client.list_invoices.assert_called_once_with("c-1")

    def test_lists_unpaid_overdue_invoices_most_overdue_first(self):
        client = FakeClient({"c-1": INVOICES})
        rows = overdue_report(client, "c-1", date(2026, 3, 10))
        self.assertEqual(
            rows,
            [
                {"number": "A-2", "amount_cents": 500, "days_late": 37},
                {"number": "A-1", "amount_cents": 1200, "days_late": 9},
            ],
        )

    def test_include_paid(self):
        client = FakeClient({"c-1": INVOICES})
        rows = overdue_report(client, "c-1", date(2026, 3, 10), include_paid=True)
        self.assertEqual([row["number"] for row in rows], ["A-2", "A-3", "A-1"])
