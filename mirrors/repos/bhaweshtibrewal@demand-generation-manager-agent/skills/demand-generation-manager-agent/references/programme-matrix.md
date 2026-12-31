# Programme matrix

One row per audience head and stage. Fill it before any list is built. Keep one matrix per audience. Never merge two
audiences into one matrix.

| Head | Stage or segment | Entry rule | Cadence | Channel order | Exit rules | Owner |
|---|---|---|---|---|---|---|
| Cold | Not in the funnel | Lawful basis recorded, not suppressed | Short intro series | Email, then chat only where opted in | Any reply, stop, bounce, not interested | Demand generation |
| In the funnel | Viewed | Enters the stage | Help to continue | Email, then chat after `channel_gap` | Any reply, moves to a new stage | Demand generation |
| In the funnel | Submitted | Enters the stage | What happens next, what to keep ready | Email, then chat | Any reply, moves on | Demand generation |
| In the funnel | Quoted, not paid | Enters the stage | Help to finish, answer common doubts | Email, then chat | Any reply, purchase | Sales takes over on reply |
| In the funnel | Cancelled | Enters the stage | Ask what changed, offer a restart | Email | Any reply, not interested | Demand generation |
| Existing | Active | Purchase inside `active_cutoff_days` | Useful updates, light next-step offer | Email | Stop, not interested | Customer success |
| Existing | Inactive | Purchase older than the cut-off | Win-back series | Email, then chat | Any reply, new purchase | Customer success |

## Rules that apply to every row

- **One head per person per send.** Decided by state on the send date.
- **Join on entry.** People who enter a stage join its cadence. Anyone mid-cadence keeps going from their current step.
- **Stop on reply.** Any reply stops the cadence and a person takes it from there.
- **Stop on refusal.** "Not interested" ends the cadence and starts the quiet period. "Stop" joins the suppression
  list for good.
- **New stage, new journey.** Moving to a new stage ends the old cadence and starts the new one.
- **Consent per channel.** Chat messages only where the person opted in to chat. Check the platform's current policy
  for templates and opt-in.
- **Unsubscribe and sender.** Every marketing message has a working unsubscribe and names the real sender and
  address.
- **Gaps are parameters.** `channel_gap` and the gaps inside a cadence are set by the user per row.

## Questions to answer per row

1. What is the one thing we want this person to do next?
2. What does the person already know at this stage, so we do not repeat it?
3. Who takes over when they reply, and how fast?
4. What stops the cadence, apart from a reply?
5. What will we count as success, and inside what window?
