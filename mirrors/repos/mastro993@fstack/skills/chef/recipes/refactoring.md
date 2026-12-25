# Refactor

Ends with a simpler structure on a branch and proof that behavior held. A bug or missing feature found on the way is a follow-up; the structural change ships first.

- **Pin the behavior first.** A test, snapshot, or old-versus-new comparison runs the code you will touch and records what it does today, committed before any structure moves. A typecheck isn't a pin.
- **Know what gets simpler.** The target earns its place by deleting branches, layers, or impossible states. Use [**design**](../../design/SKILL.md) when it can't be undone or has no precedent in the code.
- **Build** with [**implement**](../../implement/SKILL.md), the pin as its done-check. Deletions go in their own commit before the reshape. After a rename, search strings and docs for the old name too.
- **Drop what didn't pay.** Revert any part that doesn't leave the code easier to read.
- When a user touches what moved, run [**verify**](../../verify/SKILL.md) on the final branch against its base.
- When the user asked for issues, file them with [**create-issues**](../../create-issues/SKILL.md), the pin as an acceptance criterion of each. The run ends there.

**Reply:** the structure that changed, the pin it held against, what got simpler, what was reverted, and the follow-ups.
