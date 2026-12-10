import unittest

from reports.monthly import monthly_totals


class MonthlyTest(unittest.TestCase):
    def test_sums_each_month(self):
        sales = [("2026-10-31", 100), ("2026-11-01", 200), ("2026-11-30", 300)]
        self.assertEqual(monthly_totals(sales), {"2026-10": 100, "2026-11": 500})
