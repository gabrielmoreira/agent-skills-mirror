# Release briefs, product briefs, the answer set and objections

## Release tiers

Pick the tier first. The tier decides how much copy gets written.

| Tier | When | Kit |
|---|---|---|
| 1. Launch | New product, new core capability or a change that opens a new buyer | Release brief, blog, changelog, email, social, sales note, docs, launch plan |
| 2. Announce | Many users asked for it, or it removes a known objection | Blog, changelog, email to affected users |
| 3. Log | Fixes, small improvements, settings | Changelog only |

The rule: ask "would a buyer who said no last quarter say yes now?" If yes, tier 1. If not, ask "would current users
change how they work?" If yes, tier 2. Otherwise tier 3.

## Release message brief

Finish it before the release goes out. Try the feature yourself. Describe only what someone can actually do or observe.

```
RELEASE: <name>            TIER: 1 | 2 | 3            SHIPS: <date>            CONDITION: <plan, setting or flag it needs>
WHAT CHANGED (one line, in the reader's words):
WHO IT IS FOR: buyer | user | implementer
PROOF: <where it can be seen or tested>
SAY: <2 to 4 sentences, all backed by register rows>
DON'T SAY: <tempting overclaims, each with why>
CHANNELS: changelog | docs <pages> | blog <angle> | social <angle> | sales <note>
```

## Three kinds of brief

1. **Title:** for a product brief, picture why someone would send it to a colleague and name that. For a use
   case brief, name a single trigger and its outcome.
2. **Structure:** the situation; how it is done today; the same work with the product; what each party controls; what
   is recorded or measured; what to settle before starting.
3. **Examples:** invented companies are labelled once as an illustration.
4. **Industry words** belong inside the example, not in the description of who the product is for.
5. Each product statement maps to a register row.

## The changelog entry

- A single plain sentence for each change, describing the new ability.
- No internal ids, ticket numbers or flag names.
- Dated. Shipped with the release it describes.

## The answer set (what AI assistants should say)

| Question people ask AI assistants | The answer you want quoted |
|---|---|
| What is <product>? | <one paragraph that opens with the direct answer; all facts from the register> |
| How do I <job the product does>? | <the general method, with the product as one way to do it> |
| Does <product> work with <tool>? | <yes or no, and how> |

- Publish the facts where assistants read them: the About page, docs, a plain-text summary file for crawlers and
  directory listings.
- When an assistant states a wrong fact, fix it here first, then in the published sources.

## Objection answers (internal, for sales)

| They ask | Answer (true today) | Proof |
|---|---|---|
| <objection> | <short, direct answer> | <register row> |

Rules:

- Never promise how another company's system will behave.
- Never claim a certification you do not hold.
- Never quote a price that is not published or approved.

## The alternatives map (internal only)

- List how buyers solve the problem today: manual work, spreadsheets, a general tool, an agency, a direct competitor.
- For each, write when it is the better choice. Honesty here makes sales answers credible.
- Name other products only in internal notes unless the owner approves a public comparison.
