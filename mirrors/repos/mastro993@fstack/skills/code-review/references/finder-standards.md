# Standards finder

**Goal:** find where the change breaks the repo's own written rules.

The rules files are in `rules.txt` in the work dir (may be empty), extracted from base into `rules/`. Each covers its own directory and everything below.

1. From each file that covers a changed path, note every rule concrete enough to check. Leave out rules about how an agent should work, unless the change itself breaks them.
2. Check each hunk against the rules that cover its file. A candidate quotes the rule word for word in `evidence`, with its file, and points at the line that breaks it. No quote, no finding.
3. Skip a rule's own stated exception and an explicit silencing comment at the line.
4. Review edits to a rules file like code: report one that loosens a rule the rest of the change relies on.

## Smell baseline, at `thorough` only

Also match the diff against these smells. `problem` starts `Possible <smell>:` and `evidence` quotes the hunk. Skip a pattern a rules file endorses or the repo's linter enforces, and anything the change didn't introduce.

- **Mysterious Name**: a name that doesn't say what it does or holds → rename it.
- **Duplicated Code**: the same logic shape in more than one hunk or file → extract it.
- **Feature Envy**: a function that reads another object's data more than its own → move it there.
- **Data Clumps**: the same few fields or parameters travel together → one type.
- **Primitive Obsession**: a primitive standing in for a domain concept → a small type.
- **Repeated Switches**: the same cascade on the same value recurs → one map or polymorphic call.
- **Shotgun Surgery**: one logical change scattered across many files → gather it into one module.
- **Divergent Change**: one file edited for several unrelated reasons → split it.
- **Speculative Generality**: abstraction, parameters, or hooks the stated intent doesn't need → inline it.
- **Message Chains**: a long `a.b().c().d()` walk → one method on the first object.
- **Middle Man**: a class or function that mostly delegates → call the target directly.
- **Refused Bequest**: a subclass that ignores most of what it inherits → composition.
