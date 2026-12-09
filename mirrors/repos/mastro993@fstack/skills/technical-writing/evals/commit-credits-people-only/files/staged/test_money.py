from ledger.money import round_cents


def test_round_cents_keeps_two_places():
    assert round_cents(10.5) == 10.5


def test_round_cents_rounds_half_up():
    assert round_cents(2.675) == 2.68
