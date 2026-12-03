import os
import sys
from datetime import date

from billing.client import BillingClient
from billing.report import overdue_report


def main(argv):
    customer_id = argv[1]
    include_paid = "--include-paid" in argv[2:]
    client = BillingClient(os.environ["BILLING_URL"], os.environ["BILLING_TOKEN"])
    for row in overdue_report(client, customer_id, date.today(), include_paid=include_paid):
        print(f"{row['number']}\t{row['amount_cents']}\t{row['days_late']}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
