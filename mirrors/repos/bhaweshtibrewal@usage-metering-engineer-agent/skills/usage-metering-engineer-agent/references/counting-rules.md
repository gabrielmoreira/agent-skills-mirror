# Counting rules

These rules keep the numbers honest and repeatable.

## One call is one request

Many logs write a separate line for each content block of a reply, and each of those lines carries the same usage
numbers. The meter remembers which request ids it has already counted (falling back to the message id) and ignores
the repeats. When a usage block holds a list of iterations, every iteration is its own call.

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

Prices differ by type and by model. Keep the columns apart. If the user wants money, they apply their own price
sheet.

## Days

A long run can start on one day and end on the next. Each call is booked to the day its own timestamp falls on in
the `--utc-offset` zone. A call with no timestamp only counts when no window is set.

## Example

Three calls with context 2,100, 2,530 and 9,010 give peak_ctx 9,010 and ctx_sum 13,640.
