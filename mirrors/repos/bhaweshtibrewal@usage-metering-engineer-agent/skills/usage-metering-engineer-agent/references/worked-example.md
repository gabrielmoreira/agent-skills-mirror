# Worked examples

## One run, minute by minute

Invented: Acme Forms, one founder. She answered mails with the agent for a day and it cost as much as a feature. The log is in
`examples/why` of the repository.

```text
$ python3 scripts/token_meter.py timeline run-inbox --root examples/why
run-inbox [untagged] about $4.83 at list price (prices.json, read 2026-12-31), 40 calls, 2 Sep 2026 from 08:03 to 14:51. An estimate, not a bill
cost along the way, in equal parts of the calls: $0.56, $0.93, $1.25, $0.48, $1.61

DEAREST CALLS
  call   33   2 Sep 14:30  $1.14  context  142.0k  138.5k tokens written to the cache a second time, after a break of 100 minutes
  call   23   2 Sep 12:23  $0.86  context  107.0k  103.5k tokens written to the cache a second time, after a break of 100 minutes
  call   13   2 Sep 10:16  $0.58  context   72.0k  68.5k tokens written to the cache a second time, after a break of 100 minutes
  call    1   2 Sep 08:03  $0.25  context   30.0k  the start: instructions, tools and the first question
  call   40   2 Sep 14:51  $0.07  context  166.5k  163.0k tokens of session sent again
  together 60% of the run

WHERE A FRESH START PAID MOST: before call 23 at 12:23, with 103.5k tokens in the session. State in a file, clear, go on: about $1.04 less (21%)
```

What the agent answers: "Three breaks of 100 minutes cost $2.58 of the $4.83. After each one the whole session was written to the
cache again, the last time 138,500 tokens at 14:30 for $1.14. Clear before you go to lunch: every mail is a new job. One fresh start
before the second break alone would have saved about $1.04."

The other dear run looks different:

```text
$ python3 scripts/token_meter.py timeline run-build --root examples/why
run-build [csv-export] about $10.82 at list price (prices.json, read 2026-12-31), 150 calls, 1 Sep 2026 from 08:02 to 13:00. An estimate, not a bill
cost along the way, in equal parts of the calls: $1.65, $1.94, $2.45, $2.95, $1.83

DEAREST CALLS
  call    1   1 Sep 08:02  $0.25  context   30.0k  the start: instructions, tools and the first question
  call  126   1 Sep 12:12  $0.14  context   35.0k  the first call after a compaction
  call  125   1 Sep 12:10  $0.11  context  377.2k  374.4k tokens of session sent again
  call  124   1 Sep 12:08  $0.11  context  374.4k  371.6k tokens of session sent again
  call  123   1 Sep 12:06  $0.11  context  371.6k  368.8k tokens of session sent again
  together 7% of the run. No single call did it: the length of the session did

WHERE A FRESH START PAID MOST: before call 65 at 10:10, with 206.4k tokens in the session. State in a file, clear, go on: about $1.81 less (17%)
```

No call stands out. The session was too long, and the line to remember is the last one: 206,400 tokens, at 10:10.

## Her three dearest runs

Invented: Acme Forms, one founder, two days, three runs. The logs are in `examples/why` of the repository.

```text
$ python3 scripts/token_meter.py why --root examples/why
3 dearest of 3 runs, about $16.27 of $16.27 at list price (prices.json, read 2026-12-31). An estimate, not a bill

1. run-build [csv-export] about $10.82, 66% of all | 150 calls, largest context 377.2k
   paid for: reading it all again 49%, adding new text 32%, writing answers 17%, loading the start 2%
   seen: 1 compactions, the largest at 377.2k; read more than once: export.py 4 times
   change: a checkpoint: save state in a file, clear and go on from the file

2. run-inbox [untagged] about $4.83, 30% of all | 40 calls, largest context 166.5k
   paid for: paying twice for a cold cache 52%, adding new text 23%, reading it all again 14%, writing answers 7%, loading the start 5%
   seen: cache rebuilt 3 times
   change: clear before a break and choose model and effort at the start

3. run-tests [csv-export] about $0.62, 4% of all | 14 calls, largest context 183.0k
   paid for: adding new text 68%, reading it all again 19%, writing answers 7%, loading the start 6%
   seen: largest tool result: Bash 12.0k
   change: less text in: the last 100 lines of a test run, a part of a file, a filter on a list

lines skipped (not in the supported format): 0
```

What the agent answers:

1. `run-build` is two thirds of the money. Half of that paid for sending the session again with each of 150 calls. It went on to
   377,200 tokens until it compacted by itself. Change: at 150,000 tokens, write the state to a file, clear and go on from the
   file.
2. `run-inbox` was open all day with three breaks of 100 minutes. After each one the whole session was written to the cache
   again. That is 52% of its cost. Change: clear before a break. Every mail is a new job anyway.
3. `run-tests` put a full test log into the session. At $0.62 it can wait.

Then the question the logs cannot answer: "Was the CSV export worth about $11.44?" That is $10.82 and $0.62, both tagged
`csv-export`.

## Company A's agent week

Invented numbers. Company A runs coding agents for 5 working days and wants to know where the tokens went.

### Commands

```bash
python3 -I scripts/token_meter.py runs --since 2026-03-02 --until 2026-03-06 --utc-offset +01:00 --warn-peak 150000
python3 -I scripts/token_meter.py tags --since 2026-03-02 --until 2026-03-06 --utc-offset +01:00 --prices prices.json
```

`prices.json` is Company A's own sheet with a `default` entry.

### Runs view (top 3 of 41)

```text
key | tag | models | runs | calls | peak_ctx | input_new | cache_write | cache_read | output | ctx_sum
run-7f2a (over peak) | report-export | sonnet | 1 | 212 | 171.4k | 88.0k | 402.1k | 14.2M | 61.3k | 14.7M
run-91c0 (over peak) | untagged | sonnet | 1 | 188 | 158.9k | 71.5k | 350.7k | 11.9M | 40.2k | 12.3M
run-3b18 | docs-refresh | haiku | 1 | 64 | 62.0k | 12.1k | 90.4k | 2.1M | 18.8k | 2.2M
lines skipped (not in the supported format): 0
```

### Tags view

```text
key | runs | calls | ... | est_cost
report-export | 6 | 690 | ... | ~4.80
docs-refresh | 3 | 150 | ... | ~0.61
untagged | 14 | 820 | ... | ~5.20
agent launches: 38 | tagged 24 | untagged 14
est_cost: an estimate from your price sheet, not a bill | calls with no price: 0
```

### Findings (at most three)

1. **Untagged launches: 14 of 38 (37 percent).** Over a quarter, so a finding. They hold the biggest estimated share.
   Change: tag every launch at the start of its description. Command: the tags view above.
2. **Two runs passed the 150k peak, both long (212 and 188 calls).** Change: checkpoint at about 40 calls with a hand-off
   note. Command: the runs view above.
3. **cache_read dwarfs input_new (14.2M vs 88.0k on the top run).** The cache works. The cost driver is length, not
   cache misses. No change needed. Command: the runs view above.

### Hand-off

The table and three findings go to Token Usage Analyst Agent for the weekly report. The untagged share goes to Agent
Fleet Dispatcher Agent. The estimate goes to Cloud Cost Controller Agent to compare with the real invoice.
