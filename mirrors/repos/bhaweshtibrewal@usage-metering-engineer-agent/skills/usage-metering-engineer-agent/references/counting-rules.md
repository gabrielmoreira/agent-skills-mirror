# Counting rules

These rules keep the numbers honest and repeatable.

## Where a fresh start would have paid

For each call the script asks: what if the session had been saved to a file and cleared right before it? Saved: the tokens above the
new start that were read again, or written to the cache again after a break, up to the next compaction. Paid: the run's own first
call plus a state file of 5,000 tokens (a rule of thumb). It prints the call with the largest difference when that is at least 5% of the
run. The new session may have to open files again. That is not in the sum, so treat the saving as an upper guess.

## One call is one request

Many logs write a separate line for each content block of a reply, and each of those lines carries the same usage
numbers. The meter remembers which request ids it has already counted (falling back to the message id) and keeps the
usage of the last line, because an earlier line can hold a partial output count. A request that sits in two files (a resumed
session copies old lines) counts once, in the first file. When a usage block holds a list of iterations, every iteration is its own call.

## Context

For one call, context is new input plus cache-write input plus cache-read input. Output is not part of that call's
context. It shows up in the context of the call after it.

- **peak_ctx** of a run: the biggest single call. This is how close the run came to filling the window.
- **ctx_sum** of a run: every call context added up. It shows how much text the model had to look at again and
  again. Cached input is usually much cheaper, so never present ctx_sum as a bill.

## The four token types

| Column | Meaning |
|---|---|
| input_new | input that was not served from the prompt cache |
| cache_write | input stored into the prompt cache by this call |
| cache_read | input served back from the prompt cache |
| output | text the model produced |

Prices differ by type and by model. Keep the columns apart. Money comes from `scripts/prices.json` (Claude list prices, read 31 Dec 2026 from
https://platform.claude.com/docs/en/about-claude/pricing) or from the user's own sheet.

## Days

A long run can start on one day and end on the next. Each call is booked to the day its own timestamp falls on in
the `--utc-offset` zone. A call with no timestamp only counts when no window is set.

## Example

Three calls with context 2,100, 2,530 and 9,010 give peak_ctx 9,010 and ctx_sum 13,640.

## The five causes of `why`

Every dollar of a run goes to exactly one cause, so the shares add up to 100%.

| Cause | Tokens booked to it |
|---|---|
| loading the start | everything written or sent fresh in the first call |
| adding new text | what later calls wrote to the cache or sent fresh and was not there before |
| reading it all again | every cache read |
| paying twice for a cold cache | what was in the call before, was not read from the cache and was written again (from 5,000 tokens) |
| writing answers | output, thinking included |

A write kept for one hour costs more than one kept for five minutes. The log says which it was and the meter prices each. After a
compaction the shorter history has to be written once. That counts as new text, not as a cold cache. Fast mode and US-only
prices are not applied.
