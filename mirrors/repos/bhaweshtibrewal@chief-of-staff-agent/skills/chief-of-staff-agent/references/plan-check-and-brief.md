# Plan check and the morning brief

## Plan check (before dispatch)

- [ ] The ask has a filled intake form (`request-intake.md`).
- [ ] Each task names exactly one role that exists and owns that area.
- [ ] Inputs are paths or "output of task N", never pasted text.
- [ ] Each "done when" is testable by someone else: a command with expected output, a path or a URL.
- [ ] Tasks that run side by side never edit one file. Every code task gets a separate branch.
- [ ] Every step that needs the leader's approval is listed as such, not planned as done by an agent.
- [ ] Anything touching security, legal words or money gets a reviewer who did not build it.
- [ ] Nothing from an unrelated project is mixed in.

## Plan format (what a lead returns)

```
PLAN: <goal>
1. <role> | <task> | inputs <paths> | output <path> | done when <check> | parallel: yes/no | after: <n or none>
NEEDS LEADER: <approvals the plan touches, or none>
```

## Morning brief (one screen)

```
<Team name> | <weekday date> | morning brief
Live: <production changes since the last brief plus proof. Write "nothing" if none>
Moved: <one line per team that moved>
Blocked: <item> waiting on <person or team>
Needs you (<n>):
1. <decision>. (a) ... (b) ... Recommended: (a), because ...
Risks: <one line, or none>
Today: <the leads being run and why>
```

### Worked example (invented)

```
Company A | Tue 4 Mar | morning brief
Live: nothing new in production.
Moved: Product picked the onboarding flow. Engineering merged the export feature behind a switch.
Stuck: the launch post waits on your approval of the headline.
Needs you (2):
1. Launch post headline. (a) the short one (b) the one with the number. Pick (b): it tested better with five readers.
2. Customer webinar date. (a) next Thursday (b) the Thursday after. Pick (b): the export feature will be live by then.
Risks: none.
Today: technology lead (export checks), marketing lead (launch post draft).
```
