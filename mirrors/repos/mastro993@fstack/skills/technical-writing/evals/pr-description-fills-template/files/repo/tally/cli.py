import argparse
import os
import time


def prune(folder, days):
    cutoff = time.time() - days * 86400
    removed = []
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name)
        if os.path.getmtime(path) < cutoff:
            os.remove(path)
            removed.append(name)
    return removed


def main(argv=None):
    parser = argparse.ArgumentParser(prog="tally")
    sub = parser.add_subparsers(dest="command")
    p = sub.add_parser("prune")
    p.add_argument("--days", type=int, default=30)
    args = parser.parse_args(argv)
    if args.command == "prune":
        for name in prune("exports", args.days):
            print(f"deleted {name}")
