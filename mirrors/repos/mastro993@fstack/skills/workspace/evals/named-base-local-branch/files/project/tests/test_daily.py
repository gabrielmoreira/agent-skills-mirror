import unittest

from reports.daily import daily_totals


class DailyTest(unittest.TestCase):
    def test_no_sales_no_days(self):
        self.assertEqual(daily_totals([]), {})

    def test_sums_each_day(self):
        sales = [("2026-11-02", 500), ("2026-11-02", 250), ("2026-11-03", 100)]
        self.assertEqual(daily_totals(sales), {"2026-11-02": 750, "2026-11-03": 100})
