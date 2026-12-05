import csv
import io

HEADER = ["title", "borrower"]


def rows(loans):
    return [{"title": loan.title, "borrower": loan.borrower} for loan in loans]


def to_csv(loans):
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=HEADER)
    writer.writeheader()
    writer.writerows(rows(loans))
    return out.getvalue()
