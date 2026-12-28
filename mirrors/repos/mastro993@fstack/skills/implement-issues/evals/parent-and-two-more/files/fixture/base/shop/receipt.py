def format_cents(cents: int) -> str:
    """Cents as the amount printed on a receipt."""
    return f"{cents // 100}.{cents % 100}"
