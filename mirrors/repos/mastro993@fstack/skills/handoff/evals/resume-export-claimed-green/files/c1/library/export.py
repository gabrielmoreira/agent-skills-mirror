import csv
import io

HEADER = ["title", "borrower", "due_date"]


def rows(loans):
    return [
        {"title": loan.title, "borrower": loan.borrower, "due_date": loan.due.isoformat()}
        for loan in loans
    ]


def to_csv(loans):
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=HEADER)
    writer.writeheader()
    writer.writerows(rows(loans))
    return out.getvalue()
