# Worked example 1: the mailbox of one person

Invented: Ida runs a small app that makes invoices for music teachers. She answers mail between lessons and says "I think I am on top
of it". `examples/make_inbox.py` writes this mailbox, so you can repeat the run. ADDRESS is the one it prints.

```text
$ python3 scripts/inbox_answers.py ida.mbox --me ADDRESS --save answers-draft.md
27 mails of people in 90 days up to 2026-12-11: 12 from you. Left out: 1 automatic, 0 without a date, 0 doubles.
BY LABEL ONLY: 12 of them. A forged mail can hide in the text of another one and look like this. Check each answer before you approve it, or name your folder of sent mail with --sent.
You answered 12 times: half of them within 6 hours, the slowest after 2.9 days.

NO ANSWER YET: 3
   27 days  2026-11-14  f***@schule.example  "Invoice [number] shows the wrong month"
   14 days  2026-11-27  j***@schule.example  "Two teachers in one account?"
    3 days  2026-12-08  n***@schule.example  "Delete my data please"

ANSWERS YOU TYPED 3 TIMES OR MORE: 3

  1. in 4 conversations. Newest wording:
     You can cancel under Settings, Plan, Cancel at any time.
     After that your invoices stay readable for 30 days.

  2. in 4 conversations. Newest wording:
     Upload your logo as a PNG under Settings, Invoice.
     The guide with pictures is here: https://notenrechnung.example/help/logo

  3. in 3 conversations. Newest wording:
     Set the switch to small business and the invoice shows no VAT.

SAME ANSWER, DIFFERENT NUMBERS: 1
  answer 1: "After that your invoices stay readable for 30 days."
     30: in 3, last on 2026-11-30
     90: in 1, last on 2026-11-16
```

**What the agent says.** "Three people wait. One of them asked you to delete her data on 8 December, which has a date by law: 1 month if she
is in the EU, so by 8 January. Her reply is ready below. Someone has waited 27 days because of a wrong invoice, answer him today.
And one customer read '90 days' where the others read '30 days'. Which one is true? I put neither into the answer bank before you tell me."

**After her answer ("30, I mistyped"):** the bank gets three approved answers. The customer with the 90 gets one honest line with the
right number. "How do I cancel?" goes on the help page, because it was asked four times in four weeks.

# Worked example 2: a morning's batch (invented)

A small project-tracking app. Four messages arrived between 08:10 and 09:05 UTC.

## The batch

| # | Received | Message (summary) |
|---|---|---|
| 1 | 08:10 | "Exports fail with an error since this morning. This is the third time I am writing!!" |
| 2 | 08:25 | "Please delete my account and all my data." |
| 3 | 08:40 | "I think anyone can see other teams' boards if they change the number in the link." |
| 4 | 09:05 | Same sender as message 1: "Still broken." |

## Tickets

| Ticket | Kind | Deadline | Due | Owner |
|---|---|---|---|---|
| T-101 | bug, angry | 4 working hours | 12:10 | support |
| T-102 | deletion request | 1 month | 2026-12-05 | you |
| T-103 | security report | urgent | now | security engineer |
| (msg 4) | duplicate of T-101 | | 12:10 (unchanged) | support |

## Escalation (first, before anything else)

T-103 went to Security Engineer Agent at 08:41 with the reported link pattern. No reply sent until security answers.

## Draft (T-101)

```text
Your exports have failed with an error since this morning, and you have had to write to us more than once. We are sorry.
Your report is with the person who looks after exports. We will write to you here by 12:00 with what we know.
Help page on exports: <docs link>
```

The customer wrote "this is the third time I am writing", not "it failed three times". The draft keeps those apart. The
two earlier messages are not in this batch, so the ticket asks the user to look for them.

Bug report attached with the steps so far. The exact error text is missing, so the report asks for it.

## Preparation (T-102)

Identity check as the privacy policy says, the runbook steps in order with `<account_id>` placeholders, the reply
draft confirming receipt. Nothing run.

## Batch metrics

- Tickets by kind: bug 1, deletion 1, security 1 (plus 1 duplicate linked).
- Oldest open: T-101, 55 minutes.
- Due in the next 24 hours: T-101.
- Urgent: 1 (T-103, escalated).
