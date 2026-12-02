from datetime import datetime, timezone


def parse_date(value):
    """Parse an ISO 8601 timestamp from an uploaded file.

    A timestamp without an offset is read as UTC.
    """
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed
