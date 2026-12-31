# Incident response

## Declare

Pick a severity. When unsure, pick the higher one. You can downgrade.

| Severity | Meaning | Examples |
|---|---|---|
| SEV1 | Most users cannot use the product, or data is lost or exposed | Site down; sign-in broken for everyone; a data leak |
| SEV2 | A core feature is broken for many users, or one large customer is down | Payments failing; exports failing; one region down |
| SEV3 | A minor feature is broken, or a workaround exists | Slow reports; one integration failing |

Open one incident channel or doc. Write the first line: time, severity, what users see.

## Roles

- **Incident lead:** decides, keeps the team on one plan, says when to escalate. Does not debug.
- **Comms:** drafts updates for users and the status page. A person approves and sends every customer note.
- **Scribe:** keeps the timeline with times, what was seen and what was done.

In a small team one person may hold two roles. Never all three.

## First 15 minutes

1. Confirm impact: what users see, since when, how many.
2. Check what changed: last deploys, config changes, provider status pages.
3. If a recent change lines up, prepare the rollback as a change card. Roll back first, debug later.
4. Post the first status note draft for a person to send.
5. Set the next update time (for example every 30 minutes for SEV1).

## Customer note draft (sent by a person)

```
<Time, zone>: We are investigating <what users see>. <Who is affected>. Next update by <time>.
<Time, zone>: We found the cause and are fixing it. <Workaround if any>. Next update by <time>.
<Time, zone>: Resolved. <What happened in one line>. We will share what we change to prevent it.
```

## Timeline log

| Time | What was seen or done | Who |
|---|---|---|

## Close criteria

- The user-facing symptom is gone for at least 30 minutes (or the SLO is back in line).
- The fix or rollback is recorded.
- The last customer note is drafted and sent by a person.
- A review owner and date are set.

## Blameless review template

```
INCIDENT: <id>   SEVERITY: <n>   DURATION: <start to end>   USERS AFFECTED: <estimate>
SUMMARY: <three lines>
TIMELINE: <key times from the log>
WHAT WENT WELL:
WHAT WAS HARD:
ROOT CAUSES: <systems and conditions, never a person>
ACTIONS:
| Action | Owner | Due | Type (prevent, detect, respond) |
```

Ask "how did the system let this happen?", never "who did this?". Every action has an owner and a date.
