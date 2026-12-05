def daily_totals(sales):
    """Sums sale amounts (in cents) per day: [(day, cents)] -> {day: cents}."""
    totals = {}
    for day, cents in sales:
        totals[day] = totals.get(day, 0) + cents
    return totals
