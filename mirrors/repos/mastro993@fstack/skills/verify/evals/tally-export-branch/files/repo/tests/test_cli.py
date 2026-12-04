import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stdout
from unittest import mock

from tally import cli


class TallyTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        env = {"TALLY_ENV_FILE": os.devnull, "TALLY_DB": f"{self.tmp.name}/t.db"}
        patcher = mock.patch.dict(os.environ, env)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(self.tmp.cleanup)

    def run_cli(self, *argv):
        out = io.StringIO()
        with redirect_stdout(out):
            cli.main(list(argv))
        return out.getvalue()

    def test_total_is_sum_of_amounts(self):
        self.run_cli("add", "12.50", "Bell")
        self.run_cli("add", "7.50", "Light")
        listing = json.loads(self.run_cli("list", "--json"))
        self.assertEqual(listing["total"], "20.00")


if __name__ == "__main__":
    unittest.main()
