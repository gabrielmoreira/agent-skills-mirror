import unittest

from reports.weekly import weekly_totals


class WeeklyTest(unittest.TestCase):
    def test_sums_each_week(self):
        sales = [("2026-11-01", 100), ("2026-11-02", 200), ("2026-11-08", 300)]
        self.assertEqual(weekly_totals(sales), {"2026-W44": 100, "2026-W45": 500})
