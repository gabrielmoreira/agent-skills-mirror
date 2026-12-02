import os
import time

from tally.cli import prune


def test_deletes_old_files(tmp_path):
    old = tmp_path / "old.csv"
    old.write_text("x")
    past = time.time() - 40 * 86400
    os.utime(old, (past, past))
    assert prune(str(tmp_path), 30) == ["old.csv"]
    assert not old.exists()
