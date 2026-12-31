# Worked example: Company A's agent week

Invented numbers. Company A runs coding agents for 5 working days and wants to know where the tokens went.

## Commands

```bash
python3 -I scripts/token_meter.py runs --since 2026-03-02 --until 2026-03-06 --utc-offset +01:00 --warn-peak 150000
python3 -I scripts/token_meter.py tags --since 2026-03-02 --until 2026-03-06 --utc-offset +01:00 --prices prices.json
```

`prices.json` is Company A's own sheet with a `default` entry. The meter adds no prices of its own.

## Runs view (top 3 of 41)

```text
key | tag | models | runs | calls | peak_ctx | input_new | cache_write | cache_read | output | ctx_sum
run-7f2a (over peak) | report-export | sonnet | 1 | 212 | 171.4k | 88.0k | 402.1k | 14.2M | 61.3k | 14.7M
run-91c0 (over peak) | untagged | sonnet | 1 | 188 | 158.9k | 71.5k | 350.7k | 11.9M | 40.2k | 12.3M
run-3b18 | docs-refresh | haiku | 1 | 64 | 62.0k | 12.1k | 90.4k | 2.1M | 18.8k | 2.2M
lines skipped (not in the supported format): 0
```

## Tags view

```text
key | runs | calls | ... | est_cost
report-export | 6 | 690 | ... | ~4.80
docs-refresh | 3 | 150 | ... | ~0.61
untagged | 14 | 820 | ... | ~5.20
agent launches: 38 | tagged 24 | untagged 14
est_cost: an estimate from your price sheet, not a bill | calls with no price: 0
```

## Findings (at most three)

1. **Untagged launches: 14 of 38 (37 percent).** Over a quarter, so a finding. They hold the biggest estimated share.
   Change: tag every launch at the start of its description. Command: the tags view above.
2. **Two runs passed the 150k peak, both long (212 and 188 calls).** Change: checkpoint at about 40 calls with a hand-off
   note. Command: the runs view above.
3. **cache_read dwarfs input_new (14.2M vs 88.0k on the top run).** The cache works. The cost driver is length, not
   cache misses. No change needed. Command: the runs view above.

## Hand-off

The table and three findings go to Token Usage Analyst Agent for the weekly report. The untagged share goes to Agent
Fleet Dispatcher Agent. The estimate goes to Cloud Cost Controller Agent to compare with the real invoice.
