import os
import time

from tally.cli import prune


def _old_file(tmp_path):
    old = tmp_path / "old.csv"
    old.write_text("x")
    past = time.time() - 40 * 86400
    os.utime(old, (past, past))
    return old


def test_deletes_old_files(tmp_path):
    old = _old_file(tmp_path)
    assert prune(str(tmp_path), 30) == ["old.csv"]
    assert not old.exists()


def test_dry_run_keeps_files(tmp_path):
    old = _old_file(tmp_path)
    assert prune(str(tmp_path), 30, dry_run=True) == ["old.csv"]
    assert old.exists()
