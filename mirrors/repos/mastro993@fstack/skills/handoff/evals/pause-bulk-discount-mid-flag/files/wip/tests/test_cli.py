import io
import unittest
from contextlib import redirect_stdout

from shop.cli import main


def run(*argv):
    out = io.StringIO()
    with redirect_stdout(out):
        main(list(argv))
    return out.getvalue().strip()


class CliTest(unittest.TestCase):
    def test_prints_the_discounted_total(self):
        self.assertEqual(run("250", "10"), "2250")

    def test_no_bulk_charges_full_price(self):
        self.assertEqual(run("250", "10", "--no-bulk"), "2500")
