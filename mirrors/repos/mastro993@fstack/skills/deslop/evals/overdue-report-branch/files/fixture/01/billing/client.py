import json
import urllib.request


class BillingError(Exception):
    pass


class BillingClient:
    def __init__(self, base_url, token, timeout=10):
        self.base_url = base_url
        self.token = token
        self.timeout = timeout

    def list_invoices(self, customer_id):
        req = urllib.request.Request(
            f"{self.base_url}/customers/{customer_id}/invoices",
            headers={"Authorization": f"Bearer {self.token}"},
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                return json.load(resp)["invoices"]
        except (OSError, ValueError, KeyError) as exc:
            raise BillingError(f"listing invoices for {customer_id} failed") from exc
