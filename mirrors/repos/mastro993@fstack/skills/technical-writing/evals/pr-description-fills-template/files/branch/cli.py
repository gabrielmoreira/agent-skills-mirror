import argparse
import os
import time


def prune(folder, days, dry_run=False):
    cutoff = time.time() - days * 86400
    removed = []
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name)
        if os.path.getmtime(path) < cutoff:
            if not dry_run:
                os.remove(path)
            removed.append(name)
    return removed


def main(argv=None):
    parser = argparse.ArgumentParser(prog="tally")
    sub = parser.add_subparsers(dest="command")
    p = sub.add_parser("prune")
    p.add_argument("--days", type=int, default=30)
    p.add_argument("--dry-run", action="store_true",
                   help="list the files prune would delete, and delete nothing")
    args = parser.parse_args(argv)
    if args.command == "prune":
        verb = "would delete" if args.dry_run else "deleted"
        for name in prune("exports", args.days, dry_run=args.dry_run):
            print(f"{verb} {name}")
