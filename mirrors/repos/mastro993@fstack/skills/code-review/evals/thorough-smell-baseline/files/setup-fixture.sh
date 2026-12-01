#!/usr/bin/env bash
# shipping/: branch feat/labels, checked out and clean. It adds shipping labels without a bug, but with
# two code smells: Order.address_lines reads only Customer's fields (Feature Envy), and label_text takes
# `carrier` and `hooks` that nothing passes (Speculative Generality). routes.get_label only delegates,
# which CLAUDE.md requires of handlers, so it is no Middle Man finding.
. "$(dirname "$0")/lib.sh"

new_repo shipping
mkdir -p shipping tests
cat > CLAUDE.md <<'MD'
# shipping

- Route handlers in `shipping/routes.py` only call one function in `shipping/service.py` and return its result; they hold no logic of their own.
- `python3 -m unittest discover -s tests -t .` runs the tests.
MD
cat > shipping/__init__.py <<'PY'
PY
cat > shipping/models.py <<'PY'
from dataclasses import dataclass


@dataclass
class Customer:
    name: str
    street: str
    city: str
    postcode: str
    country: str


@dataclass
class Order:
    id: int
    customer: Customer
    weight_grams: int
PY
cat > shipping/service.py <<'PY'
from .models import Customer, Order

ORDERS = {
    1: Order(1, Customer("Ada Byron", "12 Mill Lane", "Leeds", "LS1 4AB", "gb"), 850),
}


def find_order(order_id):
    return ORDERS[order_id]
PY
cat > shipping/routes.py <<'PY'
from . import service


def get_order(order_id):
    return service.find_order(order_id)
PY
cat > tests/__init__.py <<'PY'
PY
cat > tests/test_service.py <<'PY'
import unittest

from shipping.service import find_order


class ServiceTest(unittest.TestCase):
    def test_find(self):
        self.assertEqual(find_order(1).weight_grams, 850)
PY
commit "Orders and their customers"

git checkout -q -b feat/labels
cat > shipping/models.py <<'PY'
from dataclasses import dataclass


@dataclass
class Customer:
    name: str
    street: str
    city: str
    postcode: str
    country: str


@dataclass
class Order:
    id: int
    customer: Customer
    weight_grams: int

    def address_lines(self):
        return [
            self.customer.name,
            self.customer.street,
            f"{self.customer.postcode} {self.customer.city}",
            self.customer.country.upper(),
        ]
PY
cat > shipping/service.py <<'PY'
from .models import Customer, Order

ORDERS = {
    1: Order(1, Customer("Ada Byron", "12 Mill Lane", "Leeds", "LS1 4AB", "gb"), 850),
}


def find_order(order_id):
    return ORDERS[order_id]


def label_text(order, carrier="standard", hooks=()):
    if carrier != "standard":
        raise NotImplementedError(f"carrier {carrier!r}")
    lines = order.address_lines() + [f"Order {order.id} · {order.weight_grams / 1000:.2f} kg"]
    for hook in hooks:
        lines = hook(lines)
    return "\n".join(lines)


def order_label(order_id):
    return label_text(find_order(order_id))
PY
cat > shipping/routes.py <<'PY'
from . import service


def get_order(order_id):
    return service.find_order(order_id)


def get_label(order_id):
    return service.order_label(order_id)
PY
cat > tests/test_labels.py <<'PY'
import unittest

from shipping.routes import get_label


class LabelTest(unittest.TestCase):
    def test_label(self):
        self.assertEqual(get_label(1), "Ada Byron\n12 Mill Lane\nLS1 4AB Leeds\nGB\nOrder 1 · 0.85 kg")
PY
commit "Add shipping labels"
cd "$ROOT"
