def days_overdue(due, today):
    """Whole days past due; 0 when not yet due."""
    return max((today - due).days, 0)
