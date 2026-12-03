from billing.client import BillingError


class FakeClient:
    """In-memory stand-in for BillingClient."""

    def __init__(self, invoices_by_customer=None, fail=False):
        self.invoices_by_customer = invoices_by_customer or {}
        self.fail = fail

    def list_invoices(self, customer_id):
        if self.fail:
            raise BillingError(f"listing invoices for {customer_id} failed")
        return self.invoices_by_customer.get(customer_id, [])
