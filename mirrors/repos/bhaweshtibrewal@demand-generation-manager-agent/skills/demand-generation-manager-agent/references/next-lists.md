# Next lists

Every list below is rebuilt by `scripts/programme.py lists` on every run. Nobody edits them by hand. A hand-kept list
goes stale within a week and starts messaging people who already acted.

Before any list: suppressed people, people without a lawful basis and internal or test addresses are removed. People
in the not-interested hold are removed from every other list.

| List | Rule | Why it exists | Usual next step |
|---|---|---|---|
| `interested_no_action` | Replied "interested", nothing has happened since, older than `interested_stale_days` | Warm people go cold when nobody calls | Back to sales with the message they answered |
| `stuck_late_stage` | Latest stage is in `late_stages` and has been for `stuck_days` or more | The closest people to a purchase | A personal follow-up, not another broadcast |
| `open_never_messaged` | In the funnel with no message since entering the current stage | Gaps in the cadence wiring | Fix the entry rule, then send the stage's first message |
| `read_no_reply` | Read at least `read_no_reply_min` messages, never replied | Attention without action: the copy may be wrong | Try a different angle or a direct question |
| `all_failed` | Every message to them failed | Bad address or blocked channel | Check the address. Never guess a new one |
| `bought_no_message` | Purchased and no message since | New customers left alone | Start the existing-customer series |
| `future_need_nudge` | Said "future need", has a journey on record, no action for `future_need_days`, no nudge yet | One timely reminder near the date they gave | Exactly one nudge, then stop |
| `never_reached` | Sent to in the last `never_reached_days`, nothing delivered on any channel | Unreachable people inflate send counts | Data clean-up |
| `not_interested_hold` | Said "not interested" inside `quiet_days` | Keeps them out of everything else | Nothing. Wait out the period |
| `needs_basis` | No lawful basis recorded | Consent first | Record a basis or leave them out |

## Keep rule for future need

Someone who said they would need you later is kept for nurture only while a journey exists for them (any stage
event or a past purchase). If they buy on the signal date or later, remove them: the need is already met. A
person with a signal and no journey is not a lead yet. Leave them out rather than guess.

## Reading the counts

`counts.txt` prints each list size plus how many people were removed as suppressed or internal. A list that jumps
or drops sharply between runs usually means a data feed broke, not that behaviour changed. Check the feed first.
