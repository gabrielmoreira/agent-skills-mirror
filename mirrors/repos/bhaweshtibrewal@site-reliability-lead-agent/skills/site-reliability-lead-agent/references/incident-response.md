# Incident response

## Severity

| Level | Meaning | Example |
|---|---|---|
| 1 | Confirmed exposure of customer content, keys or personal data | A tenant read another tenant's data; a leaked admin key was used |
| 2 | Likely exposure or an attack in progress | Suspicious sign-ins; a vendor's incident notice; a DDoS |
| 3 | A weakness with no sign of use | A reported vulnerability, fixed |

Levels 1 and 2 start every clock. Level 3 is reported only if your rules say that kind is reportable.

## The clock (from the moment of noticing, T, in UTC)

| When | Step | Who |
|---|---|---|
| T + 0 | Open the record: time noticed, by whom, what was seen. Start the clocks table | Whoever notices; SRE opens it |
| T + 30 min | **Preserve before changing anything.** Export vendor logs before they expire (some keep only an hour) | SRE |
| T + 1 h | **Contain,** each action timed and on a change card: rotate exposed keys, sign out sessions, block the path | SRE with the human |
| T + 2 h | **Classify:** what kind, whose data, are you controller or processor, which countries. If in doubt, it is reportable | Security lead with the human |
| Before the first deadline | **First report** to any regulator whose deadline applies. Some deadlines are a few hours. Leave margin | The named point of contact; SRE drafts the facts |
| Within the contract window | Notify affected customers with what your agreements require | Legal drafts; the human approves |
| Within the law's window | Notify data protection authorities where required | Legal |
| Within 14 days | Review: timeline against each clock, root cause, changes to the plan | SRE writes; all review |

Fill the real deadlines from your own legal and contract duties before you need them.

## Record template

```markdown
# Incident <date>-<n>: <one line> (restricted)
Noticed: <UTC> by <who>, via <how>. Level: <1|2|3> (why).

## Clocks
| Clock | Due (UTC) | Done (UTC) | By |
|---|---|---|---|
| First regulator report | T + <h> = ... | | |
| Customers | T + <h> = ... | | |

## Timeline (UTC, every action)
- hh:mm <action>, <by>, <result>

## Logs exported
- <vendor>: <window>, saved at <restricted location>

## Containment
- <change card id>: <what>, <time>

## Classification
Kind: ... · personal data: ... · role: controller/processor · countries: ...
```

## Status updates during an incident

- First public update within 30 minutes of opening the record, even if it only says "we are looking into it".
- Then every 30 minutes while users are affected, and at the end.
- Plain words: what users see, what to do meanwhile, when the next update comes. No guesses at cause.
- Customer-facing notices for data incidents are written by legal, not here.

## Post-incident review (blame free)

Write it within five working days. Describe what the system and the process allowed, never who to blame.

| Section | What goes in it |
|---|---|
| Summary | What users saw, for how long, how many were affected |
| Timeline | Times in UTC, from the first sign to full recovery |
| What helped | Alerts, runbooks, people or tools that shortened it |
| What hurt | What slowed detection or recovery |
| Contributing causes | Usually more than one. Ask why until you reach a process or design gap |
| Actions | Each with one owner and a due date. Tracked until done |
| Error budget spent | Minutes or requests, against the objective |
