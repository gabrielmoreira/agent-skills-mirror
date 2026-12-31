# Credit, template testing and the weekly readout

## Credit rules

1. **Window.** An outcome counts for a send only if it happens inside `credit_window_days` after that send.
2. **One outcome per journey.** A journey is one person in one head and stage. Two purchases in one journey count once.
3. **First message wins.** The credit goes to the earliest message after which the outcome happened. Later messages
   inside the window are shown as assists, not as credit.
4. **Conservative time.** When a send has a date and no time, treat it as sent at the end of that day. A same-day
   outcome is then not credited to it.
5. **Organic stays apart.** An outcome before any send is organic. Show the count beside the table.
6. **One credit per outcome.** When a person has several journeys, an outcome goes to the earliest message across
   all of them that it falls inside the window of. If that journey already holds a credit, the outcome is a repeat and
   earns nothing more.

From these you get two rates:

- **Recovery rate per head:** journeys with a credited outcome divided by journeys messaged.
- **Move rate per message number:** credited outcomes by the message number that earned them. If almost all credit
  lands on the first message, the later ones may not be worth sending.

## Readers, not sends

The top line of a readout may show sends. Every rate below it uses people who read or replied. Show delivered but
unread people beside each number, never inside it. Leave out test and internal recipients. Print known data gaps
(a channel with no read receipts, a feed that broke on some days) on the report itself.

## Template table

One table per head, one row per template and channel, one block per month:

| Month | Template | Channel | Sent | Delivered | Read | Replies | People who replied | Positive | Reply rate | Outcomes |
|---|---|---|---|---|---|---|---|---|---|---|

- Reply rate is replies from people divided by people who read.
- Each reply-side cell must lead back to the specific replies that make it up. If a number cannot be traced, it is not
  ready to show.
- System notices are not campaigns. Leave them out.
- A template under `min_readers` is marked "not enough data".

## Weekly readout

| Head | What happened | Action 1 | Action 2 | Action 3 |
|---|---|---|---|---|

- A line for each head. Three next steps per line, every step with an owner.
- Below the table: the list counts from this run and the data gaps.
- Agency or shared copies carry counts only.

## Monthly review

- Rank heads by recovery rate and by outcomes per send.
- Move send budget toward heads and templates that earn it. Retire templates that stay under the median for two
  months running.
- Write down what you changed and why, so next month can tell whether it worked.
