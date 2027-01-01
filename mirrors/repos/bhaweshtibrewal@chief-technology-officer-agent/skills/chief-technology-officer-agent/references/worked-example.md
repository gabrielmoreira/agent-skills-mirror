# Worked example: what is really live, then "add SSO by next month"

Everything here is invented.

## Part 1: four things marked done

A founder built a small shop app with coding agents. The tracker says four things are done. Before he writes to his first paying
customers he runs, inside `skills/chief-technology-officer-agent/`:

```text
$ python3 scripts/truth_sweep.py --sample
PROVEN LIVE    Card payment (line 5)
CODE ONLY      Yearly renewal (line 6)
               - the proof is 119 days old
CODE ONLY      Export of orders (line 7)
               - api/export.ts still says TODO, placeholder or the like on line 2
               - no proof given
NO EVIDENCE    Delete my account (line 8)
               - api/delete.ts does not exist
               - no proof given

Tracker: 1 PROVEN LIVE, 2 CODE ONLY, 1 NO EVIDENCE, 1 not claimed. 5 rows read.

SETTINGS  3 code files, 2 config files
  Read by the code, named in no config: MAIL_KEY (worker/renew.ts:4)
    Set by hand in the host's page? Then a new server starts without it. Add the name to .env.example.
  SAME SWITCH, TWO VALUES  CHARGING_ON: on in .env.example, off in wrangler.toml
```

**The read, worst first.**

1. **"Delete my account" does not exist.** The file was never written. If the privacy page promises it, this is first.
2. **Renewals do not charge anybody.** The switch is on for the web app and off for the nightly worker. Each part works in its own test. The
   money simply never arrives, and nothing shows an error.
3. **The export is an empty file with a header.** It passed because nobody opened it.
4. **`MAIL_KEY` is in no config.** It was typed into the host's page. A second server would start without it.

**The call.** No-go for the message to customers. Shortest way to go: write the delete route, set `CHARGING_ON` in `wrangler.toml` after a
test charge on his own card, finish the export. About two days. The card payment is real: the receipt is eleven days old.

## Part 2: a plan with leads, "add SSO by next month"

Everything here is invented. Company A sells a team app. Paths and line numbers are fake.

## Plan

**Goal (owner's words):** "Our biggest trial needs SSO by next month."
**Done means:** a test tenant signs in through an outside identity provider on production, behind a switch.
**Constraints:** four weeks; no change to existing password sign-in.

### What is true today (sources)
- Sessions are issued in one place (`api/auth/session.ts:42`).
- Users have one email-based identity each (`db/schema/users.sql:12`).
- No tenant-level settings table exists (searched `db/schema/`, no match).
- Unknown: whether the trial's provider speaks SAML or OIDC. We will ask the owner.

### Lanes
| Lane | Owner type | Files it writes | Depends on | Gate |
|------|-----------|-----------------|------------|------|
| 1 | platform lead | api/auth/sso/*, migrations/031 | none | rollback proven, security review |
| 2 | frontend lead | app/sign-in/* | 1 | tests, accessibility check |
| 3 | QA lead | tests/e2e/sso.* | 1, 2 | both flows pass on a test tenant |

### Gates, in order
1. Migration 031 applied on a branch database with rollback proven. Evidence: the apply sheet output.
2. Security review of lane 1 with no Blocker open. Evidence: the review note.
3. End-to-end sign-in on production for the test tenant, switch on for that tenant only. Evidence: the smoke run.

### Tech-debt and risk register (new rows)
| Item | Impact | Cost now | Cost later | Owner | Review |
|------|--------|----------|------------|-------|--------|
| Users keyed by email only | Breaks when a person changes email at their provider | 3 days | grows with every tenant | platform lead | week 3 |

## Decision record

**Decision:** build SSO on an open-source library or buy a hosted identity service.

| | Open-source library | Hosted service |
|-|---------------------|----------------|
| Cost to build | 8 days | 3 days |
| Cost to run | our servers | per active user fee |
| Cost to reverse | low, our code | medium, user records live with them |
| Licence and duties | permissive, keep the notice | commercial terms |
| Exit door | swap the library behind one adapter | export users, then rebuild |
| Cost to run at 10x | flat | ten times the fee |

**Recommendation:** the open-source library behind one adapter module. It is cheaper to reverse and flat at 10x.
Change our mind if the build runs past 12 days.

## Waiting on the owner

1. SAML or OIDC first? (a) OIDC (b) SAML. Recommend (b) as a guess until the owner has asked: company providers often speak SAML.
   Default if no answer by Friday: (b).
2. Switch on for the trial tenant on kickoff day or the day before? (a) day before (b) kickoff day. Recommend (a): one
   day of slack. Default: (a).
