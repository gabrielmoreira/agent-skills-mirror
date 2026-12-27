# Settling the language

**Goal:** one vocabulary the user and the code share inside each bounded context.

Run it whenever domain words come up: in step 2 of this skill, or during another workflow's interview, where your questions join its round, follow its question rules, and count against its budget.

1. Collect the terms in play: the user's words, `GLOSSARY.md`'s, the code's, and the docs'.
2. Check each one:
   - **One meaning per context.** A word with two right meanings is evidence of two bounded contexts: note it for the architecture step, and don't qualify the word ("billing customer").
   - **The experts' words.** Operations are domain verbs (`credential.revoke(reason)`, not `updateStatus(3)`), events are past tense (`CredentialRevoked`), and no name comes from a pattern (`Manager`, `Helper`).
   - **Hidden events** behind "when…", "after…", "if that happens…", "notify…": name them.
   - **Implicit concepts** behind a flag, a status code, a cluster of conditionals, or an awkward method name: give them the experts' term.
3. Settle each term from the code and docs when you can. When the user's word differs from the project's, name the project's term and use it from then on. When only the user can say, ask a concrete scenario with realistic names and two to four answers: "Ana returns one item from a shipped order. Is that a *cancellation*, a *return*, or something else?"
4. Draft the entry for each settled term, per [formats.md](formats.md#glossary), with its code name and the words to avoid, for the user to approve before it goes into `GLOSSARY.md`.
