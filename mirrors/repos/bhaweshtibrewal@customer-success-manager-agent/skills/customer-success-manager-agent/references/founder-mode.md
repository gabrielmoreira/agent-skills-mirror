# 30 minutes a week, for a founder with under 50 accounts

You are the account manager, the support desk and the person who decides on price. This page is the default way to work.
The day counts are rules of thumb for a product people use every week. Change them with `--quiet` and `--winback`.

## The half hour (same day every week)

1. **5 minutes.** Export the accounts and run `scripts/week.py`. No export? Fill in the columns of `scripts/accounts.csv` by
   hand, one line per account. It is faster than it sounds under 50.
2. **15 minutes.** Send the notes it lists, five at most. Take the text below and change one line, so that it could only have
   been written to this customer.
3. **5 minutes.** Write `last_note` and `last_note_on` in the file. Without them, next week's run cannot protect anybody
   from a second chase.
4. **5 minutes.** Look at DO NOT WRITE. Is one of them worth a call? One call, then let it go.

| Default | Days | What it does |
|---|---|---|
| Quiet | 14 | no use for this long gets note 5 |
| Win-back | 60 | no use for this long gets note 8, once |
| Between two notes | 7 | nobody gets two personal notes in a week |
| After an automatic email | 3 | your own reminder gets a chance first |
| Same note again | 90 | before that it is a chase |
| Renewal | 60 | note 7, version A for people who use it and B for people who do not |
| Reply that needs you | 7 | their next need is inside a week: answer the same day |

## The eight notes

**1. First step.** Signed up, not set up.

> Hello <first name>, your account is there but nothing is connected yet. The quickest start is <one step>, about <minutes>:
> <link>. If you tell me what you wanted to do with it, I will tell you whether it is the right tool for that.

**2. First real task.** Set up, nothing done with it.

> Hello <first name>, everything is set up. Most people get stuck here because there is no first job for it. Take <one real
> task from their week> and do only that one with it. Shall we do it together on <day>? 15 minutes is enough.

Write "most people" only when your own accounts show it.

**3. Used once.**

> Hello <first name>, you did <the thing they did> on <date> and not again since. Did the result not help, or did you not
> need it again? One line is enough. If the result was wrong, I want to see why.

**4. Unused seats.** Give them something to pass on.

> Hello <first name>, <n> of your <m> seats are in use. If the others should join, forward this: "We use <product> for <their
> purpose>. Sign in here: <link>. Start with <one step>." If you do not need the seats, tell me and we will take them out.

**5. Gone quiet.**

> Hello <first name>, you used <product> every week until <month> and then stopped. What changed? If something in it got in
> your way, I will fix that or tell you honestly that I can't. If you no longer need it, that is fine too.

**6. Contact left.**

> Hello, <first name> looked after <product> at your side and has left. Who does it now? I will show that person in 15
> minutes what is set up. Until then nothing changes.

**7. Renewal.** Version A, they use it:

> Hello <first name>, your plan renews on <date> at <price>. This year you <one fact from their own use>. If the plan still
> fits, there is nothing to do. If it does not, tell me before <date>.

Version B, they hardly use it:

> Hello <first name>, your plan renews on <date> at <price>. I can see that you have hardly used it lately. Is it still
> worth it to you? If not, we can make it smaller or stop it. I would rather ask now than have you find the invoice.

Version B will lose you some renewals. Those are the ones that end in a refund request and a bad word later.

**8. Win-back.** Once, never as a series.

> Hello <first name>, you stopped using <product> in <month>. Since then <one real change that touches their reason>. If that
> was the reason, have a look: <link>. If not, I will not write again about this.

## What you answer yourself

| They ask | You say |
|---|---|
| "Can we pay less?" | Smaller plan or longer term, not the same for less. If you say yes, get something back |
| "Can you hold the price for a year?" | Yes, if you know your costs for that year. Put the end date in the sentence |
| "Can we pause?" | Say what happens to their data and until when. A pause without an end date is a stop |
| "Can we get our money back?" | What your terms say. If they say nothing, decide once, write it down and do the same for everyone |
| "When does feature X come?" | "It is not there today." A date only if the work has begun |

Refunds, renewals and notice periods are covered by law in many countries, more so for private buyers. Take this as general
information and let a professional check your terms.

Before a note goes out by WhatsApp or text, read `whatsapp-and-sms.md`.
