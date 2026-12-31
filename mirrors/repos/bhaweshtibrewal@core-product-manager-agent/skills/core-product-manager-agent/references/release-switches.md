# Shipping behind a switch

Code goes live dark. It is proven, then switched on in steps. Each step has an owner's go.

## Patterns

| Pattern | Use it when | Steps |
|---|---|---|
| Default off, then on | A new requirement or screen for everyone | Merge with it off. Apply any migration. Prove with it off. Switch on. Prove again. |
| Off, then shadow, then enforce | A limit, a charge or a block that could hurt real users if wrong | Ship it counting but not blocking. Watch a period of real use. Then enforce. |
| Listed, then everyone | Risky behaviour you want to try with known accounts first | Turn on for named test accounts. Prove. Turn on for all, with any legal words that come with it. |
| Percentage rollout | High traffic and a clear metric | 1%, 10%, 50%, 100%, with a stop rule at each step |

## Rollout plan template

```
Switch: <name>   Default: off
Step 1: <who, when, what proves it>   Rollback: <how, how long>
Step 2: ...
Depends on: <other switches, migrations, words, pricing>
Watch: <metrics and where, owned by the analyst>
Tell: <support, docs, customers>
```

## Rules

- A config change reaches production the way the team's deploy process says. Never edit live settings by hand
  outside it.
- Migrations need the owner's explicit go and run only after the code that needs them is live.
- Never put a provisional number on a screen. Show a share used and a reset time until the number is final.
- People are never blocked by a limit meant for automated usage unless the spec says so.
- **One status file, traced to evidence.** Keep one capability status file. Each entry is Live or Rolling out and
  cites its evidence: a merged change plus a release or a same-day check of the live product. Merged but not
  released means Rolling out, with the release that will flip it. Specs, pages and plans read the status from this
  file and never type it by hand. A missing evidence field is a defect.
