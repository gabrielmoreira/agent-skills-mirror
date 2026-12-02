from tally.dates import parse_date


def test_parses_offset():
    assert parse_date("2026-03-02T23:30:00+11:00").utcoffset().total_seconds() == 39600
