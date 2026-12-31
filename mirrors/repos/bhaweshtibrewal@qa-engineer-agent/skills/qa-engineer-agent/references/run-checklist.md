# Proof run checklist

## Pre-flight (all true before anything is written)
- [ ] The deployment and commit match the plan.
- [ ] The test accounts sign in with the test-only method. No safeguard is turned off.
- [ ] Emails and messages go only to a test domain you own.
- [ ] Kept data ids from the plan are written down and will be checked after the run.
- [ ] Cleanup script is present and was dry-run.
- [ ] Harness state files are git-ignored with owner-only permissions.

## During the run
- Record UTC start and end for each step.
- One evidence line per result.
- Screenshots headless, fresh profile, session set in the browser process.
- Stop on an unexpected failure unless the plan says continue.

## Evidence line format

```text
step 3 | team=tm_123 user=us_456 | 2026-01-01T10:04:12Z | invite accepted, user listed
```

Never include keys, passwords, cookies, tokens, private links or one-time codes.

## Record section template (one per step)

```markdown
## <n>. <what this step proves> (HH:MM:SS to HH:MM:SS UTC)

Action: <what was done>
Expected: <from the plan>
Evidence:
- <evidence line>
Shots: <file names>
Result: pass | fail (<expected> / <actual>)
```

## Filled example (invented two-step plan)

```markdown
## Step 1: create a project
Start: 09:14:02 UTC  End: 09:14:05 UTC
Action: signed in as qa-user-03, created project "QA Run 12"
Expected: project appears in the list
Evidence:
- step 1, project prj_3101, 09:14:05 UTC, created
Shots: step1-project-list.png
Result: pass

## Step 2: rename the project
Start: 09:15:10 UTC  End: 09:15:12 UTC
Action: renamed prj_3101 to "QA Run 12b"
Expected: new name shows in the list and the page title
Evidence:
- step 2, project prj_3101, 09:15:12 UTC, list shows "QA Run 12b", title still "QA Run 12"
Shots: step2-title.png
Result: fail (title shows new name / title shows old name)
```

## After the run
- [ ] Cleanup run.
- [ ] Query or screen proves created data is gone.
- [ ] Kept data unchanged.
