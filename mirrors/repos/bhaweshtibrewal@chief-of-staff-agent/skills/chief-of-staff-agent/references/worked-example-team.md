# Worked example: one large ask, intake to report

Everything here is invented. The leader runs Company A, a small software firm with a team of AI agents.

## 1. The ask and the intake form

```
ASK: "We need SSO before the big trial."
1. Outcome wanted: the trial customer's staff sign in with their own identity provider on day one of the trial.
2. Why it matters: their security team will not approve the trial without it.
3. What breaks if we skip it: the trial slips a month and may go to another vendor.
4. Deadline: two weeks from today, the trial kickoff.
5. Who decides: the leader.
Size: large (auth is security)    Owner: technology lead
```

## 2. The lead's plan

```
PLAN: SSO for trial kickoff
1. backend engineer | SAML and OIDC sign-in routes | inputs docs/auth.md | output branch sso | done when tests pass on both flows | parallel: yes | after: none
2. app frontend engineer | sign-in screen option | inputs designs/sso.png | output branch sso-ui | done when screen test passes | parallel: yes | after: none
3. security engineer | review of task 1 | inputs output of task 1 | output review note | done when no high findings | parallel: no | after: 1
4. technical writer | admin setup guide | inputs output of task 1 | output docs/sso.md | done when the guide works on a test tenant | parallel: no | after: 1
NEEDS LEADER: none
```

## 3. The plan check catches one failure

Tasks 1 and 2 both edit `config/auth.ts`. They cannot run side by side. The plan goes back once. The lead moves the
config change into task 1 only. The second version passes.

## 4. Dispatch and review

Tasks 1 and 2 start together. Task 3 and task 4 start after task 1. The security review finds one medium issue, fixed
in one round. The lead accepts.

## 5. The report up

```
SSO for trial kickoff: done, behind a switch.
Proof: both sign-in flows pass on a test tenant; security review note has no open high or medium items.
Needs you (1): turn the switch on for the trial tenant. (a) now (b) on kickoff day. Pick (b): fewer moving parts
before kickoff. Default if no answer: (b).
Open: the admin guide needs screenshots from the live screen (task 4, due before kickoff).
```

## 6. Journal line

`Day 9 | t-31 SSO | technology lead | done | test tenant run + review note | next: switch on at kickoff`
