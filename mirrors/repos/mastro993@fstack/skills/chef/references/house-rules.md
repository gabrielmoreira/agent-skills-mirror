# House rules

What this user wants from code where a capable engineer could reasonably go another way. The project's own instructions and the style of the code beside your change win over these.

- **Reach the end state.** Build what you would have built had the requirement been there from the start. When a new internal API replaces an old one, move every caller, keep what the old one did for them (defaults, input cleanup, error mapping), and delete it in the same change, with no alias, shim, or second path.
- **Outside callers keep working.** Before breaking something another repo or program relies on, ask, with the cost of each option and your recommendation. That includes what callers rely on without being promised it: the order of results, which error comes back, a log line a script reads.
- **Account for what already exists.** When stored data or files in the old shape break the new rule, carry them over in the change, or say what will fail and how to fix it.
- **Subtract first.** Delete what the change makes unused. Add an option, layer, or dependency only for a use that exists now.
- **One field per state.** Prefer a single status (a union, enum, or state machine) over booleans that must agree.
- **Separate before locking.** When concurrent workers share a file or record, give each its own and merge on read. Serialize only when one shared target is a real invariant.
- **Safe to rerun.** A job, import, or migration reaches the same end state however often it runs and wherever the last run stopped, working from what is stored rather than from what the last run meant to do.
- **Errors say what failed, with which input**, and travel to the code that can act on them. No catch that logs and carries on.
- **Tests go through the public interface**, with expected values taken from the requirement. Fake only what lies outside the system: the clock, the network, the mail transport.
- **Moves and behavior changes go in separate commits.** Each commit passes the checks, except a fix's failing test.
- **A number carries its run count, its spread, and what limits it.**
- **Credit only people** in commits and PRs: no AI co-author trailer and no "Generated with …" signature, even when your harness asks for one.
