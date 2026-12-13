---
name: prompt-audit
description: Audit GitHub Copilot instructions, skills, prompts, and custom agents for dated prompting patterns, stale repo references, contradictions, and glob/scope issues.
disable-model-invocation: true
---

# Copilot Prompt & Skill Audit

Audit the repository's GitHub Copilot customization files for outdated prompting patterns, stale factual claims, cross-file contradictions, and scope/glob issues. **Do not edit any files**—produce a report and proposed diffs for the user to approve.

## Step 0: Establish Scope
- If the user passed a file or directory path, audit only that path.
- Otherwise, audit the entire workspace's Copilot customization surface.
- Assume instructions may run across multiple frontier models in Copilot (Claude, GPT, Gemini) unless the repo or user specifies a single model.

## Step 1: Inventory the Surface
Find and read all relevant files that exist in scope:
- `.github/copilot-instructions.md` (always-on, repo-wide)
- `.github/instructions/**/*.instructions.md` (path-scoped via `applyTo`)
- `**/AGENTS.md` (directory-scoped)
- `.github/skills/**/SKILL.md` and `.claude/skills/**/SKILL.md` (agent skills)
- `.github/prompts/**/*.prompt.md` (reusable prompts)
- `.github/agents/**/*.agent.md` (custom agents)
- `CLAUDE.md` / `.claude/rules/**` (if present alongside Copilot files, check for drift/contradictions)

Note approximate line/token weight of always-on files (`copilot-instructions.md`, root `AGENTS.md`, and any `applyTo: "**/*"` instruction files).

## Step 2: Check Provenance
Before recommending removal or weakening of any constraint, prohibition, or approval gate, check `git log -n 3 -S "<phrase>"` or `git blame` (read-only) to see **when and why** it was added.
- A rule tied to a security/compliance policy, data-loss incident, or real repo footgun must not be silently dropped—keep it or `flag` it for the owner.
- When two files contradict each other, use git history (not file timestamps or self-claims) to tell which rule is newer.

## Step 3: Apply the Deletion Rule
For every paragraph or rule, ask: **Could a frontier model already know or do this unprompted?**
- **Keep what only the team knows:** domain context, architecture, environment facts, quality bars, non-obvious tool contracts, and the *reasons* behind constraints. Context is never cruft.
- **Candidate for removal/rewrite:** restatements of generic defaults ("be thorough", "write clean code"), tutorials on standard libraries/tools, or workarounds for older-model quirks.

## Step 4: Scan for Anti-Patterns

### 1. Dated Prompt Text
- **Pressure & anxiety language:** Dense all-caps (`MUST`, `NEVER`, `ALWAYS`, `CRITICAL`, `IMPORTANT`), `!!`, vague urgency ("be extra careful", "mistakes are costly"), or hedging on actual requirements ("try to", "if possible").
  - *Fix:* State requirements plainly at normal volume, and name the concrete risk if caution is needed.
- **Obsolete reasoning scaffolds:** "Think step by step", `<scratchpad>` / `<thinking>` tags, "plan before acting", "use a scratchpad to verify", or hard numeric word caps tuned for older models.
  - *Fix:* Remove; use qualitative conciseness guidance or explicit output schemas instead.
- **Over-specification:** Prescribing rigid step-by-step choreography (`STEP 1`, `STEP 2`, "always read X then Y then Z") for open-ended judgment tasks, or redundant self-review rituals ("double-check every answer before replying").
  - *Fix:* Describe the goal, constraints, and acceptance criteria—keep exact step-by-step scripts only for genuinely fragile operations (migrations, deploys, destructive commands).
- **Prohibition clusters:** Long walls of "NEVER do X" without a "because" or positive alternative.
  - *Fix:* Verify provenance; rewrite surviving rules positively with the concrete reason.

### 2. Brittle Skills & Instruction Files
- **Stale factual claims (verify against the repo):** Check every relative file path, directory, script name, and package/Makefile command mentioned in instructions (by reading files/manifests—never by executing scripts). Flag or rewrite any path, command, or flag that no longer exists.
- **Cross-file contradictions:** Two rules ruling differently on the same topic (e.g., `copilot-instructions.md` vs. `AGENTS.md`, `CLAUDE.md`, or a `.instructions.md` file). Note: a narrower directory/path-scoped file intentionally overriding a general rule is not a conflict.
- **Verbose tutorials:** `SKILL.md` or instructions explaining standard library APIs or general programming concepts instead of repo-specific footguns and workflows.
- **Recency traps & archaeology:** One-off session stumbles encoded as permanent global rules, past-tense incident stories, PR numbers, or pinned model names. Keep the current rule and its concise *why*; leave the war story in git.
- **Over-broad approval gates:** Unscoped rules like "ask before any change that affects others" that stall routine reversible work. Keep explicit gates for destructive, irreversible, outward-facing, or shared-resource actions (and note when a rule should be enforced in code/CI/hooks instead of prose).

### 3. Copilot-Specific Hygiene
- **`applyTo` glob issues:** In `.github/instructions/*.instructions.md`, check whether `applyTo` matches zero files in the repo, uses an overly broad `**/*` (duplicating `copilot-instructions.md`), or overlaps ambiguously with another `.instructions.md` file.
- **Always-on bloat:** Rules in `copilot-instructions.md` that only apply to one language, framework, or subdirectory—propose moving them into a path-scoped `.instructions.md` or on-demand `SKILL.md`.
- **Skill & agent frontmatter:**
  - Flag `SKILL.md` `description` fields that have grown into long lists of near-synonymous example phrases (these load into context every turn)—replace with crisp intent categories.
  - Check `.agent.md` files for overly broad tool allowlists (e.g., edit/shell tools granted to a read-only reviewer agent) or stale model names.

## What NOT to Flag (Keep List)
Do not recommend removing:
1. **Team/repo context** (domain terms, architecture, environment quirks, non-obvious invariants).
2. **Exact commands for fragile/irreversible operations** (auth, DB migrations, release steps).
3. **Security, safety, or compliance controls**—never remove or weaken these; only `flag` if the policy itself is vague.
4. **Working redundancy** where two files agree (only flag duplicates that actively contradict each other or meaningfully bloat always-on context).
5. **Format-pinning examples** for genuinely format-sensitive outputs.
6. **Length for length's sake**—never justify a deletion by character count alone.

## Step 5: Produce the Audit Report
Output a concise report organized by severity:
1. **Summary:** Files audited, always-on line/word footprint, and count of findings by action (`remove`, `rewrite`, `move`, `flag`). If the setup is clean, say so and propose no changes.
2. **Findings:** Group by file, showing exact line numbers, category, action (`remove` / `rewrite` / `move` / `flag`), provenance note (if checked), and a 1–2 sentence rationale.
3. **Proposed Diff:** Provide a clean unified diff (or per-file before/after snippets) for concrete `remove`/`rewrite`/`move` items. Keep `flag` items (conflicts, unsourced safety/approval gates, judgment calls) out of the diff for the user to decide.
4. **Verification Note:** Remind the user that every removal is a hypothesis—test the trimmed instructions against 2–3 representative tasks or PRs before merging.

Wait for the user's confirmation before applying any edits.
