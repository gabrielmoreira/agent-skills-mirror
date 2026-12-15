---
name: release-notes-authoring
description: Create or revise release notes that tell users, administrators or customers what a release means for them and what they must do, selecting changes by reader impact and leading with breaking changes, deprecations and required actions. Use for product, service, library and platform releases, including notes tailored to different audiences, and for revisions of draft notes. Not for an exhaustive, terse record of every change by version; use `changelog-authoring`. Not for a full transition plan from one version or platform to another; use `migration-guide-authoring`.
---

# Release notes authoring

Write for two readers: the user or customer who wants to know whether this release changes anything for them and whether they must act, and the administrator who plans and performs the upgrade and must know about breaking changes, deprecations and deadlines before they are surprised by them. The first should understand the release in a minute; the second should be able to schedule the work it requires.

## Establish the brief

Read the request and supplied material before selecting content. Identify the product, the release version and date, the audience (end users, administrators, developers, customers on a particular plan or deployment type), the source of changes (changelog, pull requests, tickets, product specifications), and the channel where the notes will appear. For a revision, identify the draft or published notes being revised and preserve their commitments. If the changelog or equivalent record is inaccessible, request it. Otherwise ask only questions whose answers would materially change the notes, such as which audience they serve or whether a change has shipped.

The user can supply as little as a version and a changelog. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new release notes, substantive rewrite, or focused revision]
Product and release: [version, release date]
Audience: [end users, administrators, developers, plan or deployment type]
Source of changes: [changelog, pull requests, tickets, specifications]
Channel and length, if relevant:
For a revision: [what to change and what to preserve]
```

## Explain the impact

1. **Select by impact on this reader.** Start from the full record of changes and keep only those this audience will notice, benefit from or have to act on. Drop internal refactors, infrastructure work and fixes for problems the audience never saw. Group what remains by what it means for the reader, not by team or component. When several audiences need different notes, write each for its own reader rather than one set that serves none.
2. **Lead with what the reader must do.** Put required actions, breaking changes and security fixes first, before highlights. For each breaking change, state what stops working, who is affected, how to tell whether they are affected, and the migration path. For each deprecation, state what is deprecated, its replacement and the announced removal version or date. Never invent a deadline; if one is indispensable and not yet decided, use a visible placeholder such as `[REMOVAL DATE REQUIRED]`.
3. **Describe changes in the reader's terms.** Explain what the reader can now do, what behaves differently and why it matters to them, using the names they see in the product. Separate what the release makes available from what is enabled by default, and state plan, edition, region or rollout conditions that determine whether a reader actually gets a change. Do not present a staged rollout as generally available.
4. **Keep every claim traceable.** Take each item from the changelog, merged work or an approved specification, never from roadmap intent. Do not claim performance or reliability improvements without a measured basis; if a figure is used, give its conditions. Link to the changelog for the complete list, and to the migration guide, how-to guides or reference for detail.

## Write and revise

- Write in plain, direct language for the stated audience: task-focused for end users, precise about configuration and compatibility for administrators, exact about interfaces for developers. Use short headings in order of urgency, such as action required, breaking changes, deprecations, new features, improvements and fixes, and omit empty sections. Avoid marketing language and internal names. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check each item for ambiguity about the **object, action and consequence**: “Tokens now expire sooner” leaves open which tokens, how soon and what the reader sees; “Personal access tokens created after this release expire after 90 days by default; existing tokens are unaffected” does not. Mark any illustrative scenario as such.
- In a substantive rewrite, preserve accurate items, links and commitments while reselecting and reordering for impact. In a focused revision, change the requested items and any summary, action list or deadline they affect; leave the rest intact. Once notes are published, flag any correction to a required action or deadline visibly rather than silently replacing it.

## Review and deliver

Read the draft once as the user: *Does this release change anything for me, and is there something I must do?* Then read it as the administrator: *What breaks, who is affected, what is the migration path, and by when must it be done?* Resolve gaps in the text. Check every item against the source of changes, every deadline against an approved decision, and remove anything the audience would not notice.

Unless the user specifies another format, return only the complete release notes as Markdown source in one fenced `markdown` block. If the notes contain their own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
