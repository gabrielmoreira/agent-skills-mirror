from datetime import timezone

from tally.dates import parse_date


def test_parses_offset():
    assert parse_date("2026-03-02T23:30:00+11:00").utcoffset().total_seconds() == 39600


def test_reads_naive_timestamp_as_utc():
    assert parse_date("2026-03-02T23:30:00").tzinfo == timezone.utc
