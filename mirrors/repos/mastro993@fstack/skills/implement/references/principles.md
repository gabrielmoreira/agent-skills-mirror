# Principles

The project's own instructions and the style of the code beside your change win over these.

## Every change

- Reach the design you would have built had the requirement been there from the start, in the smallest diff that gets there. Delete what the change makes unused. A type, helper, option, or layer stays only when it removes more than it adds.
- Write it the way the code beside it does. A new pattern replaces the old one everywhere, or it waits. An improvement nobody asked for goes in the reply.
- Make each decision once, where the input arrives, and pass the result down as a plain value.
- Calls written before your change still work: a new parameter is optional and its default keeps today's behavior. Make it required only when a default could be wrong for a caller, and then update every caller.
- Test through the public interface, with expected values from the requirement. Pass the clock, the network, and the mail transport in; don't patch them. Pair each "this never happens" with a case where it does, test behaviors that can meet together, and assert an error's type or code over its text.
- Read a library's installed source or types before you first call it. A check that passes only on a rerun is a finding to report.
- A mistake met a second time becomes a lint, check, or hook that fails on it.
- Each commit passes the checks, except a fix's failing test. Credit only people in commits and PRs: no AI co-author trailer, no "Generated with …".

## By what the work touches

Before you design it, open the files whose line describes this work, in one batch. Often that is one, or none. They say what to check, not what to add: code that already holds needs nothing.

- [state-and-types](principles/state-and-types.md): it adds or changes a status, a type, a cast, or a field or variable that holds state.
- [input-and-errors](principles/input-and-errors.md): it reads new outside input, calls an outside service, adds business logic to a handler, command, or job, or adds or changes an error path or a log line.
- [reruns-and-sharing](principles/reruns-and-sharing.md): it writes data or files that a crash, a retry, or a second worker can meet halfway.
- [replacing-code](principles/replacing-code.md): it replaces, renames, or removes something other code calls.
- [experience](principles/experience.md): it adds or changes a screen, a flow, a command, or an API people use, or the codebase has no precedent for it.
- [long-work](principles/long-work.md): it takes several steps or phases, reads a large area, prints long output, or queues or retries subagents.
