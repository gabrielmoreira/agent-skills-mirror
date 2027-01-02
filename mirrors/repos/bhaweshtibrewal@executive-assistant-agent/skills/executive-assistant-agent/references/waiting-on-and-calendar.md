# The open items list, the chase and the calendar

## The list

One CSV, one row per thing. It holds three kinds: what only you can **decide**, what you **promised** and what you are
**waiting** for. Copy this header:

```csv
id,kind,who,what,since,due,chased,status
1,promised,Company B,Send the revised quote,2026-03-02,2026-03-06,,open
2,waiting,Company C,"Signed order form, both pages",2026-03-03,,,open
3,decide,Me,Speak at the March meetup?,2026-02-16,,,open
```

- An id never changes and is never used again. The words may change, the id carries the history.
- A finished item keeps its row: `done` or `dropped`. Deleting a row is how things get lost.
- `chased` is the date of the one chase. Three working days before a chase is a rule of thumb: a supplier in another
  time zone may need more (`--chase-after 5`), a payment that is due today needs less.

Fill it once from the last two weeks of sent mail. Search for the words you use when you promise ("I will", "I'll
send", "by Friday", "let me get back to you") and for questions that got no answer.

## The daily run

`python3 -I scripts/waiting.py open-items.csv --save`

| Line | Do this |
|---|---|
| GONE, LOST, CAME BACK | something in the list was lost in a rewrite. Repair it first |
| LATE | write to them now, before they ask |
| YOUR CALL | the date moved twice or the chase got no answer. Waiting longer is not an option you pick again |
| CHASE | one message for each person, with everything they owe you |
| NO DATE | a promise with no day is one they remember and you do not |

## One chase that needs no reply

The chase says what happens on a set day if they say nothing. It moves the work even in silence. Never use it for a
payment, a contract or anything they have to agree to.

```text
DRAFT, not sent
Hi <name>, two things are open from my side: <item> and <item>.
If I hear nothing by <day>, I will <the safe default> and we can still change it until <day>.
```

When you do need their yes:

```text
DRAFT, not sent
Hi <name>, I need <one thing> by <day> to <what depends on it, on their side>.
A one-word answer is enough: <option A> or <option B>?
```

When you are the late one:

```text
DRAFT, not sent
Hi <name>, <item> was due <day> and is not finished. You will have it on <new day>.
If that is too late, tell me and I will send what is ready now: <the part that exists>.
```

A new day you are not sure of costs more than the delay. Give the day you can keep.

## Weekly calendar review

List next week's calls with both time zones. Mark each: brief needed, agenda needed, ready or can be declined. Flag
clashes and runs with no break. Give one screen with the drafts. Accept and decline nothing.
