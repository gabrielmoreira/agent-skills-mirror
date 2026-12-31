# Accounts map template

One row per service the company pays for or signs in to. Keep it as a CSV so `scripts/renewals.py` can read it.
Never put a secret in it: the key column holds the environment variable name only.

## Columns

| Column | Meaning | Example |
|---|---|---|
| service | the tool or vendor | Example Mail |
| owner | the role that owns it (no personal names in shared files) | operations lead |
| plan | plan name | Team |
| sign_in | SSO, email and password, other | SSO |
| two_factor | yes or no | yes |
| key_name | environment variable name of any key, or none | EXAMPLE_MAIL_API_KEY |
| billing_owner | who approves the bill | finance manager |
| renewal_date | yyyy-mm-dd, or blank if unknown | 2026-04-01 |
| last_verified | yyyy-mm-dd the row was checked against a record | 2026-03-01 |

## Sample `accounts.csv`

```csv
service,owner,plan,sign_in,two_factor,key_name,billing_owner,renewal_date,last_verified
Example Mail,operations lead,Team,SSO,yes,EXAMPLE_MAIL_API_KEY,finance manager,2026-04-01,2026-03-01
Example Docs,operations lead,Business,SSO,yes,none,finance manager,2026-03-20,2026-02-11
example.com domain,operations lead,Registration,email,yes,none,finance manager,2026-09-15,2026-01-05
```

## Rules

- A row whose `last_verified` is older than 90 days is UNVERIFIED until checked again.
- `two_factor` = no is a finding every week until fixed or explained.
- A blank `renewal_date` means "unknown, because ..." in the monthly review.
