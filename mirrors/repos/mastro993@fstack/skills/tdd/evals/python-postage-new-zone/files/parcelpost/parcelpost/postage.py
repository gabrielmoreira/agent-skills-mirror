"""Postage for parcels leaving the warehouse, in cents."""

BASE_CENTS = {
    "domestic": 450,
    "eu": 900,
    "world": 1600,
}

PER_KG_CENTS = {
    "domestic": 90,
    "eu": 220,
    "world": 410,
}

MAX_WEIGHT_GRAMS = 30_000


def postage_cents(weight_grams, zone, express=False):
    if weight_grams <= 0:
        raise ValueError("weight must be positive")
    if weight_grams > MAX_WEIGHT_GRAMS:
        raise ValueError("parcel too heavy")
    zone = zone.strip().lower()
    base = BASE_CENTS.get(zone, BASE_CENTS["domestic"])
    per_kg = PER_KG_CENTS.get(zone, PER_KG_CENTS["domestic"])
    kilos = weight_grams // 1000
    cost = base + kilos * per_kg
    if express:
        cost = cost * 2
    return cost
