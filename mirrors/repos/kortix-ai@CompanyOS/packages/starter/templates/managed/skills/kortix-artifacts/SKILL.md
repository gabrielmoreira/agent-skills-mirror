---
name: kortix-artifacts
description: "Default for briefs, call prep, reports, research, plans, comparisons, decks and dashboards; publish, revise or share a doc or HTML artifact."
---

<skill name="kortix-artifacts">

<overview>
An artifact is a folder in the workspace's Drive, shared. Its files are ordinary
files (`index.md` for a doc, `index.html` plus its images and scripts for a
page). The artifact adds a place in the Artifacts gallery, a viewer, version
history (the Drive history of that folder) and share links. Keep a code change
in the repository.

Before you write one, read `references/design.md` (the page contract and the
design method). For any diagram, read `references/diagrams.md`.
</overview>

<when>
By default, publish an artifact without asking when the result is something the user will read, keep, share,
present or come back to: a brief, call-prep document, research summary, plan, spec, report, comparison, deck,
dashboard or tool. Also make one when an answer would run past about a screen
of structured content (headings, tables, steps).

Answer in chat when the answer is a few sentences, a quick fact, or a short
list. An explicit requested format (PDF, DOCX, CSV or plain text) takes precedence;
load `kortix-drives` for file delivery. Do not create a duplicate just for the gallery. A code change belongs in the repository, not in an artifact.

Change the existing artifact when the user asks to revise, extend or fix one.
Never publish a second copy (see `<update>`).
</when>

<method>
1. Choose doc for editable prose; HTML for layout, charts, interaction or slides.
2. Gather verified content with units, dates and the user's terms; label unknowns.
3. Read `references/design.md`. Outline a doc; for HTML write the token plan
   in `:root`, then build. Lead with the answer. For diagrams load `references/diagrams.md`.
4. Name, publish and verify using the sections below and design's “Check once”.
5. Present the real app link with `show(url, title)`, followed by one short
   sentence. Do not paste the full deliverable into chat.
</method>

<naming>
Use the user's name for the thing, or a specific 2–4-word noun phrase
(`Q3 churn report`). Never a bare category or an explanation after a colon,
dash or arrow. A question may be the name when the page answers it.
Pass it with `--title`; put the explanation in the one-sentence `--description`.
The document's heading may say more. Keep the gallery title stable on revisions.
</naming>

<planning>
Plans, proposals and decision records are docs. Include only sections with real
content: title and recommendation first (what, when, cost/risk); problem;
options table (effort, risk, reversibility, what it unblocks); numbered plan
with owners or done-when checks; risks/unknowns and what resolves them;
next steps as `- [ ]` tasks. Add one Mermaid diagram when options differ in
structure. Write for a reader who must decide without another question.
</planning>

<types>
| Type | For | The file |
|---|---|---|
| `doc` | specs, reports, memos, plans | a **Markdown** file (`report.md`). Kortix renders and styles it; people edit it in place and export it as PDF. |
| `html` | decks, dashboards, mockups, tools | an **HTML** file, or a folder with `index.html` and its assets. Served exactly as written. |

`kortix artifacts types <type>` prints the format rules and a starter.

Every artifact also has a **kind**: the tab it shows under in the gallery.
Pass it with `--kind` when you publish an html artifact:

| Kind | For | Type |
|---|---|---|
| `slides` | a slide deck | html |
| `sheet` | a spreadsheet-like table page: rows and columns to sort, filter or read across | html |
| `page` | a dashboard, a tool, a mockup, any other page (the default for html) | html |
| `pdf` | an html artifact whose entry is a PDF (set by the server for a `.pdf` entry) | html |
| `doc` | a doc (always, and only, for a `.md`) | doc |

A kind that does not fit the type (`--kind slides` on a `.md`, `--kind doc` on
html) fails with `kind_mismatch`.

**doc**: one `# Title`, then headings, paragraphs, **bold**, *italic*,
`code`, links, bulleted, numbered and task lists (`- [ ]`), quotes, code
blocks, tables, ` ```mermaid ` diagrams, images and videos (files in `media/` next to
`index.md`, referenced relatively), `---`. No HTML layout, CSS or scripts.
Need charts or layout? Make an html artifact.

**html**: a complete page, served exactly as written: write the `<!doctype>`,
the viewport meta and the `<title>` yourself. It runs sandboxed (no cookies;
storage may throw; no access to Kortix). Its images, data and scripts sit in
the same folder and load by relative path. Load libraries from a CDN at a
pinned version (Chart.js for charts, Reveal.js for decks). It must work from
400 px to a large screen and in light and dark. The full contract is in
`references/design.md`.
</types>

<publish>
Two ways, same result:

    kortix artifacts publish report.md --title "Q3 churn report"   # uploads to your Artifacts folder in Drive
    kortix artifacts publish ./deck --kind slides                   # a folder with index.html: a deck
    kortix artifacts publish ./pipeline --kind sheet                # a spreadsheet-like table page
    kortix artifacts publish ./dashboard --kind page                # a dashboard, a tool, any other page
    kortix artifacts add /Company/Plans/roadmap                     # shares a folder already in Drive (index.md or index.html)

A `.md` file is a doc; anything else is html. The command prints the artifact
id, its path in Drive and its app link. Hand it over with `show` (the app link
as `url`) and one line on what it shows. Never paste the content into the chat.

A new artifact is **private**: the person who runs this session (and you) can
see it. Share it only as far as the user asks. Named people mean `--with`.
Only an explicit "everyone in the workspace" means `--visibility project`; "the
team" or "for review" alone does not: ask who, or share with the people named
in the thread. Only an explicit "public" or "anyone with the link" means
public:

    kortix artifacts share <id> --visibility project        # every workspace member
    kortix artifacts share <id> --with ada@example.com      # chosen people (private)
    kortix artifacts share <id> --visibility public         # anyone with the link

In a private channel, keep the artifact within its members; never use project
or public visibility. Ask before `public`: a public link works without a login. Never publish
secrets, tokens or customer data.
</publish>

<update>
Change the artifact, never publish a second one. Edit its file in Drive, or:

    kortix artifacts pull <id> ./work                       # prints the entry_version
    # edit ./work/<file>
    kortix artifacts publish ./work/<file> --id <id> --base-version <entry_version>

`--base-version` refuses the save (exit 3, `version_conflict`) when someone
saved after you pulled, for example a person editing the doc: pull again,
merge, save. `kortix artifacts versions <id>` lists every save from the Drive
history; `restore <id> <version-id>` writes one back as a new save.
`kortix artifacts rm <id>` stops sharing; the files stay in Drive.
If the request also asks to share, share the artifact you saved as far as the
user asked: `--with <email>` for named people, `--visibility project` only for
an explicit "everyone in the workspace".
</update>

<quality>
Verified content only; label synthetic examples. Every number has a unit and
date; charts use an honest scale. Decks: one idea per slide, large type,
arrow-key navigation. Credential and sharing boundaries are in `<publish>`.
</quality>

<commands>
| Command | Does |
|---|---|
| `kortix artifacts types [<type>]` | types; one type's format and starter |
| `kortix artifacts publish <file\|dir> [--title --description --visibility --kind]` | upload and share; `--kind slides\|sheet\|page` for html |
| `kortix artifacts add <folder> [--title --visibility --kind]` | share a folder already in Drive; its `index.md` or `index.html` stands for the folder, any other lone file is refused (publish it instead) |
| `kortix artifacts publish <file\|dir> --id <id> [--base-version v] [--kind k]` | save new content; `--kind` re-marks what it is |
| `kortix artifacts ls [--mine\|--shared\|--pinned] [--type t] [--search q]` | list |
| `kortix artifacts info <id>` / `open <id>` | details, path, links |
| `kortix artifacts cat <id> [path] [--version v]` / `pull <id> <dir>` | read |
| `kortix artifacts share <id> --visibility … [--with …]` | share |
| `kortix artifacts versions` / `restore` / `rename` / `pin` / `unpin` / `rm` | manage |

Add `--json` for machine-readable output. Permissions (a role's, and for an
agent its `kortix_permissions` in kortix.yaml):

| Permission | Lets you |
|---|---|
| `workspace.artifact.read` | list, open, read versions and files |
| `workspace.artifact.write` | publish, add, save, restore; rename and share your own |
| `workspace.artifact.manage` | rename, share or stop sharing anyone's |
| `workspace.artifact.public` | give an artifact a public link |

Saving also needs write access to the folder in Drive. A refused public link
answers 403 `public_link_forbidden`: keep it private and tell the user.
Never widen the audience as a workaround.
</commands>

</skill>
