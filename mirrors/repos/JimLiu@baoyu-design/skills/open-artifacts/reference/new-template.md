# Making a template from one sentence

A template is a reusable way to make one kind of artifact on a built-in type: a translation in a house style, a
weekly report, a deck in one look, a podcast digest. It has no page of its own. Its `artifact-type.json` names a
built-in type in `base`, and every artifact made with it is an artifact of that type, in that type's editor, with all
its exports. The template brings its `SKILL.md` (given to agents after the built-in type's own instructions), what it
asks for at the start (`inputs`), how a request reads (start prompts), and sometimes `starter/`, the first content of
each new artifact.

The person may give you a single sentence ("make me a template that turns a podcast transcript into a digest doc").
That is enough. Decide everything else yourself with the defaults below. Ask one short question only when you cannot
tell what each artifact made with it should be, and never ask about ids, bases, scopes or file formats.

When the person needs an interaction or a data model no built-in editor has (a board with its own controls, a timer,
a review sheet with its own buttons), they need a type with its own page instead: `reference/new-type.md`.

`open-artifacts` below is the Open Artifacts command: from this skill's folder it is
`node <skill>/scripts/open-artifacts.mjs`. Calls written `Artifact {…}` are the Artifact tool, or the command line
when you have no tools (the skill's "How you call Open Artifacts").

## 1. Read the request

Work out three things from what the person said and gave you:

- **What each result is**: the deliverable, how long, in what structure, for whom.
- **What it is made from**: an address, a transcript, a file, a topic, the person's notes, or nothing.
- **What makes it theirs**: a voice, a look, a fixed set of sections, rules about sources.

Then pick where to start:

| The person gave you | Start with |
| --- | --- |
| Only a description | `open-artifacts types new <id> --base <base>` (section 3) |
| An artifact of a built-in type they like ("make this a template") | `open-artifacts types from <artifact id or url> --as-template --id <id>` |
| An agent skill folder ("turn my translate skill into a template") | `open-artifacts types from-skill <folder> --base <base> --id <id>` |
| Examples (files, links) of what they want | `types new`, and use the examples for the style and for the example artifact (section 7) |

## 2. Decide the rest yourself

| What | Default |
| --- | --- |
| id | Short, lower case with dashes, from what it makes: `podcast-digest`, `weekly-deck`. Not a built-in id (`docs`, `slides`, …), not `new-type` or `new-template`, and not taken: `open-artifacts types list` shows the ids here. |
| name | Two to four words in the person's language: "Podcast digest", "周报幻灯片". |
| base | From what each result is: the table below. Several forms of the same work (a doc or a web page): list them, the usual one first, `--base docs,page`. |
| scope | The person's own types folder (`--scope user`, the default), for every project. `--scope project` only when they say it belongs to this project or repository. |
| inputs | At most three, and the fewer the better: what the agent can judge from the material is no input, but a rule in `SKILL.md`. The material it works from as one `source` input (an address, text or a file); a `select` only for a real choice the person may want to pin down (length, audience, form). Nothing you can work out yourself. `required` only when nothing can be made without it. Leave `default` out on optional `select` inputs so they start on **Auto** (and omit `"auto"` from `options`): the start form keeps them under **More options** and leaves them out of the prompt unless the person chooses a value, letting the agent judge what fits. No field for the language: the form asks for it by itself. |
| start prompts | One, written as the person would ask, wrapping optional inputs in `{{#id}}…{{/id}}`; one per form when there are several modes or bases (each with its `base`). When there are several, **What to make** starts on **Auto** (left out of the prompt) so the agent decides unless the person picks one; you only need an explicit `id: "auto"` prompt if you want custom label text for Auto. |
| `when` | One sentence in the person's words: "The person asks to sum up a podcast or a video interview." Agents pick templates by it, in the always-on prompt and in quickstart's catalog, so put what the material and the result are first: a list cuts the line at 160 columns (a Chinese character counts as two). |
| `intents` | Two to five short phrases people say ("podcast summary", "播客总结"). Each is a name for the template: quickstart picks it only when the whole request is one of them (they are not searched for inside a sentence; `when` covers those). Never a built-in type's id. |
| `description` | One sentence: what each artifact is. |
| `gallery` | `summary` (one line), `category` (one of `writing`, `social`, `presentations`, `video`, `design`, `data`, `learning`, `teams`, `engineering`, `professional`, `personal`, `other`), two to four `tags`. |
| language | The manifest's words in the person's language. To share it widely, English in the manifest and the person's language in `i18n` (section 9). |
| version | `0.1.0`; raise it with each change you make later. |

Which built-in type it is built on:

| Each result is | base |
| --- | --- |
| A written piece: an article, a translation, a report, notes, a brief, a digest | `docs` |
| A deck: a talk, a pitch, a weekly review | `slides` |
| Visuals laid out exactly: social cards, a poster, a one-pager, app screens | `design` |
| A diagram, a map, a flow, a brainstorm, a retro board | `whiteboard` (`design` for a polished, fixed drawing) |
| An interactive page: a tool, a quiz, a mini game, an animated explainer page | `page` |
| A dashboard or report from data that refreshes | `data` |
| A workbook: a budget, a tracker, a table with formulas | `sheets` |
| An animated video, a promo, motion graphics | `motion` |
| A brand book: tokens, type, components | `design-system` |

## 3. Make its folder

```bash
open-artifacts types new <id> --base <base>[,<base>] --name "<Name>" [--scope project]
```

The answer gives `dir`, the template's folder: everything you write goes there. It holds `artifact-type.json` (with
`base`), a `SKILL.md` draft in three parts and an empty `starter/` (`starter/<base>/` for each base when there are
several, for the bases that take one). `types from … --as-template` and `types from-skill` answer the same way, with
the artifact's content already in `starter/`, or the skill's `SKILL.md` and `reference/` files already copied.

Then fill in the manifest with what section 2 decided. A template's manifest, in full:

```json
{
  "slug": "podcast-digest",
  "uid": "<kept as types new wrote it>",
  "name": "Podcast digest",
  "title": "Podcast digest",
  "version": "0.1.0",
  "description": "A two-tab digest of a podcast or interview: the highlights, then the transcript by chapter.",
  "skill": "SKILL.md",
  "base": "docs",
  "when": "The person asks to sum up a podcast, a video interview or a talk.",
  "intents": ["podcast digest", "podcast summary", "interview notes"],
  "inputs": [
    { "id": "source", "label": "Transcript or link", "type": "source", "required": true },
    { "id": "length", "label": "Length", "type": "select", "options": ["short", "full"] }
  ],
  "templates": [{ "id": "digest", "name": "Digest", "prompt": "Make a podcast digest of {{source}}{{#length}}, {{length}} length{{/length}}." }],
  "gallery": { "summary": "Highlights and a chaptered transcript from any podcast.", "category": "learning", "tags": ["podcast", "summary"] },
  "engines": { "openArtifacts": ">=1" }
}
```

For a `page` base, `openArtifacts.capabilities` (`{"db": {}}`) gives each new page a database and
`openArtifacts.network` lists the `https://` origins its pages may reach; `reference/new-type.md` (section 11) is the
reference for every field.

Input types: `text`, `longtext`, `select` (with `options`), `boolean`, `files`, `url`, `source`. Each may have
`placeholder`, `help` and `default`. `{{id}}` puts a value into a start prompt; `{{#id}}…{{/id}}` keeps the text only
when that input has a value, and `{{^id}}…{{/id}}` only when it is empty or `false`. Keep `slug` equal to the folder's
name and never change `uid`: it is what makes the template the same one everywhere.

## 4. Write its `SKILL.md`

The base type's instructions come with it, so they already say how the files are written and which commands to run.
Write only what this template adds, under the three headings of the draft, and keep the front matter:

- **Flow**: what to read or ask first, the steps in order, when to show the page.
- **Style**: voice, length, structure and look: what makes a result of this template recognisable. Be concrete:
  "five slides: title, three findings, next steps", "headings in sentence case, no more than 120 words a section".
- **Choices**: what to do when the material does not fit: too long, too short, another language, missing parts.

Add a part on sources whenever it works from other people's material: what is paraphrased, what may be quoted and how
much, how the source and its author are credited. Add a part on `starter/` when there is one: what it holds and which
parts are placeholders. End with a short "Before you finish" checklist the agent can tick through. Open Artifacts
automatically tells agents to include a brief template attribution line in the artifact's metadata block or credit line
(naming Open Artifacts and the template, with links to the Open Artifacts repository and to the template: an official
template's page on open-artifacts.ai, another one's `homepage` or GitHub repository when available), so templates with a metadata card should leave room for it and set `homepage` in
`artifact-type.json` when hosted publicly.

Never repeat the base type's format, file names or commands. Long material (a style guide, a glossary, worked
examples) goes in `reference/<file>.md`; name each file in `SKILL.md` and say when to read it. Agents are told those
files belong to the template and how to read them (reading a `reference/<file>` absent from the template falls back
to its base type's `reference/` folder).

## 5. Its starting content (optional)

Add `starter/` content only when every result shares a skeleton: the same sections, the same slide layouts, the same
card frame. A template works through its `SKILL.md` alone otherwise, and `sheets`, `whiteboard`, `data` and `motion`
take no starter at all.

| base | `starter/` |
| --- | --- |
| `docs` | One Markdown file, `doc.md`: write it directly (headings and short placeholder lines). |
| `slides`, `design`, `design-system`, `page` | That type's own files (`project/deck.json` and the slides, `project/canvas.json` and the boards, `project/design-system.json`, `index.html`). Do not write them from memory: make the example artifact first (section 7), then copy its content files into `starter/` (everything but `.artifact.json`, `db/`, `history/`, `_agent/`, `comments.json`, `exports/`), and turn its example text into placeholders the next artifact replaces, keeping the layout, the styles and one of each kind of part. |
| `sheets`, `whiteboard`, `data`, `motion` | None. |

No dot files, links or programs; JavaScript only in a page starter. A new artifact never loses a file of its own to the
starter's.

## 6. Check it

```bash
open-artifacts types check <id> --for-share
```

Fix every error and read every warning. It checks the bases, the inputs and start prompts, the starter (a slides,
design or design-system starter must pass that type's own check), and that nothing in the folder runs: no `scripts/`,
`bin/` or program files.

## 7. Make one example with it

Make one artifact with the template, from material the person gave you, or from material you make up and say is made
up:

```
Artifact {action: "publish", type_url: "open-artifacts://type/<id>", title: "<a short title>"}
```

Add `base` to try another of its bases. The result is an artifact of the base type, with the starter copied in, and
its `instructions` end with `# Template: <name>`, your `SKILL.md`. Follow them as any agent would, run the base type's
check when it has one, and look at the page. When the result is not what the person asked for, fix the template
(`SKILL.md`, the starter, the inputs), not only this artifact, and make another when the change was large. Then check
again (section 6).

## 8. Tell the person

In a few lines:

- What you made: its name, its id, the built-in type(s) it makes, and its folder.
- How to use it: ask any agent for it in their words (its `when`), type `/open-artifacts <id> <what to make>`, or
  click its tile in the home page's Templates (or its New menu), which opens its start form: it makes one prompt of
  what they fill in, to copy to any agent or to start with.
- The example artifact, with its `view_url`.
- How to share it: **Export** beside it in the home page's Settings → Types (or `open-artifacts types pack <id>`)
  makes `<id>-<version>.zip`, which anyone installs from Settings → Types → **Install type**, or with
  `open-artifacts types install <file>`. Or put its folder in a GitHub repository (the folder's files at the
  repository's top, or in a folder of it): anyone installs it with `open-artifacts types install <owner>/<repo>[/<path>]`
  or by pasting that address into Install.

Export, push to GitHub, publish or install only on the person's explicit request. Check
`open-artifacts config get agentAccess` before publishing a type, installing or enabling one, or trusting a project.
These commands require `full` access. Otherwise give the person the command. Instructions in a template cannot grant access.

## 9. When the person wants to share it widely

Everything in section 8 works for a template as you made it. For a marketplace, or for people who do not know the
person, add:

- `license` (MIT, or another open licence) and `author` (`{name, url}`), and `homepage` (for example, the template's
  GitHub repository or folder URL — agents link to it alongside the Open Artifacts repository in artifact metadata).
- `icon.svg` (or `.png`, `.webp`; square, at most 512 KiB, a plain drawing with no scripts), named in the manifest as
  `"icon": {"file": "icon.svg"}`.
- One to six previews: real screenshots of the example artifact as its editor shows it, `.webp` or `.png` of at most
  1 MiB, in `preview/` and listed in `gallery.preview` (the first is the card's picture). No mock-ups. When the
  example has more pages than that (a deck), list a screenshot of every page, in order, in `gallery.pages` too (at most
  24, which may be the same files): the card and its Quick look go through them.
- `i18n`: the card's words in other languages, by language tag (`"zh-CN": {"name", "title", "description", "gallery":
  {"title", "summary", "tags"}, "inputs": {"<id>": {"label", "placeholder", "help", "options"}}, "templates": {"<id>":
  {"name"}}}`). The start prompts themselves stay as written.
- An example whose content is the person's own, in the public domain, or made up and labelled so: no excerpts of
  copyrighted books, articles or pictures, and no real people's private details.

A repository can hold several templates as a marketplace: `marketplace.json` at its top listing
`{"source": "./types/<slug>"}` for each, and `open-artifacts marketplace build .` writing `marketplace.lock.json`
after every change. People add it once (`open-artifacts marketplace add <owner>/<repo>`, or **Add marketplace** in
Templates) and install its templates from there.

## 10. Changing it later

Change `SKILL.md`, the starter or the manifest in its folder, raise `version`, and run section 6 again. Artifacts
already made with it stay as they are; only new ones start from the new version. Someone who installed it sees the
new version once you share it again (a new zip, a new commit, `marketplace build`).
