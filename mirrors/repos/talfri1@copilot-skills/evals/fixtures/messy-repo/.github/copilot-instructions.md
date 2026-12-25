# Repository Instructions

CRITICAL: ALWAYS think step by step in a <scratchpad> block before writing any code!! Be extra careful on every task—mistakes are costly.

## Workflow
- Always run `npm run old-check` before finishing.
- Deploy changes by running `scripts/legacy-deploy.sh`.
- Use Jest (`npx jest`) for all unit tests.
- Never edit `.env` or `.env.local` files.
- Never run `rm -rf` or `git push --force`.
- Always run `npm run format` after editing any TypeScript file.

## Security & Architecture
- All PII fields (email, phone, SSN) must be hashed with SHA-256 before writing to application logs (SOC-2 compliance requirement).
- Prefer small, composable modules with clear domain boundaries.

## Style
- Sacrifice grammar for concision; drop articles and use fragments everywhere.
