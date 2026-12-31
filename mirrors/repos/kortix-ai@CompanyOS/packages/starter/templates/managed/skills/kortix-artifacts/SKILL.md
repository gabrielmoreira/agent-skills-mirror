---
name: kortix-artifacts
description: "Default for briefs, call prep, reports, research, plans, comparisons, decks, spreadsheets and dashboards, and for several variants of one thing in one page; publish, revise or share a doc, an HTML page or a real file (.pptx, .xlsx, .csv, .pdf, .docx) in the Library."
---

<skill name="kortix-artifacts">

<overview>
An artifact is a folder in the workspace's Drive, shared. Its files are ordinary
files (`index.md` for a doc, `index.html` plus its images and scripts for a
page, or a real document: `Deck.pptx` with `Deck.pdf` beside it, `Budget.xlsx`).
The artifact adds a place in the Library, a viewer, downloads, version history
(the Drive history of that folder) and share links. Keep a code change in the
repository.

Before you write one, read `references/design.md` (the page contract and the
design method). For any diagram, read `references/diagrams.md`.
</overview>

<when>
By default, publish an artifact without asking when the result is something the user will read, keep, share,
present or come back to: a brief, call-prep document, research summary, plan, spec, report, comparison, deck,
dashboard or tool. Also make one when an answer would run past about a screen
of structured content (headings, tables, steps).

Answer in chat when the answer is a few sentences, a quick fact, or a short
list. A deck is always a real `.pptx` with its `.pdf` copy, and a spreadsheet a
real `.xlsx` (or `.csv`): build the file, then publish it as a `file` artifact
(`<types>`). When the `kortix-slides` skill is installed, follow it for
decks. A requested PDF or DOCX is a `file` artifact too. Do not create a
duplicate just for the gallery. A code change belongs in the repository, not in
an artifact.

Change the existing artifact when the user asks to revise, extend or fix one.
Never publish a second copy (see `<update>`).
</when>

<variants>
Several variants, options, directions or versions of one thing are **one**
artifact, never one artifact each. It holds for 2 or 20, and in every field:
hero sections, ad copy, sales emails, pricing models, architectures, org plans.
Make it one interactive page (`html`) where the person switches between the
variants, compares them and picks one. Build it as `references/design.md`,
"Variants", says.

- A new round (one more variant, a mix of two) updates the same artifact.
- Publish a second artifact only when the user asks for separate ones, or when
  the results are different things, not variants of one.
- Options the person will edit by hand belong on one canvas, one board each,
  when the `kortix-canvas` skill is installed. That is one artifact too.
- Options that must be real files (three `.pptx` directions) are the exception:
  one `file` artifact each, because a folder holds one entry document.
</variants>

<method>
Two steps, like Claude's Artifacts: write the file, then publish it.

    kortix artifacts publish report.md        # prints the app link

1. Choose doc for editable prose; a `file` for a deck (.pptx + .pdf, built with
   the `presentations` skill) or a spreadsheet (.xlsx with the `xlsx` skill,
   .csv for plain rows); HTML for a dashboard, a tool, a mockup or interaction.
   For HTML or a diagram, read `references/design.md` (and `references/diagrams.md`) first.
2. Write it with verified content (units, dates, the user's terms; unknowns labeled).
   The title is the doc's `# heading` or the page's `<title>`: name it there.
   Publish a page as its folder (`index.html` with its styles, scripts and images), or as one
   self-contained `.html`. Never hand over a bare `.html` file: it opens without its styles.
3. Publish it, then reply with the app link and one short sentence. Do not paste
   the deliverable into chat.
4. To change it, edit the same file and run the same `publish` again: it saves
   into the same artifact, the link stays the same.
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
| `html` | dashboards, mockups, tools | an **HTML** file, or a folder with `index.html` and its assets. Served exactly as written. |
| `file` | decks, spreadsheets, PDFs, Word files | a real **.pptx**, **.xlsx**, **.csv**, **.pdf** or **.docx**, alone or in a folder with its other formats (`Deck.pptx` + `Deck.pdf`). Kortix opens it in its file viewer; people download each format as it is. |

`kortix artifacts types <type>` prints the format rules and a starter.

Every artifact also has a **kind**: the tab it shows under in the Library. A
`file` artifact takes its kind from its entry's extension; pass nothing:

| Kind | For | Type |
|---|---|---|
| `slides` | a slide deck: `.pptx` (its `.pdf` copy beside it) | file |
| `sheet` | a spreadsheet: `.xlsx`, `.csv` | file |
| `pdf` | a PDF on its own | file |
| `doc` | a Markdown doc, or a Word `.docx` | doc, file |
| `page` | a dashboard, a tool, a mockup, any other page (the default for html) | html |

Never build a deck or a spreadsheet as an HTML page: the Library cannot
download it as PowerPoint or Excel. A kind that does not fit (`--kind slides`
on a `.md`, `--kind sheet` on a `.pptx`) fails with `kind_mismatch`.

**file**: the entry is the one document at the top of the folder; a deck's
`.pptx` comes before its `.pdf`, and `--entry <file>` picks another. Two
documents of one format (two `.pptx`) fail with `ambiguous_entry`. Every other
file in the folder is a download. Put only the deliverables in the folder (no
slide HTML, scratch files or metadata).

**doc**: one `# Title`, then headings, paragraphs, **bold**, *italic*,
`code`, links, bulleted, numbered and task lists (`- [ ]`), quotes, code
blocks, tables, ` ```mermaid ` diagrams, images and videos (files in `media/` next to
`index.md`, referenced relatively), `---`. No HTML layout, CSS or scripts.
Need charts or layout? Make an html artifact.
A doc can have tabs: each starts with a line `<!-- kortix:tab "Name" -->`
(a first line `<!-- kortix:tabs show -->` shows them on the page). Keep
every marker line as it is when you edit; write the `# Title` in the first
tab.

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
    kortix artifacts publish ./q3-deck --title "Q3 board deck"     # Q3-board-deck.pptx + .pdf: a deck
    kortix artifacts publish budget.xlsx --title "2027 budget"     # a spreadsheet
    kortix artifacts publish ./dashboard                           # a folder with index.html: a page
    kortix artifacts add /Company/Plans/roadmap                     # shares a file or folder already in Drive

A `.md` file is a doc; a `.pptx`, `.xlsx`, `.csv`, `.pdf` or `.docx` is a file;
an `.html` file or a folder with `index.html` is a page. The command prints the artifact
id, its path in Drive and its app link. Hand it over: the app link (with `show`
where you have it) and one line on what it shows. Never paste the content into the chat.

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
Change the artifact, never publish a second one. Edit the file you published
and run `kortix artifacts publish <file>` again: the same path saves into the
same artifact. It refuses (exit 3, `version_conflict`) when someone saved a
newer version since, for example a person editing the doc: pull it
(`kortix artifacts pull <id> ./work`), merge, and publish `./work/<file>` with
`--id <id> --base-version <entry_version>`. An artifact you did not publish
from this computer works the same way: `pull`, edit, `publish --id`. `--new`
publishes a second artifact on purpose. `kortix artifacts versions <id>` lists every save from the Drive
history; `restore <id> <version-id>` writes one back as a new save.
`kortix artifacts rm <id>` stops sharing; the files stay in Drive.
If the request also asks to share, share the artifact you saved as far as the
user asked: `--with <email>` for named people, `--visibility project` only for
an explicit "everyone in the workspace".
</update>

<quality>
Verified content only; label synthetic examples. Every number has a unit and
date; charts use an honest scale. Decks: one idea per slide, large type, the
`.pptx` and its `.pdf` copy published together. Spreadsheets: one header row,
typed cells (numbers as numbers, dates as dates), formulas where values derive.
Kortix opens a sheet in a light or a dark theme, so a data sheet stays plain: the
table starts at A1; the header row is bold, frozen and filtered; gridlines stay
on; each column fits its content. No fills, font colours, custom row heights or
banded table styles (an Excel Table, when formulas need one, uses
`TableStyleLight1` with row stripes off). Every number column has a number
format (`$#,##0`, `0.0%`, `yyyy-mm-dd`), and each sheet is named for its
content. These rules win over a project skill that asks for coloured headers or
banded rows. Credential and sharing boundaries are in `<publish>`.
</quality>

<commands>
| Command | Does |
|---|---|
| `kortix artifacts types [<type>]` | types; one type's format and starter |
| `kortix artifacts publish <file\|dir> [--title --description --visibility --entry]` | upload and share; a file's kind is its extension's |
| `kortix artifacts add <path> [--title --visibility]` | share a file or folder already in Drive; its `index.md`, `index.html` or one top document stands for the folder |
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
