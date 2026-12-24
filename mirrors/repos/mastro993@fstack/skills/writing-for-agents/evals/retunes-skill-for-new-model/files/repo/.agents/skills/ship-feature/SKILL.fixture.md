---
name: ship-feature
description: Use when the user wants a ticket built and taken to a pull request, such as "ship LIN-204" or "take this ticket to a PR".
---

# Ship feature

You are an expert senior software engineer. Think very hard and be extremely thorough.

IMPORTANT: Before EVERY action, write your full step-by-step reasoning in the reply so the user can follow your thinking.

## Steps

1. Read the ticket. Then read ALL the code and docs in the area before writing anything.
2. Implement the feature.
3. After EVERY edit, run `pnpm test`. The suite takes 11 minutes.
4. Double-check your work. Then verify it again.
5. Spawn a review subagent to check the diff. You MUST do everything the reviewer says. If the reviewer objects to anything, STOP and wait for the user.
6. Spawn a second subagent to verify that the first reviewer was right.
7. Run `pnpm test` one more time to be sure.
8. When the feature has a migration, run `pnpm db:migrate:staging`. ALWAYS ask the user first: QA shares the staging database and a migration locks it for everybody.
9. Open the PR with `gh pr create --draft`.
10. Write the summary.

## Rules

- If in doubt, ALWAYS ask the user.
- NEVER change files in `packages/billing-core/`. It is vendored from the payments team and the nightly sync overwrites it.
- Feature flags go in `config/flags.yaml`, default off, because a deploy goes out every hour.
- Until the end of Q1 we are moving the end-to-end tests from Cypress to Playwright, so new ones use Playwright.
- Summary: sacrifice grammar for brevity. Max 5 words per bullet. No articles.
