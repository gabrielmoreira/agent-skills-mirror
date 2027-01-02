# Bug severity and risk-based testing

## Severity scale (used in every findings list)

| Severity | Meaning | Examples | Release effect |
|---|---|---|---|
| Blocker | Loses or exposes data, takes money wrongly, locks users out or breaks the core action for everyone | Invite link lets anyone join any team. Checkout charges twice. Sign-in fails on all browsers. | NO-GO until fixed |
| Major | A main flow breaks for some users or a workaround is painful | Invite email never arrives for one email provider. Members list misses the newest member until reload. | NO-GO unless the owner accepts it in writing with a fix date |
| Minor | Cosmetic or rare, with an easy workaround | Wrong plural on "1 members". Button misaligned on narrow screens. | Ships. Tracked with an owner. |

When in doubt between two levels, pick the higher one and say why.

## Risk-based test strategy

Not every feature needs a production proof run. Decide by risk:

| Risk area | What it needs before VERIFIED |
|---|---|
| Money (checkout, plans, refunds, usage charges) | Automated tests plus a production proof run with a test account and a refund path |
| Sign-in, permissions and invites | Automated tests including an outsider test, plus a production proof run |
| Data loss or deletion (delete, import, migration) | Automated tests, a dry run on a copy and a production proof run with kept data named |
| Public pages (pricing, legal, sign-up) | Automated content checks plus a check of the deployed page content |
| Internal tools and low-traffic settings | Automated tests on changed code. A proof run only if a bug reaches users. |

A feature that touches two rows takes the stricter one.
