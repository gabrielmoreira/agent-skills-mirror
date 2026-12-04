def line_total(unit_price, quantity):
    """Price of one invoice line, rounded to cents."""
    return round(unit_price * quantity, 2)


def format_amount(value, currency):
    """Format an amount for an invoice line, like '1,234.50 EUR'."""
    whole, _, cents = f"{value}".partition(".")
    whole = f"{int(whole):,}"
    if cents:
        return f"{whole}.{cents} {currency}"
    return f"{whole}.00 {currency}"
