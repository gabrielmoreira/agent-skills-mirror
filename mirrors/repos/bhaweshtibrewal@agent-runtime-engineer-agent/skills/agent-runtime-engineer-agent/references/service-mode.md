# Always-on agents: service mode

An agent that answers people all day is a service, not a script. These checks make it behave like one. Every number
below is a default. Change it to fit your load.

## 1. It picks up after a restart

- Save the run's state after each step: the step reached, the working notes the agent keeps and the ids of anything
  already written outside.
- On start, the worker reloads open runs and continues from the last saved step.
- A step that writes outside (a message, a payment, a file) carries a key, so a repeat after a crash is a no-op.
- Test: stop the worker in the middle of a run on purpose. The run must finish once, with no step done twice and no
  notes lost.

## 2. Every channel feeds one queue

- Messages from chat, text messages, email, forms or any other channel land in a single queue.
- Each message carries who sent it (mapped to one person record) and which conversation it belongs to.
- Answer on whichever channel the message arrived through, in the same conversation.
- A person who writes on two channels is still one person, with one history.

## 3. Users stay apart under load

- Pick a test size from your expected busiest hour plus a margin (default: twice the peak).
- Run that many conversations at once. Check that no user ever sees another user's notes, files or replies.
- Keep per-user state keyed by the person and the conversation, never in a shared variable.

## 4. Waits for a human outlive the process

- A pending approval is stored, not held in memory, so a restart keeps it.
- Each wait has an expiry (default 24 hours; change to fit). On expiry the request is declined or sent back, never
  approved.
- After the wait ends, re-check permissions and membership before acting.

## 5. Every hand-off is recorded

- When one agent passes work to another, write a row: from, to, the task, the result expected and the time.
- When the result comes back, close the row with the outcome. Open rows older than a set age (default 1 hour) are
  flagged.

## 6. Each agent reports a health signal

- Time of the last run that finished well, queue depth, the oldest waiting item and the error count in the last hour.
- Expose it read-only, so reliability checks and dashboards can read it without touching the agent.

## Tests to add to the matrix

| Test | Passes when |
|---|---|
| Kill mid-run | The run ends once, every outside write happened exactly once |
| Two channels, one person | Both messages join one history and each reply goes back on its own channel |
| Many users at once | No crossover of notes, files or replies |
| Approval across restart | The wait is still pending after restart and expires to a decline |
| Hand-off round trip | The row opens and closes with the outcome |
| Health read | The signal shows the last good run and queue depth |

## Example (invented)

A small online plant shop runs an order-status agent on in-app chat and text messages. One test stops the worker
while it is writing a delivery update, then restarts it: the update is written once. Another test runs 60
conversations at once (twice the shop's busiest hour) and checks that no shopper ever sees another shopper's orders.
