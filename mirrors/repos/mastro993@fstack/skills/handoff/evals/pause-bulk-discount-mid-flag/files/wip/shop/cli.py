import argparse

from shop.pricing import line_total


def main(argv=None):
    parser = argparse.ArgumentParser(description="Price one order line.")
    parser.add_argument("unit_cents", type=int)
    parser.add_argument("quantity", type=int)
    parser.add_argument(
        "--no-bulk",
        action="store_true",
        help="charge full price on wholesale orders, which have their own contract rates",
    )
    args = parser.parse_args(argv)
    print(line_total(args.unit_cents, args.quantity))


if __name__ == "__main__":
    main()
