# Worked example (invented)

Company A runs a small agent team on one repo at /work/app. Tags look like `[export-feature]`. The team sets a hard
context limit of 400,000 tokens. Everything below is invented.

## Setup

- Field names checked on five lines: they match the defaults. No field map needed.
- Cross-check: three runs. Meter peaks 182,400, 96,100 and 311,900. The tool reported the same three. Match.

## The weekly run

```text
$ python3 S/usage_meter.py weekly --transcripts logs --scope /work/app --hard-limit 400000 --prices prices.json
week=2027-W09  tag=ALL  runs=41  calls=1,930  peak=432,000  fresh_input=1,204,000  cache_write=3,880,000  cache_read=61,200,000  output=902,000  past_limit=1  ...
week=2027-W09  tag=export-feature  runs=6  calls=410  peak=432,000  ...
week=2027-W09  tag=untagged  runs=9  calls=260  peak=120,500  ...
launches  export-feature=6  invoice-fix=4  untagged=9
```

(Thousands separators added here for reading. The meter prints plain digits.)

## What the report says

- 9 of 19 launches were untagged (47%, from the `launches` line: 6 + 4 + 9). Over a third, so this goes first and the
  tag tables mean little until the share falls.
- One run passed the 400,000 limit: the export feature's fourth run.
- Cache reads are about 50 times fresh input. Cache hits are doing most of the work.
- `carried` showed one 40 KB design file read whole by 14 runs. Sent to the context engineer to split.
- Cost view: priced per kind from a table read on 1 March. Cache reads were the largest line.

## Ledger

41 rows appended to usage-ledger.csv before the old transcripts were cleaned up.
