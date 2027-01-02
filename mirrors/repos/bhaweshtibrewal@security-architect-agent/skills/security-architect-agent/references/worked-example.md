# Worked examples (invented)

## Example 1: everybody is on the paid plan

Mira launches on Monday: an app for teams, built with an AI tool on Supabase. Every table has row security, the advisor is quiet about it.
She asks: "Can I go live?" The database is in `scripts/sample-app.sql`, for an empty database on your own machine. The result, shortened:

```text
STOP  NO ROW SECURITY           public.notes                      anon and authenticated can SELECT, INSERT, UPDATE, DELETE every row of everybody
STOP  SETS OWN VALUE AT SIGN-UP public.memberships (role)         authenticated can INSERT these columns in each row that policy "join" lets through
STOP  SETS OWN VALUE            public.profiles (credits, plan)   authenticated can UPDATE these columns in each row that policy "own profile" lets through
STOP  JOINS ANY TEAM            public.memberships (team_id)      policy "join" checks (( SELECT auth.uid() AS uid) = user_id) and never looks at team_id
STOP  RULE FOR EVERYBODY        public.guests, policy "signed in" authenticated can delete all rows
STOP  FUNCTION PAST THE RULES   public.add_credits(...)           anon and authenticated can call it, without asking who is calling
STOP  VIEW PAST THE RULES       public.all_profiles               authenticated see all rows that its owner sees
```

What she hears: "No. Three things first, today, about an hour. One: a customer can put himself on the paid plan and give himself credits. Two:
a customer can add himself to any team as an admin and then read its projects, because the rule for projects trusts the list of members. Three: `notes`
is open to the whole internet. The other lines come right after."

The repair for the first, tried on the sample database:

```sql
revoke update on public.profiles from anon, authenticated; grant update (display_name) on public.profiles to authenticated;
```

Before: `update profiles set plan = 'paid'` as a signed-in user gave back `paid`. After: `permission denied`. Changing the name still works. From
now on her payment webhook sets the plan, with the service key.

## Example 2: a design review

Invented company, invented findings. Company A is building a document summary app: users upload files, a paid model
summarises them and teams pay monthly.

### Intake

Stores: uploaded files and summaries per team. Users: team members and team admins. Paid per call: the model
provider. Services: a hosted Postgres with row security, object storage, a payment provider.

### Threat model (short)

Boundaries: browser to server, payment webhook to server, server to model provider, team to team.
Top abuse cases:
1. A member changes the file id in the URL to read another team's summary. Impact high, ease high.
2. A script signs up many free accounts to run summaries on Company A's bill. Impact high, ease medium.
3. A forged webhook marks a team as paid. Impact medium, ease low.

Requirements: REQ-01 (404 on objects not owned, SBD-01), REQ-02 (bot check on sign-up and on summarise, credits
checked on the server before the paid call, a daily budget cap, SBD-05), REQ-03 (webhook signature and timestamp
checked, event ids handled once, SBD-07).

### Checklist report

```
python3 scripts/checklist.py report answers.json
| SBD-05 | Abuse and denial-of-wallet guards | Critical | FAIL | no daily cap on the model provider |
| LAYER-ACCOUNTS | Accounts, DNS and email reviewed | High | UNKNOWN | |
...
BLOCKING: SBD-05
NOT REVIEWED: LAYER-ACCOUNTS
```

Exit code 1. After the cap ships and the accounts layer is reviewed (DMARC was missing; fixed), the report exits 0.

### Findings

```
api/summarise.ts:41 | Critical | credits checked after the provider call | move the check and decrement before the call
infra/provider.md:1 | Critical | no daily budget cap | set a cap and an alert at 80 percent
dns records | High | DMARC missing on the sending domain | add p=none with reports, then quarantine
```

### Hand-back

Verdict: blocked until SBD-05 is fixed. Requirements REQ-01 to REQ-03 go to `security-engineer-agent` for probe
tests. The money path goes to `backend-hardening-engineer-agent`.
