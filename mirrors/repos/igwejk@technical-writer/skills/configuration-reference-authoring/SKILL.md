---
name: configuration-reference-authoring
description: Create or revise a configuration and command reference that gives engineers and administrators the exact setting, syntax, default, allowed values and limits for a specific version, derived from the authoritative source. Use for new reference pages for configuration keys, environment variables, CLI commands and flags, and for substantive rewrites or focused revisions of existing reference. Not for step-by-step instructions to achieve a goal; use `how-to-guide-authoring`. Not for HTTP or library interfaces; use `api-reference-authoring`.
---

# Configuration and command reference authoring

Write for two readers: the engineer who knows what they want to set or run and needs the exact name, syntax, default or limit, and the administrator who must predict how a setting behaves in combination with others, across scopes and through an upgrade. The first should find the entry and trust it without testing; the second should be able to tell which value wins and what will change between versions.

## Establish the brief

Read the request and supplied material before outlining. Identify the product, the exact version or release range documented, the surface (configuration file, environment variables, command-line interface, administrative console), the authoritative sources available and the readers' platform. For a revision, identify the version the existing reference describes and the version it must now describe; do not silently document a newer or older release than the one asked for. If the authoritative source (code, schema, `--help` output, specification) is inaccessible, request it or an accessible copy. Otherwise ask only questions whose answers would materially change the reference.

The user can supply as little as a product and a source. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new reference, substantive rewrite, or focused revision]
Product and surface: [configuration file, environment variables, CLI, console]
Version or release range documented:
Authoritative sources: [code, schema, --help output, specification, existing reference]
Scope, if relevant: [platforms, editions, deployment types, exclusions]
For a revision: [what to change and what to preserve]
```

## Describe the system exactly

1. **Derive every entry from the authoritative source.** Take names, types, defaults, allowed values and limits from code, schemas, `--help` output or the specification, never from memory, examples in blog posts or analogy with similar products. Where sources disagree, prefer the shipped behavior for the documented version and note the discrepancy. If a fact cannot be established, mark the gap visibly, such as `[DEFAULT NOT CONFIRMED]`, rather than filling it with a plausible value.
2. **Give every entry the same structure.** Use parallel fields so readers can scan and compare: name and syntax, type, default, allowed values or range, scope (global, per-project, per-user, per-command), precedence (flag over environment variable over file, or whatever the source defines), whether a restart or reload is required, the version that introduced it, and deprecation or removal status with the replacement. Omit a field only when it cannot apply, and use the same field order everywhere. Order entries the way readers look them up: alphabetically, or by the structure of the file or command tree.
3. **Describe; never instruct.** State what each setting or command does, what its values mean and how it interacts with others. Do not tell the reader which value to choose or walk them through a task; link to the how-to guide or runbook that does. Keep the product's normative language intact: if the source says a value *must* be set, say so; do not promote a common default into a requirement.
4. **Make units, limits and edge cases exact.** State units (bytes or mebibytes, seconds or milliseconds), inclusive or exclusive bounds, case sensitivity, accepted formats, what an empty or unset value means, and what happens when a value is invalid or out of range. Show syntax with a consistent notation for required, optional and repeatable arguments, and define that notation once.
5. **State what the reference covers.** Name the version documented, the platforms or editions it applies to, and any keys, flags or behaviors known to exist but not yet documented. Separate what a setting *can* do from the default behavior a reader will see without changing it.

## Write and revise

- Write in plain, declarative sentences in the present tense. Lead each entry with a one-line description of what it controls. Use tables for compact attributes and short prose for interactions and caveats. Put literal names, values and commands in code formatting. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Make each example a valid, minimal use of the entry, and check it for ambiguity about the **object, action and consequence**: “`--force` overwrites” leaves open what is overwritten; “`--force` overwrites an existing output file without prompting; it does not affect the source file” does not. Label placeholder values, such as `<project-id>`, and never present an illustrative value as a default.
- In a substantive rewrite, preserve verified entries and notes while correcting inaccuracies and restoring parallel structure. In a focused revision, change the requested entries and any entries whose precedence, defaults or deprecation notes they affect; leave the rest intact. When documenting a new version, update since-version and deprecation fields rather than appending notes.

## Review and deliver

Read the draft once as the engineer: *Can I find the entry, copy the syntax and trust the default without testing it?* Then read it as the administrator: *Which value wins when several are set, what are the limits, and what changes in the next version?* Resolve gaps in the text. Check every default, range and since-version against the source, check that entries share one structure, and remove any instruction that belongs in a how-to guide.

Unless the user specifies another format, return only the complete reference as Markdown source in one fenced `markdown` block. If the reference contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
