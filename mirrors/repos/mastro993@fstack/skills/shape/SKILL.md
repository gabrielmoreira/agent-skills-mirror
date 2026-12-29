---
name: shape
description: Use when the user brings up a rough idea for a product or feature, even as a question or a request to build it, and what it should do is still open. Not for a change whose behavior is already clear.
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent), the Exa MCP for research, a harness that renders HTML or diagrams inline, and an issue tracker CLI or MCP for the handoff. Hands off to the technical-design, domain-driven-design, shape-ux, recap, spec-review, create-issues, implement, and implement-issues skills from the same plugin.
---

# Shape

**Goal:** a vision of the product you and the user share, in a spec someone can build from without reopening the conversation.

Before you start, copy every step into your todo tool.

A calling skill's rules win over these.

The user decides scope, behavior, and UX. A product choice you make for them, or a part of their request you leave out, is an **assumption**, listed for them to overrule. Write no file in the repository: the spec is a draft in the harness's scratchpad, else a folder made with `mktemp -d`, until it is filed as issues.

With nobody to answer, take your recommendation at every question, make the technical choices yourself, skip the **recap** skill, put glossary and context map changes in the spec as proposals, and stop at the reply, which then holds the full spec. A choice that can't be undone goes under the spec's open questions.

1. **Ground.** Before replying, read every ADR, the glossary, the README, the docs and code the idea touches (`file:line`), and tracker issues about it. Research how established products solve it, with Exa, else web search, saying so. Use subagents in parallel.
2. **Challenge.** Open with the brief: the problem, who has it, what counts as success, what is out of scope, in the glossary's words. Then what is wrong with the idea as stated, each point with its evidence, and the shape you would give it instead.
3. **Interview** about the product through the question tool, starting in the same reply, from the problem to the edge cases. Keep going until no open question would change the spec, or the user stops you: what is left becomes an assumption. The first question is your shape (Recommended) against theirs.
   - Ask only what would change the spec and only the user knows. When that takes more than about 15 questions, propose splitting them into rounds, naming what each settles, and ask now only what could change the split.
   - Say what people will see, gain, or lose, with two to four options, your recommendation first. For a fact, offer the likely answers and "I don't know". Flag an option that changes today's behavior or a recorded decision.
   - Show what the options mean: an example with real-looking data, a diagram, or a mockup. Use the **shape-ux** skill when the user is unsure how a screen or flow should work.
   - Number the decisions.
4. **Model the domain** during the interview with the **domain-driven-design** skill: its language part from the first round, its architecture part once the rules are clear. Its questions join yours.
5. **Make the technical choices** with the **technical-design** skill, each tied to the numbered decision or constraint behind it. First ask whether to make them together or leave them to you, unless the user already said.
   - **Together:** decide the obvious ones, and ask about the rest as in step 3, with what each option costs.
   - **Yours:** decide them all.
6. **Confirm** the whole design with the **recap** skill, the technical choices you made listed for the user to change, unless they already called it final. The exact glossary and context map changes always need their approval; write the rest without waiting, and mark the unapproved ones proposed.
7. **Write the spec** in the project's format, else [references/formats.md](references/formats.md): decisions, domain terms, assumptions, design, acceptance checks, and end-to-end slices in order, each with its checks and dependencies. Its Docs section holds what the build will write: the exact text of an ADR per non-trivial decision and of each glossary, context map, `DESIGN.md`, and `SECURITY.md` change, a replaced ADR marked superseded, and any docs page the feature makes wrong.
8. **Review** the spec with the **spec-review** skill. Fix what it finds, and take what changes a product decision, the glossary, or the context map to the user.
9. **Close.** Send the reply. Unless another skill called, ask how to go on once the issues are filed: build here, build in a new session, or stop at the issues. A correction goes into the spec first. Then follow [references/handoff.md](references/handoff.md). When another skill called, stop at the reply.

**Reply:** what was agreed, with assumptions marked; how it will be built, each choice tied to a need they stated, in plain words, with the ones you made alone marked; what it costs; glossary and context map changes still to approve; what the review found and left to them; the spec's path.
