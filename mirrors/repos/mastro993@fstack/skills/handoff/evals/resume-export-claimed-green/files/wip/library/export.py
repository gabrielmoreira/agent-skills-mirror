import csv
import io
from datetime import date

HEADER = ["title", "borrower", "due_date"]


def rows(loans, today=None):
    today = today or date.today()
    return [
        {
            "title": loan.title,
            "borrower": loan.borrower,
            "due_date": loan.due,
            "overdue": "yes" if loan.due < today else "no",
        }
        for loan in loans
    ]


def to_csv(loans, today=None):
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=HEADER, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(rows(loans, today))
    return out.getvalue()
