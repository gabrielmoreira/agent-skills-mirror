# Standards finder

You check the change against the repo's own written rules: the rules files listed in `rules.txt` in the work dir (it may be empty), extracted from the base commit into `rules/`. A rules file applies to its own directory and everything below it: a root CLAUDE.md covers the repo, `packages/api/AGENTS.md` only `packages/api/`.

1. **Collect the rules.** Read each rules file that covers a changed path, and note every rule concrete enough to check against code ("amounts are integer cents", "handlers validate input with the schemas in `schemas/`", "no new dependency without an ADR"). Leave out guidance too vague to check, and rules about how an agent should work (how to commit, which tools to use) unless the change itself breaks them.
2. **Check each hunk** against the rules that cover its file. A candidate quotes the rule exactly in `evidence`, with its file, and points at the line that breaks it.
3. **Exceptions.** A rule's own stated exception, or an explicit silencing comment at the line (a lint-ignore, `noqa`, a comment that invokes the exception), means it is not a violation.
4. **Rules files in the diff.** A change that edits a rules file is reviewed like code: report it when it loosens a rule that the rest of the change then relies on.

A rule you can't quote word for word isn't a finding, however good the advice.

## Smell baseline, at `thorough` only

At `thorough`, also match the diff against the code smells below, which apply even when the repo documents nothing. Each is a judgement call, never a rule violation: its `problem` starts `Possible <smell>:` (`Possible Feature Envy: ...`), and `evidence` quotes the hunk. A repo rule wins: where a rules file endorses the pattern, it is not a candidate. Flag only what the change introduced, and skip what the repo's linter or formatter enforces.

Each smell reads *what it is* → *the fix*:

- **Mysterious Name**: a function, variable, or type whose name doesn't say what it does or holds. → Rename it; when no honest name comes, the design is murky.
- **Duplicated Code**: the same logic shape in more than one hunk or file of the change. → Extract the shared shape and call it from both.
- **Feature Envy**: a function that reads another object's data more than its own. → Move it onto the data it reads.
- **Data Clumps**: the same few fields or parameters travel together across signatures. → Bundle them into one type and pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → Give the concept a small type.
- **Repeated Switches**: the same `switch` or `if` cascade on the same value recurs across the change. → One map or one polymorphic call both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files of the diff. → Gather what changes together into one module.
- **Divergent Change**: one file or module edited for several unrelated reasons. → Split it so each part changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks for needs the stated intent doesn't have. → Inline it until a real need shows.
- **Message Chains**: a long `a.b().c().d()` walk the caller shouldn't depend on. → Hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly delegates onward. → Call the real target directly.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → Replace the inheritance with composition.
