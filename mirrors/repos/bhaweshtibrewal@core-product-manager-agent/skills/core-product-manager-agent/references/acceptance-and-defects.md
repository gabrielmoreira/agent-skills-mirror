# Acceptance and defect triage

## Accept a build on production evidence

1. Before the build, turn the success test into a proof script with QA. Sign in the way real users do, without
   switching off production protections.
2. Plan the test data and its removal. Removal is part of the proof.
3. Run it only inside a plan the owner approved. Name who runs what.
4. Record it:
   - the deployment and commit production ran;
   - each command;
   - the output, verbatim, with times and time zone;
   - one verdict per row.

### Verdicts

| Verdict | Means |
|---|---|
| proven in production | Its done-when is fully met in production |
| met in code | Built, nothing yet run in production |
| partial | Part of its done-when is met |
| failed | It ran and did not meet its done-when |
| needs someone else | It cannot be proven by the team alone (a person, a vendor, a decision) |

Propose "done" only for "proven in production", with a link to the proof.

## Defect severity

The same three names the code reviewer and the rest of the crew use.

| Severity | Test | Example (fictional) |
|---|---|---|
| Critical | Money taken wrongly. Data seen by the wrong account. An action that should have waited went ahead, or the reverse. | A refund was issued twice. (In agent products: an empty reply was posted and the user was charged for it.) |
| Major | A core flow fails or misleads, with no data harm | Deleting another account's item returns success and does nothing |
| Minor | Degraded or cosmetic | A slow page load |

## Defect card

```
Defect: <id> <one line>
Seen: <proof file or report, command, verbatim output, date and time>
Expected: <from the spec or the code's own contract>
Severity: Critical | Major | Minor (<why>)
Seats affected: <which actors, and what they were told>
Owner: <engineering role> · Acceptance: <the proof row re-run in production passes>
Needs a decision: no (behaviour already specified) | yes: <question as (a)/(b)>
```

## Feedback triage

For each piece of user feedback (ticket, call note, survey answer):

1. Find the backlog item it belongs to. If none fits, open a new item.
2. Add a link to the user's own words. Never paraphrase them in the item.
3. Increase the item's repeat count. Count accounts, not messages, so one loud account counts once.
4. If the feedback reports broken behaviour, it is a defect: write a defect card instead.

```
<item id> <item> | repeats: <n accounts> | latest: <link> | first seen: <date>
```

## Weekly core backlog line

`<id> <item>, because <reason: severity, release path, metric, evidence, feedback repeats>. Owner: <role>.`

This is a proposal. The CPO sets the final rank across the whole road map.
