# The five-file mode: programmes for a longer list

Use this when messages go out in series to some hundred people and the question is which series pays. For one table and
today's messages use `scripts/today.py`. This mode needs exports with a date on every row.

## Inputs

- **People:** one row per person with an id, a contact address, the audience (for example small firms and mid-sized
  firms) and the lawful basis per channel.
- **Events:** the product's own journey stages with dates (viewed, started, submitted, quoted, payment pending,
  cancelled, purchased). Use the names the product really has.
- **Sends:** every message sent on every channel with its date, template, channel and status (failed, delivered, read).
- **Replies:** each reply with its date and class (interested, future need, not interested, stop, other).
- **Suppression list:** every address or id that must never be messaged.
- **Parameters:** the credit window, the active cut-off for existing customers, stale and stuck thresholds, the quiet
  period after "not interested", the future-need nudge delay and the internal or test addresses to leave out. See
  `parameters.md`.

## Steps

1. **Consent and suppression check.** Before anything else, load the suppression list and the lawful basis column.
   Count people with no basis and people suppressed. Both groups are removed from every list that follows. Print the
   counts.
   For WhatsApp and SMS, check each channel on its own with `whatsapp-and-sms.md`: opt-in source and scope, stops and
   the 24-hour window.
2. **Segment at send time.** For each send, place the person in exactly one head using their state on the send date,
   never today's state:
   - *Cold:* no journey event up to the send date.
   - *In the funnel:* a journey event but no purchase. The sub-segment is the latest stage they were in. Entering a
     different stage opens a fresh journey.
   - *Existing:* at least one purchase. Active if the last purchase falls inside the active cut-off, inactive if not.
   Keep each audience apart. Never add two audiences into one number.
3. **Write the programme matrix.** One row per head and stage: entry rule, cadence, channel order, the gap between
   channels, exit rules and owner. See `programme-matrix.md`. Default exits: any reply stops the cadence and
   a person takes over. "Not interested" or "stop" ends it at once. Anyone mid-cadence keeps going from
   their current step. New people join on stage entry.
4. **Rebuild the next lists.** Run `scripts/programme.py lists` on every refresh, each time with a
   new `--out` folder: it never writes over the lists of an earlier run. Never keep these lists by hand. The
   lists are defined in `next-lists.md`: stalled interest, late-stage stalls, open journeys
   with no message, silent readers, all-failed contacts, quiet new customers, the single future-need
   nudge, unreachable contacts and the not-interested hold. The run stops when the suppression list is empty or cannot be
   read in full. If nobody has opted out yet, the list holds one line, `@nobody.invalid`. Read the notes it prints: they
   name every event, entry or file that was not used.
5. **Apply the nurture keep rule.** Someone who flagged a later need is kept for nurture only while a journey
   exists for them. If they buy on the signal date or later, remove them: the need is already met.
6. **Credit outcomes.** Run `scripts/programme.py credit`. Only outcomes that land inside the credit window after a
   send are counted, and each journey earns at most one. The earliest qualifying message before the outcome gets
   the credit. When a send
   has a date but no time, treat it as sent at the end of that day, so a same-day outcome does not get counted for it.
   The run says how many such outcomes there were: with times in both files they can be credited.
7. **Count readers, not sends.** Below the top summary, rates are built on readers and repliers only. Delivered
   but unopened counts are shown next to each rate, never mixed in. Internal and test recipients are left out. Print every known data
   gap on the report.
8. **Test templates.** Build the template table per head, month on month: sent, delivered, read, replies, people who
   replied, positive replies, reply rate and outcomes. Any number on the reply side must lead back to the specific
   replies that make it up. Leave out system notices such as receipts or password resets: they are not campaigns. See
   `readout-and-testing.md`.
9. **Write the weekly readout.** A line for each head with three next steps. Once a month, move budget toward the
   heads and templates that perform and cut the ones that do not.
10. **Hand off.** Pass each positive reply to a person quickly, together with the message that
    prompted it. Send copy, tracking, routing and paid lead quality issues to the members under Hand-offs in `SKILL.md`.

## Decision rules

- A person matches two heads: the latest state on the send date wins. Purchase beats funnel and funnel beats cold.
- Identity is unclear (same company name, different contacts): keep them apart and label the match "approximate".
  A shared company name is never enough to join two records.
- A reply class is unclear: treat it as "other". A person reviews it. Never upgrade it to "interested" by guess.
- An outcome happened before any send: it is not credited to marketing. Report it as "organic" beside the table.
- Two sends fall inside the window before the outcome: credit the first one only and show the later ones as assists.
- A template has too few readers to judge: mark it "not enough data" and keep testing. Set the minimum as a parameter.
- A list rule needs a number the user has not set: stop and ask. The script refuses to run without it.
- Someone asks to message a suppressed person "just once": refuse and say why.

## Outputs

- `programme-matrix.md`: head, stage, entry, cadence, channels, exits and owner.
- `next-lists/`: one CSV per list from `scripts/programme.py lists`, plus `counts.txt`.
- `credit.csv` and `credit-summary.txt`: credited message per journey, recovery rate per head, move rate per message
  number.
- `template-table.csv`: the month-on-month template test.
- `weekly-readout.md`: each head with its three next steps and the known data gaps.

`scripts/programme.py` takes `--profile PATH` (default `.crew/profile.md`). A flag you type wins, then the saved key, then the
built-in default.
