# Parameters

Every number in a programme rule belongs to the user. The script refuses to run when one is missing. The values in
the example below are invented to show the format. Pick your own from your sales cycle and your data.

| Parameter | What it controls | How to choose it |
|---|---|---|
| `stages` | The journey stage names, in your product's own words | Copy them from the product, not from a slide |
| `late_stages` | Stages close to a purchase, watched for people who stall | The one or two stages right before payment |
| `active_cutoff_days` | Days since the last purchase that still count as an active customer | Your normal gap between repeat purchases |
| `credit_window_days` | Days after a send in which an outcome can be credited to it | How long a person usually takes to act after a message |
| `interested_stale_days` | Days after an "interested" reply with no movement before the person is listed | Shorter than your sales team's promised call-back time |
| `stuck_days` | Days in a late stage before the person counts as stuck | Longer than the stage normally takes |
| `read_no_reply_min` | How many read messages without a reply put someone on the read list | Enough reads to show attention, not one |
| `future_need_days` | Days after a "future need" signal with no action before the one nudge | Near the time the person said they would be ready |
| `future_nudge_template` | The template id used for that one nudge | So the script can see it was already sent |
| `never_reached_days` | Look-back for "never reached on any channel" | One full cadence length |
| `quiet_days` | Days a "not interested" person is kept out of marketing | Your policy. Check the current law and platform policy for your country and channel |
| `internal_domains` | Your own and test domains, left out of every list | Your company and staging domains |
| `min_readers` | Readers a template needs before you judge it | Enough that one reply does not swing the rate |

## Example file (invented values, set your own)

```json
{
  "stages": ["viewed", "started", "submitted", "quoted", "cancelled"],
  "late_stages": ["quoted"],
  "active_cutoff_days": 41,
  "credit_window_days": 13,
  "interested_stale_days": 7,
  "stuck_days": 8,
  "read_no_reply_min": 3,
  "future_need_days": 22,
  "future_nudge_template": "future-nudge-1",
  "never_reached_days": 33,
  "quiet_days": 57,
  "internal_domains": ["example.org"],
  "min_readers": 40
}
```

## Rules for parameters

- Write the reason next to each value in your own notes. A number with no reason gets changed on a whim.
- Change one parameter at a time and compare the readout before and after.
- `quiet_days` and anything touching opt-outs are policy, not tuning. Agree them with whoever owns compliance.
