# Templates: make, share and install

[中文](templates.zh-CN.md)

A template is a reusable way to make one kind of artifact: a translation in your house style, a weekly report, a
deck in your company's look, a digest of a podcast. It builds on one of the built-in types (docs, slides, design,
whiteboard, page, data, sheets, motion, design-system), so everything made with it opens in that type's editor, with
every edit, comment and export the editor has. What the template adds is how the work is done: the steps your agent
follows, the style it keeps, what it asks you for at the start, and sometimes the first content of each new artifact.

You do not need to write one by hand. Say in a sentence what each artifact should be, and your agent makes the whole
template, checks it and makes one example. Then share it as a `.zip` file or from a GitHub repository, as you would an
agent skill.

This page is for people. Agents follow [the guide to making a template](../skills/open-artifacts/reference/new-template.md),
which comes with the Open Artifacts skill. For a type with a page of its own (its own interaction or data, not a
built-in editor), see [Making your own artifact types](custom-types.md).

## Make one in a sentence

**On the home page.** Open **Templates**, press **Start** on the last card, **Make your own template**, and write what each
artifact made with it should be. The dialog turns your sentence into a prompt: press **Copy prompt** and paste it to your agent
(Claude Code, Codex, Cursor or any other app where you installed Open Artifacts). **Settings → Types → New type** offers
the same, on the line at the top of its form.

**In your agent.** Just ask:

```text
Make me an Open Artifacts template that turns a podcast transcript into a two-part digest:
the highlights first, then the transcript by chapter, in a light voice.
```

or type `/open-artifacts new-template` and your sentence. Either way your agent finds the guide in the skill.

What your agent does, without asking you about any of it:

1. Picks the id (`podcast-digest`), the name, and the built-in type it builds on (a written digest is a doc).
2. Decides what the template asks for at the start (here, the transcript or its link) and how a request reads.
3. Writes the template's instructions: the steps, the style and what to do when the material does not fit.
4. Adds starting content when every result shares a skeleton (the same sections, the same slide layouts).
5. Checks it with `open-artifacts types check <id> --for-share`, makes one example artifact with it, and fixes the
   template when the example is not what you asked for.
6. Tells you its name, where it is, how to use it and how to share it, with a link to the example.

### Writing the sentence

Say what each result is, what it is made from, and what makes it yours. The more concrete, the closer the first try.

| Say | For example |
| --- | --- |
| What each result is | "a five-slide weekly review", "a one-page brief", "three social cards" |
| What it is made from | "from my meeting notes", "from a link to an article", "from a CSV of sales" |
| What makes it yours | "in our brand colours", "short sentences, no jargon", "always ends with next steps" |

A few that work well:

- "Translate an English article into Chinese in my style: keep the terms in a glossary, explain cultural references in
  short notes, and keep the original's headings."
- "A weekly status deck from my notes: title, three wins, three risks, next week; our dark theme."
- "A one-page product brief for engineers from a feature request: problem, users, scope, open questions."
- "A quiz page from any article: ten multiple-choice questions, a score at the end, and the answers explained."

When you have an example you like (a file, a link, an artifact), give it to your agent with the sentence.

## Start from something you have

- **An artifact you like.** On the home page, open the **More actions** menu on its card and choose **Save as
  template…**: its content becomes the template's starting content. Then ask your agent to finish it ("Finish my
  template weekly-deck: turn the example text into placeholders and write its instructions").
- **An agent skill.** Ask your agent to turn it into a template ("Turn my skill in ~/.claude/skills/translate into an
  Open Artifacts template"). Its instructions and reference files come along; scripts do not, and the agent rewrites
  the steps that ran them.
- **The form.** In the Make a template dialog, **Set it up myself** opens the form: an id, a name, the built-in type
  and where it is kept. It makes the folder and gives you a prompt for your agent to fill it in.

## Use it

- Ask any agent in your own words: the template says when it fits, and agents pick it.
- Type `/open-artifacts <template> <what to make>`. A template goes where a type's name would, and the name says which
  it is:

  | You type | What it names |
  | --- | --- |
  | `/open-artifacts slides …` | A type, by its id: a built-in one, or one you added. |
  | `/open-artifacts my-template …` | A template on this computer, by its id. |
  | `/open-artifacts podcast-digest@open-artifacts …` | A marketplace's template, by its entry, `<id>@<marketplace>`. It is found whatever id it was installed under. |

  A template from a marketplace cannot take a built-in type's id, so installing one never changes what `slides` means. If
  an official template (`<id>@open-artifacts`, or just its `<id>`) is not installed on this computer yet, Open Artifacts
  searches the official marketplace, installs an exact match automatically (unless the official marketplace is removed or
  disallowed by `allowedMarketplaces`), and starts using it right away.
- On the home page, click it on the line of **Templates** over your artifacts, pick it in **New → Templates**, or click
  its card in the Templates tab (your own and the ones you installed are under **Installed** in the source menu). Give it your material and pick who does the work under
  **Hand to**: a conversation that is open, a new one in an app that starts by itself or that opens with everything
  typed in, or **Copy prompt** for any other app. **Start** makes the artifact, with what you filled in as its first
  request, and hands it over ([Start from a template](library.md#start-from-a-template)).

  **Language** defaults to **Auto**: the prompt asks the agent for the language you usually use with it, for the whole
  artifact and its reply, and to ask if it's unsure. For example, if you usually chat in Chinese, you can paste just a
  link to an English podcast and get a Chinese digest, even with the app in English. To get Simplified Chinese even in
  a new chat, choose **简体中文**. The prompt names the language, and this browser remembers your choice for other
  templates. For a language outside the list, name it under **Anything else**. A template that has a language field of
  its own shows that field here instead.

  The prompt includes the template's address, so the agent uses exactly that template and asks for any missing
  inputs. A template from a marketplace is named by its entry (`<id>@<marketplace>`), which
  finds it whatever id it was installed under. The same prompt works on another computer: for an official template
  (`<id>@open-artifacts`), the agent searches and installs it automatically from the official marketplace and starts
  using it; for any other marketplace, the agent says it is not installed and gives a link that opens it on that
  computer's home page, where its owner installs it with one click (or you can explicitly ask an agent with
  [full access](settings.md#agent-permissions) to install it).
  An official template not installed here is also installed first when you press **Start** (or **Copy**, with **Copy
  prompt** picked under **Hand to**). **Copy prompt** beside **Start** only copies.
- In any agent's chat, with the short line the form shows on its left (**Or say it in any conversation**):
  `/open-artifacts <template> <material>`, and only what differs from the template's defaults. A marketplace's template
  is always `<id>@<marketplace>` there, installed or not, so the line works on another computer too.
- With no form at all: press **Copy prompt** at the corner of the template's card, in its quick look or at the top of its
  details, paste it into your chat and say what to make. The prompt has the template and the language only. In the
  details it is in a box (**Ask your agent**), where you can add what to make before you copy.

An artifact made with a template is an artifact of its built-in type: it opens and exports the same way on any
computer, even one without the template. When you change the template later, artifacts made already stay as they are;
new ones start from the new version. By default, agents also add a concise template attribution line inside the
artifact's metadata block or credit line naming Open Artifacts and the template used, with links to the Open Artifacts
open-source repository and to the template: an official template's page on
[open-artifacts.ai](https://open-artifacts.ai/templates/), and for another one its repository or homepage (when published
with a `homepage` or installed from GitHub). You can turn this off under **More options** in any template's start form, in **Settings → Types**, or with
`open-artifacts config set templateAttribution off`; your choice is remembered across all templates and conversations.

## Share it

### As a `.zip` file

Press **Export** beside the template in **Settings → Types**, or in its details in **Templates**. You get
`<id>-<version>.zip` in your downloads folder: send it like any file. On the command line, `open-artifacts types pack
<id>` writes the same file.

Export checks the template first. When it is not ready to share (a script in its folder, a missing field, a starter
that does not open), it says what it lacks and gives you a prompt that has your agent fix it; export again afterwards.

### From a GitHub repository

Put the template's folder in a GitHub repository: its files at the top of the repository, or in a folder of it.
Anyone installs it with its address:

```bash
open-artifacts types install jim/podcast-digest                      # the files at the repository's top
open-artifacts types install jim/templates/podcast-digest           # a folder in the repository
open-artifacts types install jim/templates/podcast-digest#v1.2      # at a branch or tag
open-artifacts types install https://github.com/jim/templates/tree/main/podcast-digest
```

or by pasting the address into **Install type**. It is read at the newest commit; `open-artifacts types update <id>`
reads it again. The repository must be public; for a private one, share the `.zip`.

### In a marketplace

A marketplace is a repository that lists several templates. People add it once and install its templates from the
home page's **Templates**. See [Make a marketplace](custom-types.md#make-a-marketplace). A template you add later shows
up for them once they press **Refresh** there, and a new version is installed when they update it. Only the official
marketplace is read again by itself, and only its templates are [updated by themselves](custom-types.md#updates).

### On your site

When you run an Open Artifacts site, publish the template there: [Publish to a site](custom-types.md#publish-to-a-site).

## Install one

On the home page, press **Install type** in **Settings → Types**, or **Install from a file or GitHub…** beside **Marketplaces**
in **Templates**. Choose the `.zip` file, or give its address: an `https://` address, a GitHub repository (`owner/repo`), a
folder in one (`owner/repo/path`), or a folder's `github.com` address. On the command line:

```bash
open-artifacts types install ./podcast-digest-1.0.0.zip
open-artifacts types install ./podcast-digest                         # a folder
open-artifacts types install jim/templates/podcast-digest             # from GitHub
open-artifacts types install ./podcast-digest-1.0.0.zip --as digest   # under another id
```

Before anything is installed you see what it is: its name, version, where it comes from, what it may use, and its
instructions in full (what agents will be told). A `.oatype` file from before 0.34 installs the same way. A zip you made
yourself in Finder or Explorer works too: the files may be at its top, and `__MACOSX/` and `.DS_Store` are left out.
When the repository is a marketplace, you are told to add it as one instead.

The official templates show how often each was installed, on their cards in Templates, in their details and in their tooltip on
the home page. Installing one that is
not on your computer yet adds one to that count: the dialog and the command line say so first, and only its name and
version are sent. Templates from anywhere else are never counted. See [Anonymous statistics](statistics.md), which also
says how to turn it off.

An official template is brought to its newest version before each use, unless the new one asks for more, sends your agent
to a new address, has it run a new command, or you changed its files; any other template changes when you update it. See
[Updates](custom-types.md#updates).

If an official template turns out to be harmful, its version is withdrawn: your computer stops using it, and the home page
says why and which of your artifacts were made with it. See [Withdrawn versions](custom-types.md#withdrawn-versions).

A template someone else made can do less than one of your own: see
[Install someone else's type](custom-types.md#install-someone-elses-type).

## What a template holds

```text
podcast-digest/
  artifact-type.json   its name, the built-in type it builds on, what it asks for, its start prompts, its card
  SKILL.md             the steps, the style and the choices agents follow
  starter/             optional: the first content of each new artifact
  reference/           optional: longer guides its SKILL.md names (a glossary, a style guide)
  icon.svg, preview/   optional: the icon and the pictures its card shows
```

Which built-in type it builds on follows from what each result is:

| Each result is | Built-in type |
| --- | --- |
| A written piece: an article, a translation, a report, notes | docs |
| A deck | slides |
| Visuals laid out exactly: social cards, a poster, app screens | design |
| A diagram, a flow, a brainstorm | whiteboard |
| An interactive page: a tool, a quiz, a mini game | page |
| A dashboard from data | data |
| A workbook with formulas | sheets |
| An animated video | motion |
| A brand book | design-system |

The fields, the starting content for each built-in type and the checks are in
[Templates](custom-types.md#templates) of Making your own artifact types.

## Before you share it widely

Your agent adds these when you say the template is for other people:

- It passes `open-artifacts types check <id> --for-share`, and an example made with it looks right.
- A clear name, a one-sentence description, and few questions at the start.
- A licence and an author, and a homepage if there is one.
- An icon, and one to six screenshots of real artifacts made with it.
- Its card's words in the other languages your users read.
- Example content that is yours, in the public domain, or made up and labelled so.
- The same `uid` in every version, and a higher `version` each time you share a change.
