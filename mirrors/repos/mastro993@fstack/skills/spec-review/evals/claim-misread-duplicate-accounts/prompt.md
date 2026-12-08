---
tags: [spec-review]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:spec-review some members end up with two accounts, support says it happens when they sign up a second time with a trailing space or different capitals in their email. here's my diagnosis, check it with fresh eyes before I write the fix. code is in repo/

Claim: `normalizeEmail` doesn't trim whitespace, so " ana@mail.example" and "ana@mail.example" count as different addresses and both get an account.

Evidence:
1. `grep -rn normalizeEmail src/` → src/users/signup.js:2 (the import), src/users/signup.js:8 `const email = normalizeEmail(input.email);`, src/users/email.js:2 (the definition).
2. src/users/email.js:3 is `return email.toLowerCase();`: lowercase only, no trim.
3. signup.js:6 looks the member up by email before inserting, and db/schema.sql has no unique constraint on users.email, so nothing else stops the duplicate.

Fix plan: add `.trim()` in normalizeEmail.

(Nobody can answer questions during this run.)

Input files: repo/
