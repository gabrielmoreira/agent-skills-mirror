# 0001. Judge Skillforge by its skills in Copilot

Last verified: 2026-11-29

## Status

Accepted.

## Context

Skillforge writes skills for GitHub Copilot. Anthropic's skill-creator, the obvious benchmark, is built for Claude Code. Earlier comparisons ran each creator's skills on its own host, and sometimes on both hosts ([BENCHMARKS.md](../BENCHMARKS.md#earlier-studies)). That mixed differences between hosts with differences between creators. Several of those runs stopped early on Claude Code problems, and Claude costs were often unknown.

The project's goal is better skills for people who use Copilot. The owner does not plan to use Skillforge with Claude Code.

## Decision

Skillforge is judged by how its skills work in GitHub Copilot. Comparisons with Anthropic's skill-creator let each creator write its drafts its own way: Anthropic's in Claude Code with `/skill-creator`. Then the skills from both creators are used in Copilot, by the same model under the same rules. How skills perform in Claude Code is out of scope.

## Consequences

- The [head-to-head study](../BENCHMARKS.md#head-to-head-in-copilot) uses Copilot's `claude-haiku-5.5` to run both creators' skills, and claims nothing about Claude Code.
- Tuning Skillforge's descriptions so Claude Code loads skills more often is not a goal. The [description-rule trigger study](../BENCHMARKS.md#description-rule-trigger-study) was the last study to try it.
- Claude Code is still needed to write Anthropic's drafts for new comparisons.
