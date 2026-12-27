---
name: ux-stress-test
description: Use when the user wants to stress-test UX flows, simulate first-time users, run usability or persona testing, or do pre-launch QA of a web app.
disable-model-invocation: true
compatibility: Needs subagents, Chrome, browser-use (uv tool install browser-use) or playwright-cli as a fallback, and the app's source code to fix.
---

# UX stress test

**Goal:** what stops first-time users found by five personas who know nothing of the code, and the fixes the user picks proven by a second blind run.

**First success** is the first moment a new user gets what the product promises ("first invoice sent", not "account created").

1. **Set up.**
   - Use the user's URL, or start the app, as a production build when there is one. Confirm first when the host isn't local or clearly staging: personas create accounts and submit junk.
   - Write first success as the user's goal, in your own words.
   - Find how signup emails arrive, and the test card when payment is in test mode.
   - Use browser-use ([references/drivers/browser-use.md](references/drivers/browser-use.md)). When `browser-use --version` fails, ask whether to install it (`uv tool install browser-use`) or use playwright-cli ([references/drivers/playwright.md](references/drivers/playwright.md), `npm install -g @playwright/cli@latest`).
   - `RUN=<project>/.ux-stress-test/<YYYYMMDD-HHMM>`, with `.ux-stress-test/` in `.git/info/exclude`.
2. **Round 1.** Start all five in one message as general-purpose REVIEW agents (impatient, skeptic, mobile, non-native, breaker), with exactly this brief:

```text
You are the <persona> persona in a UX stress test of a web app. Read and follow, in order:
1. <skill-dir>/references/persona-protocol.md
2. <skill-dir>/references/personas/<persona>.md

Run parameters:
- App URL: <url>
- First success: <one sentence>
- Inbox: <how verification emails or magic links arrive, or "not needed">
- Payment: <"stop at any payment wall" | "test mode: use <test card details>">
- Sign-up email: ux-<persona>-r<N>-<unix-time>@example.com
- Browser driver: <skill-dir>/references/drivers/<browser-use | playwright>.md
- Browser session: uxst-<persona>-r<N>
- Output dir: <RUN>/round-<N>/<persona>/
- Skill dir: <skill-dir>
- Round: <N>
```

   Restart one that crashed or wrote no `findings.json`, once.
3. **Rank.** Merge findings with one root cause, and split one with two. Order by how many personas hit it, then severity, then how early it comes. Write `RUN/round-1/issues.md`:

| # | Issue | Hit by | Severity | Where | Root cause | Findings |
| --- | --- | --- | --- | --- | --- | --- |
| UX-01 | Password rule only revealed by a generic error | 4/5: impatient, mobile, non-native, breaker | blocker | /signup | Rule enforced server-side only; error says "Invalid input" | [impatient-r1-02](impatient/02-signup-error.png), [mobile-r1-03](mobile/03-invalid-input.png), … |

   Tag **needs owner** what code can't decide (legal text, prices, brand voice), with what they must supply. Those are never fixed here.
4. **Ask.** Show one outcome line per persona, the table, and its path. Then ask what to fix now, what to open as issues, and what to leave: fix all that code can, only the blockers, nothing, or their own split. Wait, unless the request already said to fix. Record it in a `Decision` column.
5. **Open** the chosen issues, as [references/opening-issues.md](references/opening-issues.md) says.
6. **Fix** the chosen ones on a branch (`ux-stress-test/<YYYYMMDD>` from the default), each root cause once, with the project's components and plain literal copy, and a test for logic. Run the project's checks, restart the app, and replay each fixed blocker's `repro` in a fresh session.
7. **Round 2**, when something was fixed: the same five with new sessions and emails and `Round: 2`, told nothing about the fixes. After its journey, send each persona a follow-up: "Now retest these round-1 findings from `<RUN>/round-1/<persona>/findings.json`, following the protocol's Retest section: <IDs>."
8. **Report** in `RUN/report.md`: outcomes per persona, round 1 → round 2; the table with a status and before and after screenshots; what the owner must supply; what is new, regressions first. **Fixed** needs every persona who reported it to mark it fixed and no round-2 journey to hit it; otherwise **still present**. The rest are **issue opened** or **left**.
9. Close the browser sessions and servers you started.

**Reply:** the outcomes, the counts (fixed, still present, opened, left, new), and the report's path. Ask what to do with anything still present or new.
