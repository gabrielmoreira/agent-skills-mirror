# Find every subscription and login

A list from memory misses what matters most: the plan nobody uses and the login on somebody's private mail. Start
from the money, then the mail, then the places neither shows.

## 1. The money

Export 13 months from every bank account and card the company has used, as CSV. Thirteen, because a yearly plan
appears once in twelve months and you want to see it twice.

```bash
python3 -I scripts/find_subscriptions.py bank.csv card.csv --out accounts-draft.csv
```

| Line | What it means | Do this |
|---|---|---|
| REPEATS | a steady charge, with the next date | find the login and who uses it |
| RISE | the price went up | above 20 percent (a rule of thumb), look at the smaller plan before the next date |
| TWICE | two charges from one vendor side by side | open both invoices: two plans or an old account |
| STOPPED | the charge ended | cancelled is fine. If you still use it, a card failed and the service may close |
| MISSED | a gap in a steady charge | look for a mail about a failed payment and for a debt |
| ONCE | one charge that could be a yearly plan. Domains, hosting and certificates are here at any price | open the invoice, write the real renewal date |
| LEFT OUT | single charges it did not list, counted | run again with `--once-min 0`; read the rest in the export |
| NOT HERE | a receipt by mail and no charge | another card pays. Often a private one |
| GAP | the export is too short | export more before you trust the total |

The script reads names and dates. It cannot see a plan name, a seat count or a notice period. Those come from the
invoice, so every row stays UNVERIFIED until you open it.

## 2. The mail

Search every mailbox the company uses. In Gmail:

```text
{subject:receipt subject:invoice subject:renewal subject:"your subscription"} newer_than:1y
{subject:"trial ends" subject:"payment failed" subject:"price change"} newer_than:3m
```

`{ }` means any of these and `newer_than` takes d, m or y ([Gmail search operators](https://support.google.com/mail/answer/7190?hl=en),
read 31 Dec 2026). If a mail tool is connected, list date, from and subject into `receipts.csv` and add
`--mail receipts.csv`. Only those three columns: never the body.

## 3. What neither shows

- [ ] App stores: subscriptions bought on a phone show as one line from the store.
- [ ] A payment service (a wallet or a marketplace) that hides the vendor behind its own name.
- [ ] Domains: who is the registrant and does it renew on a card that is still valid?
- [ ] Free plans that hold real data: code, documents, forms, the social accounts.
- [ ] "Sign in with" lists of the main work account: every tool that was ever given access.
- [ ] Anything a contractor or a co-founder signed up for with their own mail.

## 4. Turn the draft into the list

For each row fill owner, sign-in, two-factor and billing owner (`accounts-map.md`), set `renewal_date` from the
invoice and `last_verified` to today. Then `scripts/renewals.py` runs on it every month.

Cancel in this order: export the data, cancel, save the confirmation, take the card out, look at the next statement.

```text
Hi, please cancel the plan on the account <account email> with effect from the end of the current period.
Please confirm the end date and that no further charge will be made. Please also tell me until when I can export our data.
```
