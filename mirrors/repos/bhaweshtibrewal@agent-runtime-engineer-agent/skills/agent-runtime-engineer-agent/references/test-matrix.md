# Test matrix: one test per outcome

Each row is one unit or integration test. Arrange the state, act once, assert the outcome, the reason and the side
effects. Use fake providers and a test queue. Never call a real model in these tests.

| Outcome | Arrange | Act | Assert |
|---|---|---|---|
| `completed` | Active agent, valid key, fake provider returns text | Run the job | One post, one charge keyed on run id, ledger row, reason set |
| `skipped` | One of: agent has no key; provider returns an empty reply; a cost cap is hit | Run the job | No post, no charge, reason names the cause (`no_key`, `empty`, `budget`) |
| `held` | Policy gate marks the action risky | Run the job | Approval row with status `pending`, no post yet |
| `rejected` | Pending approval, human rejects | Resume the job | No post, no charge, reason `rejected` |
| `expired` | Pending approval past its timeout | Run the expiry sweep | Status `expired` only where it was `pending`. A decided approval is untouched |
| `removed` | Agent removed from the space during the wait | Resume after approval | No post, no charge, reason `removed` |
| `duplicate` | Same key enqueued twice | Run both jobs | One post, one charge. Second ends `duplicate` |
| `error` | Fake provider returns 500 past the retry cap | Run with retries | Job in the dead letter queue, no post, no charge, error kind logged |

Add one more test for the protected regions: it fails when the charging or gate code changes without its review
marker.
