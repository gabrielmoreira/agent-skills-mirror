# Experience first

When implementation convenience conflicts with the experience of whoever uses the work, choose the experience.

- The user is whoever consumes the work: the end user of a UI, the colleague who imports a library or internal API, the engineer who maintains the code next. Explain impact from their side.
- Justify every feature, control, and option. Ship fewer polished features rather than more rough ones, and make each one serve the core workflow.
- Get the details right: transitions, alignment, spacing, feedback, error states.
- Prototype before committing: a design decision is cheaper in throwaway HTML than in production code. A novel interaction or architecture decision with no precedent in the codebase gets two or three competing prototypes, compared side by side before you commit to one. The same holds for product decisions where the experience depends on feel more than logic. Each prototype answers one decision named before it's built, lives apart from the shipped code (a scratch folder or branch), and is rebuilt properly, never promoted, once the decision is made.
- Data shape first (see data-shape-first.md) sets the order of the work; this principle sets its target.

**Test:** the reply names who uses the work and what got better for them, and for a novel decision, which prototypes were compared and why the chosen one won.
