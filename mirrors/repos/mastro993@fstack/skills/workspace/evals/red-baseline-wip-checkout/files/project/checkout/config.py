from pathlib import Path


def load(path=Path(__file__).resolve().parent.parent / ".env"):
    """Reads KEY=VALUE lines from the project's .env file."""
    values = {}
    for line in path.read_text().splitlines():
        if "=" in line and not line.startswith("#"):
            key, _, value = line.partition("=")
            values[key.strip()] = value.strip()
    return values
