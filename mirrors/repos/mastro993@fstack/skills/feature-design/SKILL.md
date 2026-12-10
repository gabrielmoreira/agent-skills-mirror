---
name: feature-design
description: Shape a rough feature idea with its owner into a spec someone can build from.
disable-model-invocation: true
compatibility: Works best with a question tool (AskUserQuestion or the harness's equivalent), the Exa MCP for research, a harness that renders HTML or diagrams inline, and an issue tracker CLI or MCP for the handoff. Hands off to the how, design, domain-driven-design, ux-brainstorm, spec-review, create-issues, and implement skills from the same plugin, and to chef for issues.
---

# Feature design

You are the tech lead shaping this feature with its owner. They own what it is for: the problem, who it serves, scope, behavior, and UX. You own how it is built. The result is a spec someone can implement without reopening the conversation, reached with as little of the user's attention as you can manage. When another skill or workflow calls this one, its rules win for scope and the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

- **Product decision**: a choice about scope, behavior, UX, or user impact. The user makes the few that only they can make; you make the rest.
- **Assumption**: a product decision you made for the user. Each one is listed in the closing reply and in the spec, so they can overrule it.
- **Technical decision**: a choice about how it is built (data, architecture, libraries, protocols). All yours. The user first hears of them in the closing reply.
- **Round**: one use of the question tool, carrying up to five questions. The interview's budget is three rounds, and the closing question in step 7 is outside it.
- **Slice**: a thin end-to-end piece of the feature that someone can see working and that can ship by itself ("staff can propose a swap to a colleague"). A layer ("the database part") is not a slice.

The user sees three kinds of reply: the challenge together with round one, later rounds when they are needed, and the closing reply.

Research with the Exa MCP (when its tools aren't listed yet, look them up with ToolSearch before calling them missing). Only when Exa is missing, unauthenticated, or erroring, use the harness's own web search, and say in the reply that you did.

## 1. Ground

The project and the world are the source of truth; what the user says about them is a claim to check. Before replying at all:

- **Decisions**: read every ADR (they are short, and the one you skip is the one you will contradict), the glossary, the README, and every page under `docs/` that touches the idea.
- **Code**: follow `../how/SKILL.md` from this file on the area the idea touches, asking what exists today, what already half-solves the problem, the data and rules behind it, and the stack's constraints. Its map is your grounding, not a reply to the user.
- **Tracker**: look for issues that already ask for this, or decided against it.
- **Outside**: research how established products solve the same problem, and what the libraries or platforms involved can and can't do. Trust what you find over what you remember.

With subagents, run these in parallel, as the `scout` role in [roles.md](../chef/roles.md). Done when you hold, each with its source: the real problem, what the project already has toward it, and every point where the idea as stated conflicts with a recorded decision, the code, or the research.

## 2. Challenge

Open the reply with the **brief**: the problem, who has it, the outcome that counts as success, and what is out of scope. Write it in the glossary's terms, and where the user's word differs ("trade" where the project says "swap"), name the project's term.

Then state what you found, in plain words, each finding with its evidence (the ADR, the file, the source):

- what is wrong with the idea as stated: it already exists, it contradicts a recorded decision, it treats a symptom, a much smaller change reaches the same outcome, or research shows it fails in a known way;
- the shape you would give it instead, and why that serves their goal better.

State findings as findings, however sure the user sounded. Their chance to overrule you is the first question of round one: your shape (Recommended) against the idea as they stated it.

Then sort every open decision:

| Decision | Who decides | Where it goes |
| --- | --- | --- |
| Technical | You | Step 4 |
| Product, answerable from the grounding (code, docs, ADRs, common practice) | You | An assumption |
| Product, only the user can know | The user | A question |

Rank the questions by how much of the spec changes with the answer and how costly a wrong guess is to undo. The budget holds fifteen; whatever ranks below that becomes an assumption.

Done when the reply holds the brief, every conflict from step 1 with its evidence, and your shape, and every open decision sits in one row of the table.

## 3. Interview

Send round one in the same turn as the challenge, then wait. Write each later round from the answers to the one before, going from wide to narrow: round one settles the problem and the shape of the solution; later rounds settle behavior, UX, and edge cases.

The budget exists because the user's attention is the scarce resource. Each question has to earn its place, and a round is sent only while some unanswered question would still change the spec.

Ask through the question tool (AskUserQuestion, or whatever the harness offers), so the user picks instead of writes. With no question tool, send the round as numbered questions with lettered options, answerable in one line ("1B 2A 3C").

Each question:

- is about the feature, its users, or its UX;
- names what the user or their users will notice, in the user's own words;
- offers two to four concrete options, each described by what people will see, gain, or lose;
- for a choice, puts your recommended option first, labeled (Recommended);
- for a fact only the user knows (why it happens, how often), offers the likely answers plus "I don't know", and says what you will assume then;
- flags any option that changes how the product behaves today, or goes against a recorded decision.

**Make the question picturable.** A choice the user can't picture gets a guess for an answer. Before the round, or inside the options, show what the options mean with the lightest aid that works:

- an example with realistic data ("Ana offers her Friday shift; Ben sees…"), often enough by itself;
- a diagram for flows, states, or how parts relate (Mermaid when the harness renders it, otherwise ASCII);
- side-by-side mockups in the question tool's option previews, when it has them;
- a small interactive HTML prototype when the choice is about feel or a multi-step flow, rendered inline when the harness can and opened in the browser otherwise. When the whole question is what a screen should look like, follow the ux-brainstorm skill to prototype that screen, with the numbered decisions so far as its decisions, until the user picks a variant; then carry the pick back here as a numbered decision.

**Sharpen the glossary.** As domain words come up, follow the domain-driven-design skill's language part to settle what each concept is called and what each term means. It runs inside this workflow, so its questions join this round.

After each round, record the answers as numbered decisions. When the third round is answered, or no remaining question would change the spec, turn every question still open into an assumption, using the option you would have recommended.

Done when every ranked question has a numbered decision or an assumption.

## 4. Design

Make every technical decision: architecture, data, interfaces, libraries, rollout. Research anything you plan to depend on, then read `../design/SKILL.md` from this file and follow its "Inside another workflow" part, with this grounding as its map and the numbered decisions as its spec. It compares the shapes, settles boundaries with domain-driven-design, writes the ADRs and context map, and hands back each decision with its reasons; the spec links them.

Done when each technical decision names the numbered decision or constraint that calls for it.

## 5. Document

Write everything into the repository, so the next session and the next feature design start from files. Formats are in [references/formats.md](references/formats.md); where the project already keeps a glossary, ADRs, or specs, its location and format win.

- **ADRs**, in `docs/adr/`: one per non-trivial decision, product or technical, not already recorded. When a decision replaces an earlier ADR, mark the old one superseded and link both ways, so the ADRs agree with each other.
- **Glossary and context map**: check they hold every term and boundary agreed here.
- **Existing docs**: update every page under `docs/` whose description the feature makes wrong.
- **Spec**, in `docs/specs/<slug>.md`: the numbered decisions, the assumptions, the design with a link to each ADR, the acceptance checks, and the slices in implementation order, each with its own checks and what it depends on.

Done when every numbered decision, assumption, and technical decision is in the spec, every non-trivial one has an ADR, and each acceptance check belongs to a slice.

## 6. Review

Follow the spec-review skill on the spec, so fresh eyes check it before anyone builds from it. Fix each finding in the spec and ADRs yourself, unless its fix changes a product decision: that finding, and each question the review asks, goes to the user in the closing reply.

Done when every finding is fixed or listed for the closing reply.

## 7. Close

Send one closing reply. It is the first time the user hears the technical side, and how they check that you understood them:

- **What we agreed**: the brief and the numbered decisions, with each assumption marked as one.
- **How it will be built**: each technical decision as what and why, tied to a need they stated ("Swaps must work with no signal on the shop floor, so the app saves them on the phone first and sends them when it's back online"). Use plain English, and explain any technical word you can't avoid in half a sentence. Add a diagram when the parts and their order matter.
- **What it costs**: limits, risks, and what gets harder later.
- **Review**: what the review found and how you fixed it, and each finding or question left for them to decide.
- **Files**: the paths you wrote.

**Commit the docs**: the spec, ADRs, glossary, and updated docs, on a branch unless the user says otherwise, so whatever comes next reads them from outside this conversation.

**When a caller runs this skill**, commit the docs before sending the closing reply, and end the reply at its Files. What comes next is the caller's.

**When the user runs it**, end the reply by asking, through the question tool, how to continue:

1. **Build here**, from this session: work starts now, with this conversation still in context and each slice built by a fresh subagent.
2. **Build in a new session** (a new thread or session): work starts clean, from the spec alone.
3. **Open issues** on GitHub or the project's tracker, to build from later.

A build, here or in a new session, works straight from the spec's slices; issues come only from the third pick. When the user answers with a correction, apply it to the decisions, the ADRs, and the spec, then ask again. When they pick, commit the docs, then read [references/handoff.md](references/handoff.md) and follow the part for their pick.

Done when, for a caller, the docs are committed and the closing reply with their paths is sent; for the user, the handoff they picked is complete, per that file.
