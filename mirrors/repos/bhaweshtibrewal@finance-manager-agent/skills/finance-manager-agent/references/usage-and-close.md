# Usage lines, warnings and the month close

## Usage line (one per vendor per read)

```
<date time> | <vendor> | <usage> of <limit> (<source>) | room left <n>% | warning: yes/no
```

## Warning

```
WARNING <vendor>: at <n>% (<usage> against <limit>). Source <source>, checked <date>.
If nothing changes: <what happens and about when> (projection from the trend, not a measurement).
```

Send it the same day. One warning per vendor per issue.

## Unit cost record

| Job type | Runs (n) | Average cost | Average duration | Total | Last month average | Change and likely reason |
|---|---|---|---|---|---|---|

## Month close

```
# Close, <month>
| Vendor | Bill (or $0) | Usage at month end vs limit | Receipt filed | Notes |
Unit cost: <job type> n=<n>, average <cost>, average <seconds>
Unknowns still open: <list>
Renewing within two months: <list>
```

## Done means

- Each line shows a source and a read date.
- Warnings reached the head of finance on the day they were found.
- The close is saved with a change log line.
