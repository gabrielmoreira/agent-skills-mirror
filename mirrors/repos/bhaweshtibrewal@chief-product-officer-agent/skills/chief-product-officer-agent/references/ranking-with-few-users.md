# Ranking with under 20 users

There is no data yet, so do not make any up. Four answers per idea are enough. The limits here are rules of thumb, not a study.
`scripts/next_build.py` applies them to a CSV with the same columns.

## The rule, in this order

| # | If | Then | Because |
|---|---|---|---|
| 0 | A quote for it was not found in the original | CHECK QUOTE | One wrong word is not a no. Copy it again, or delete the row |
| 1 | Someone who wants to pay cannot | BUILD today | Nothing else on the list earns more |
| 2 | A record is lost for good each day you wait | BUILD the recording only, no screen | You can add a screen later, never the past |
| 3 | Nobody outside asked and nothing is blocked | DROP | Write it down with the date. It returns when one outsider asks |
| 4 | You can do it by hand for three people and it takes over a day to build | BY HAND FIRST | You learn the real steps before you write code |
| 5 | One account asked and it is over 5 days of work or it stops nobody | ASK FIRST | One polite wish is not demand |
| 6 | A sale waits for it, or two accounts asked | BUILD, smallest first | |

A legal duty (a deletion request, a breach notice) comes before row 1. A bug that shows one customer another customer's data
does too.

## Ten ideas, filled in (invented invoicing tool)

| Idea | Who asked | Blocks today | Days | By hand? | Verdict | What the hand version or the question is |
|---|---|---|---|---|---|---|
| Card payment fails in Canada | 2 paying | payment | 1 | no | BUILD | |
| Save who changed an invoice | nobody | nothing | 1 | no | BUILD, recording only | One table, no page |
| Invoice in Spanish | 1 trial | sale | 2 | no | BUILD | |
| Reminder text can be edited | 3 paying | nothing | 1 | yes | BUILD | A day of work is less than doing it by hand |
| Import from a spreadsheet | 4 trial | use | 6 | yes | BY HAND FIRST | "Send me the file, it is in your account tonight" |
| Weekly summary by email | 3 free | nothing | 3 | yes | BY HAND FIRST | Write three of them on Friday. See who replies |
| Link to accounting software | 1 trial | sale | 12 | no | ASK FIRST | "It is 12 days of work. If it is there on 1 May, do you sign for a year?" |
| Dark mode | nobody | nothing | 2 | no | DROP | |
| Phone app | nobody | nothing | 30 | no | DROP | |
| Team roles | nobody | nothing | 6 | no | DROP | |

38 of the 64 days are in the last three rows. That is normal for a list you wrote alone.

## Did they really ask?

With mails, call notes or cancellations at hand, do not answer from memory: `evidence-from-inbox.md`.

| What you heard | Count it as |
|---|---|
| "I tried to do X and could not" | asked, blocks use |
| "We cannot start without X" from the person who pays | asked, blocks a sale |
| "It would be nice if" | nobody, until they say it a second time without being asked |
| "Would you use X?" and they said yes | nobody. You asked, not they |
| Your own idea, or a rival has it | nobody |

## Ready words

**ASK FIRST:** "You asked for <X>. It is about <n> days of work for me. If it works by <date>, will you <pay / sign / move your team>? If
not, what do you do today instead?"

**BY HAND:** "That is not in the product yet. Send me <the file> and I will do it for you by <time>. Tell me what looks wrong."

**DROP:** "Not now. Nobody has needed it yet to get their work done. I wrote it down. If it stops you, tell me what you were doing."

## When to stop using this page

At about 20 active accounts, or when two rows tie each week, use `roadmap-ranking.md`. By then you have records to rank with.
