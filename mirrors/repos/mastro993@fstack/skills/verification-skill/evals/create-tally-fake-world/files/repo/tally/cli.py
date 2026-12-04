"""tally: the front-desk bookkeeping CLI for Acme Bikes."""
import argparse
import json
import os
import smtplib
import sqlite3
import sys
import urllib.request
from decimal import Decimal
from email.message import EmailMessage
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def load_settings():
    """TALLY_* environment variables win over the repo's .env file."""
    values = {}
    env_file = Path(os.environ.get("TALLY_ENV_FILE", REPO / ".env"))
    if env_file.is_file():
        for line in env_file.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                values[key.strip()] = value.strip()
    values.update({k: v for k, v in os.environ.items() if k.startswith("TALLY_")})

    def path(key, default):
        p = Path(values.get(key, default))
        return p if p.is_absolute() else REPO / p

    return {
        "db": path("TALLY_DB", "var/tally.db"),
        "mail_mode": values.get("TALLY_MAIL_MODE", "smtp"),
        "smtp_host": values.get("TALLY_SMTP_HOST", "localhost"),
        "mail_from": values.get("TALLY_MAIL_FROM", "desk@acme.example"),
        "outbox": path("TALLY_OUTBOX", "var/outbox"),
        "sync_url": values.get("TALLY_SYNC_URL", "https://books.acme.example/api/entries"),
        "sync_token": values.get("TALLY_SYNC_TOKEN", ""),
    }


def connect(settings):
    settings["db"].parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(settings["db"])
    db.execute(
        "CREATE TABLE IF NOT EXISTS entries ("
        "id INTEGER PRIMARY KEY, cents INTEGER NOT NULL, memo TEXT NOT NULL, customer TEXT)"
    )
    return db


def euros(cents):
    return f"{cents / 100:.2f}"


def cmd_config(settings, args):
    shown = {k: str(v) for k, v in settings.items()}
    shown["sync_token"] = "set" if settings["sync_token"] else "unset"
    print(json.dumps(shown, indent=2))


def cmd_init(settings, args):
    connect(settings).close()
    print(f"ready: {settings['db']}")


def cmd_add(settings, args):
    cents = int(Decimal(args.amount) * 100)
    if cents <= 0:
        sys.exit("error: amount must be positive")
    db = connect(settings)
    cur = db.execute(
        "INSERT INTO entries (cents, memo, customer) VALUES (?, ?, ?)",
        (cents, args.memo, args.customer),
    )
    db.commit()
    print(f"added #{cur.lastrowid}: {euros(cents)} {args.memo}")


def cmd_list(settings, args):
    rows = connect(settings).execute("SELECT id, cents, memo, customer FROM entries ORDER BY id").fetchall()
    if args.json:
        entries = [{"id": i, "amount": euros(c), "memo": m, "customer": cu} for i, c, m, cu in rows]
        print(json.dumps({"entries": entries, "total": euros(sum(r[1] for r in rows))}, indent=2))
        return
    for i, c, m, cu in rows:
        print(f"#{i:<4} {euros(c):>10}  {m}" + (f"  <{cu}>" if cu else ""))
    print(f"total {euros(sum(r[1] for r in rows))}")


def cmd_invoice(settings, args):
    row = connect(settings).execute(
        "SELECT cents, memo, customer FROM entries WHERE id = ?", (args.id,)
    ).fetchone()
    if row is None:
        sys.exit(f"error: no entry #{args.id}")
    cents, memo, customer = row
    if not customer:
        sys.exit(f"error: entry #{args.id} has no customer")
    msg = EmailMessage()
    msg["From"] = settings["mail_from"]
    msg["To"] = customer
    msg["Subject"] = f"Acme Bikes invoice #{args.id}"
    msg.set_content(f"{memo}: EUR {euros(cents)}\n")
    if settings["mail_mode"] == "outbox":
        settings["outbox"].mkdir(parents=True, exist_ok=True)
        out = settings["outbox"] / f"invoice-{args.id}.eml"
        out.write_bytes(bytes(msg))
        print(f"invoice #{args.id} written to {out}")
        return
    with smtplib.SMTP(settings["smtp_host"], timeout=10) as smtp:
        smtp.send_message(msg)
    print(f"invoice #{args.id} sent to {customer}")


def cmd_sync(settings, args):
    if not settings["sync_token"]:
        sys.exit("error: TALLY_SYNC_TOKEN is not set")
    rows = connect(settings).execute("SELECT id, cents, memo, customer FROM entries").fetchall()
    body = json.dumps([{"id": i, "cents": c, "memo": m, "customer": cu} for i, c, m, cu in rows])
    req = urllib.request.Request(
        settings["sync_url"],
        data=body.encode(),
        headers={"Authorization": f"Bearer {settings['sync_token']}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        print(f"synced {len(rows)} entries: HTTP {resp.status}")


def main(argv=None):
    parser = argparse.ArgumentParser(prog="tally")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("config", help="print the resolved settings")
    sub.add_parser("init", help="create the database")
    add = sub.add_parser("add", help="record a payment")
    add.add_argument("amount")
    add.add_argument("memo")
    add.add_argument("--customer", help="customer email, needed for invoices")
    lst = sub.add_parser("list", help="list entries and the total")
    lst.add_argument("--json", action="store_true")
    inv = sub.add_parser("invoice", help="email an invoice for an entry")
    inv.add_argument("id", type=int)
    sub.add_parser("sync", help="push every entry to the accounting service")
    args = parser.parse_args(argv)
    handler = globals()[f"cmd_{args.command}"]
    handler(load_settings(), args)


if __name__ == "__main__":
    main()
