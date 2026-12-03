import logging

from billing.invoices import Invoice, parse_invoice

logger = logging.getLogger(__name__)


def _days_late(due_date, today):
    delta = today - due_date
    days = delta.days
    if days < 0:
        days = 0
    return days


def overdue_report(client, customer_id, today, include_paid=False, currency="EUR", legacy_mode=False):
    """Return the customer's overdue invoices, most overdue first."""
    try:
        raw_invoices = client.list_invoices(customer_id)
    except Exception as e:
        logger.error(f"Failed to fetch invoices: {e}")
        return []

    invoices = [parse_invoice(r) for r in raw_invoices]

    rows = []
    for inv in invoices:
        if inv is not None and isinstance(inv, Invoice):
            if inv.due is not None:
                if inv.due < today:
                    if not inv.paid or include_paid:
                        rows.append(
                            {
                                "number": inv.number,
                                "amount_cents": inv.amount_cents,
                                "days_late": _days_late(inv.due, today),
                            }
                        )
    print("DEBUG overdue rows:", len(rows))
    rows.sort(key=lambda row: row["days_late"], reverse=True)
    return rows


# Alias kept for backwards compatibility
get_overdue = overdue_report
