import logging

log = logging.getLogger(__name__)


def sync_all(client, customer_ids, store):
    for customer_id in customer_ids:
        try:
            store[customer_id] = client.list_invoices(customer_id)
        except Exception:
            log.exception("sync failed for %s", customer_id)
            pass
