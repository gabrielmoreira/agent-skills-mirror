# Worked example: a first security form, then a pilot

Invented company, buyer and numbers.

## 0. A founder alone gets a form with six questions

The app runs on Supabase. There is no certificate and no security team. Before the question about sub-processors, the founder
compares code and privacy page (`scripts/sample-app/`):

```text
$ python3 scripts/vendor_gap.py --sample
IN YOUR CODE, NOT ON YOUR PAGE
  Google Analytics     usually gets: what visitors do. Seen in index.html
  OpenAI               usually gets: what users type. Seen in package.json
  PostHog              usually gets: what users do. Seen in package.json
  Resend               usually gets: mail addresses and mails. Seen in package.json
  Sentry               usually gets: errors, often with user data. Seen in .env.example

ON BOTH
  Stripe, Supabase
```

The page names three companies. The code uses seven. "Our sub-processors are on our privacy page" would have been a false
answer in writing. Sentry turns out to be switched off, so four names go onto the page before the form goes back.

| Bank row | Answer sent | Source |
|---|---|---|
| 1 SOC 2 | We do not hold SOC 2. Our host publishes its own; that one covers the host, not us. Our answers to your form are below. | none held; the host's security page |
| 11 Sub-processors | Supabase, Stripe, Mailchimp, OpenAI, PostHog, Resend and Google Analytics. List updated on 4 May. | code and privacy page, 4 May |
| 20 Customers kept apart | By row security in the database. A test signs in as customer A and asks for a row of customer B. It gets nothing. | test run, 4 May |
| 30 Backups | Daily, kept 7 days. | host plan, 4 May |
| 31 Restore tried | Yes, on 4 May, into an empty project. It took 25 minutes. | founder's note |
| 34 Breach notice | To confirm: you ask for 24 hours. We will answer by 8 May. | open point |

The restore was done because the form asked. It is now a true yes in every later form.

The rest of this page is a bigger buyer.

## 1. Discovery notes

Buyer: a logistics firm, 300 staff. Tools: a ticket tracker and a chat tool. Data that moves: ticket titles and
statuses. Stays private: customer addresses. Security review: yes, a 60-question questionnaire.

## 2. Pilot success plan (agreed with the buyer before the start)

| Field | Entry |
|---|---|
| Goal | "We want ticket updates to show in our chat channel within a minute." (said on 3 May) |
| Criteria | 1. 95 percent of updates show within 60 seconds. 2. No customer address leaves the tracker. |
| Measures | 1. Timestamps from the integration log. 2. A field check on 50 sample messages. |
| Dates | 6 May to 24 May |
| Stop rule | A blocker with no workaround in 5 working days |

## 3. Questionnaire intake

| Result | Count |
|---|---|
| Mapped to an answer bank row, source re-read today | 48 |
| No row: still to find out in the code | 9 |
| No row: a legal promise, for a professional | 3 |

Returned to the account executive as a draft with a gap list of 12. Alone, that list is for you: the buyer gets the draft with the open points
on top.

## 4. Objection

"We need audit logs exported daily." Read the docs and code on 4 May: logs are kept 90 days and exported by API on
demand. Scheduled export: not shipped. Workaround: a daily call to the export API from their side.

## 5. Review on 24 May

Criterion 1: met (97 percent within 60 seconds, from the log). Criterion 2: met (0 of 50 messages held an address).
