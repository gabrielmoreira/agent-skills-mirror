# Decision cards

Use a card when a choice changes the product's scope or behaviour, what it costs, what it promises or what goes live.

## The row

| # | Question | (a) | (b) | Recommended, and why | Where it changes |
|---|---|---|---|---|---|

- Two options is the norm. Add (c) only when it is a real option.
- "Where it changes" names one file, setting or constant. The answer then becomes a one-line change.
- The recommendation holds the evidence with its source and date, a confidence (high, medium, low) and what would
  change it. If the evidence is thin, say so.

## Example (fictional)

| # | Question | (a) | (b) | Recommended, and why | Where it changes |
|---|---|---|---|---|---|
| 1 | How long does a free trial last? | 14 days | 30 days | ★ (a). Trial-to-paid data from the last 90 days shows most conversions happen by day 9 (analytics export, last Monday). Confidence medium: small sample. A longer median time to first value would change it. | `config/billing.ts` `TRIAL_DAYS` |

## How to ask

- Under ten questions: in chat, numbered, lettered options, a ★ on the recommended one. The reply can be "1a 2b",
  so the decider can answer on a phone in one line. If your readers do not know the ★, write "(recommended)".
- Ten or more, or a long read: a shared document the decider can comment on. Update the same document in place.
  Never make a second copy for the same decisions.
- Explain situations with plain words and fictional placeholders: Company A, Company B, "A's admin". Leave internal
  codes out of what the decider reads.
- Put each open question on the decider's to-do list as well, so it is not lost in chat.

## After the answer

- Record the answer the same turn, in the decider's words, with the date.
- List each consequence: which documents change, which user-facing sentences change and in which release.
- Update the tracker's decisions list.

## Anti-patterns

- A recommendation with no evidence.
- Options that are not exclusive, or one option nobody would pick.
- A question that asks the decider to do the analysis.
- Burying a decision inside a long status update.

## Say no

Use this when an ask fails a gate. A clear no with a reason and an alternative keeps trust. A silent drop does not.

```text
Ask: <the ask, in the asker's words>
Answer: not now
Why: it fails <gate, for example G3 never-build list>: <one line>
What we can do instead: <a smaller version, an existing feature or a workaround>
What would change the answer: <evidence or a strategy change>
Recorded: <date>, in <tracker or decisions list>
```

Example (fictional): Company B asks the scheduling app for a built-in video call. Fails G3 (the app links to video
tools and does not host calls). Instead: one-click links for the two video tools Company B uses. Would change if more
than 30 percent of paying accounts asked for it in a quarter.
