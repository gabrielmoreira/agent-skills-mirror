from datetime import datetime


def parse_date(value):
    """Parse an ISO 8601 timestamp from an uploaded file."""
    return datetime.fromisoformat(value).astimezone()
