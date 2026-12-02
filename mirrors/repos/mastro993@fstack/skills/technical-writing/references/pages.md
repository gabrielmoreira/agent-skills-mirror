# Pages

A page does one job for one reader, so it takes one page type. The type decides what the page holds and what it links out to.

## Page types

Pick the type from what the reader needs at the moment they open the page:

| Type | The reader says | Write it as | Link out for |
| --- | --- | --- | --- |
| Tutorial | "I want to learn." | A lesson with one path that is sure to succeed | Theory and other paths, in an explanation or how-to guide |
| How-to guide | "I need to do X." | Numbered steps toward one goal | Basics and design reasons, in a tutorial or explanation |
| Reference | "I need to look up Y." | Neutral facts, laid out like the code or API they describe | Instructions and opinions, in a how-to guide or explanation |
| Explanation | "I want to understand Z." | A discussion of context, reasons, and trade-offs | Procedures, in a how-to guide |

Common pages map onto the types like this:

- A **runbook** is a how-to guide for an operator under pressure, in the controlled, neutral tone of procedures.
- A **README** is a landing page: one paragraph on what the project is and who it is for, the shortest path to a first success, and links to pages of each type.
- An **RFC or design doc** follows the project's RFC template when it has one. Without one, write it as an explanation (context, options, trade-offs, decision) and give the requirements their own section.

## Structure

Hard rules:

- One page, one type. When a draft holds two types, split it into two pages and link them.
- The first paragraph says what the reader gets or does: the answer, the action, or the outcome.
- One level-1 heading per page, heading levels in sequence, and text under every heading.
- A task heading starts with a bare verb: "Create an instance". A concept heading is a noun phrase: "Instance lifecycle".
- An optional section says so in its heading: "Optional: Customize your alias".

Defaults:

- Make the page skimmable: short sections, headings that name their content, and paragraphs that open with their point.
- Make each section addressable: keep a heading's wording stable once other pages link to it, or give it a fixed anchor.
- Put prerequisites first, in a "Before you begin" section, so each step builds on what came before.
- Keep docs in the repo beside the code they describe, and change them in the same pull request as the code. Draft them while the code is built, so they ship together.
- Lint docs automatically in CI with a prose linter and a readability checker. When the project has neither, suggest adding them in the reply.
