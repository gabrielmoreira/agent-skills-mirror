# Vendor ledger template

One row per vendor. Every cell that holds a number also holds where it came from and when.

| Vendor | What we use it for | Plan (how read, date) | Cost this month | Limits that matter (quoted, page, date) | Usage (date) | Room left | Renews | Account holder | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Example email service | Sign-up and alert mail | Free (account page, 2 Jan) | $0 | "250 per day", "5,000 per month" (pricing page, 2 Jan) | 90 today (dashboard, 2 Jan) | 64% of daily | none | company | Sign-up, alerts and invites share one quota |
| Example database | Main app data | owner to read | unknown | "1 GB storage" (pricing page, 2 Jan) | 400 MB (API, 2 Jan) | 60% | none | person | Ask owner for the plan |

The example rows are invented. Replace them with your own.

## CSV for the script

`ledger-template.csv` holds the same columns plus `currency`, `tax_charged`, `monthly_price`, `annual_price`,
`months_used`, `paid_seats` and `active_users`. `monthly_price` and `annual_price` are per seat; the script
multiplies the annual saving by `paid_seats`. Run `python3 scripts/ledger_check.py ledger.csv` on it.

## Rules

- Record the currency and the tax charged on every paid row. Keep the receipt with the vendor's tax number for the
  accountant.

- "Unknown" and "owner to read" are valid values. A guess is not.
- A row older than a month is stale. Refresh stale rows before adding new ones.
- Record only the domain of an account email, never the full address.
- Keep the ledger and its change log in the same folder.
