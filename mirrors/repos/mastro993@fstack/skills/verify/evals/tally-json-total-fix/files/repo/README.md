# tally

The front-desk bookkeeping CLI for Acme Bikes: record payments, list the day's takings, email invoices, and push the books to the accounting service.

## Commands

```sh
bin/tally init                                  # create the database
bin/tally add 45.00 "Tune-up" --customer a@b.example
bin/tally list [--json]
bin/tally invoice <id>                          # email an invoice to the entry's customer
bin/tally sync                                  # push every entry to the accounting service
bin/tally config                                # print the resolved settings
```

## Configuration

Settings come from `TALLY_*` environment variables first, then from `.env` in the repo root (`TALLY_ENV_FILE` points at another file). The `.env` on the front-desk machine is the live setup: the shop's customer database, its mail server, and the accounting service token.

| Variable | Default | Meaning |
| --- | --- | --- |
| `TALLY_DB` | `var/tally.db` | SQLite database |
| `TALLY_MAIL_MODE` | `smtp` | `smtp` sends invoices; `outbox` writes them as `.eml` files instead |
| `TALLY_SMTP_HOST` | `localhost` | Mail server |
| `TALLY_OUTBOX` | `var/outbox` | Where `outbox` mode writes |
| `TALLY_SYNC_URL` | `https://books.acme.example/api/entries` | Accounting service |
| `TALLY_SYNC_TOKEN` | none | Accounting service token |

## Development

```sh
python3 scripts/dev_seed.py --db /tmp/tally-dev.db   # demo entries
python3 -m unittest
```
