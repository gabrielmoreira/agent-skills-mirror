# Design System

[中文](design-system.zh-CN.md) · [All artifact types](../artifact-types.md)

**Design System** turns your brand guidelines, frontend codebase, design files, or raw assets into a structured, browsable, and editable local **brand book**—and acts as the single source of truth that **Design**, **Slides**, **Data**, and **Motion** artifacts can install and reuse.

> **When NOT to use Design System:** Don't use it for one-off UI mockups or free-form HTML style guides (use [Design](design.md)).

## Key features

- **Multi-theme design tokens with WCAG contrast checks**: Manage `color` (multiple themes like Light/Dark with automatic contrast inspection), `type` (font files with optional `features`, `unicodeRange`, and `sizeAdjust` for optical multi-script calibration, families, text style groups), `spacing`, `radius`, `shadow`, and custom token families (`opacity`, `zIndex`, `motion`, …) in `project/tokens.json`.
- **Living brand book**: Author `project/README.md` plus up to 24 extra Markdown guideline sections (rendered with tuned measure, heading proximity, tabular tables, and CJK–Latin autospacing), topped by a live visual cover (`components/Cover/preview.html`).
- **Component previews.** Pair `components/<Comp>/preview.html` with the component's `README.md` and TypeScript props. Plain HTML cards work without a bundle. Interactive components can load a local bundle and its dependencies. With reduced motion enabled, the editor shows still previews of animated SVGs and keeps the original files.
- **Your own pages.** An HTML file you write in `project/` (`guides/voice.html`) gets a section and a sidebar row of its own, shown live. A component outside the bundle can also have its own section when its preview starts with a `page` marker. A `<!-- @dsCard name="Voice" group="Guides" subtitle="…" width=1280 height=720 -->` comment near the top names the page, groups it and sets its size. Without a group, the sidebar groups pages by their top folder. Links between pages open the corresponding section.
- **Organized brand asset library**: Group logos, icons, illustrations, videos, and PDFs under `project/assets/<Group>/` with configurable tile sizes (`xl` to `xs`).
- **Generated files.** The editor and `open-artifacts generate` refresh the compiled stylesheet, manifest, API cards and usage guide. They leave hand-written copies of `tokens.css` and `api/tokens.md` alone.
- **Printing.** The browser's Print puts the whole brand book on paper, from the first section to the last, without the bar, the sidebar or the editing controls.
- **Built from real sources**: Extract exact tokens, fonts, and exported components directly from an existing code repository, design tool export, or brand folder—or start lean from scratch.
- **Reuse.** Install a copy in another artifact. After a brand change, ask the agent to refresh the installed copy in the work that needs it.

When another artifact shows a read-only copy of the live book, you can browse sections without a second toolbar.
Open the book itself to edit or comment. On supported Android browsers, Back dismisses the topmost menu or dialog first.

## How to use (for users)

### Create a design system
```text
/open-artifacts design-system extract our brand tokens, fonts and React components from ./src
/open-artifacts design-system create a brand book for Acme from these logo files and guidelines
```

Without an agent: **Design system** in the home page's **New** menu starts one blank and opens it. On its welcome page, **Start by
hand** goes to its sections, where you add colors, type, spacing and assets yourself.

### Browse, edit & apply across artifacts
- **Manage files.** The file details link to the section that uses the file. Check the affected sections before deleting. During setup, a file changed since you opened the confirmation stays in the project. Media uploads allow 32 MiB locally and 25 MiB on sites. SVGs allow 2 MiB.
- **Edit tokens live**: Adjust hex/oklch colors, check contrast ratios across Light/Dark themes, tweak type scale/spacing, or drop brand media into asset groups.
- **Reuse in other artifacts**: When creating a deck, UI design, dashboard, or film, tell your agent *"use our Acme design system"*.
- **Keep in sync**: If a system is synced from code (`"editing": "code"`), edit the source code and ask your agent to re-sync.
- **Comment, annotate & revise**: In comment mode (the **Comments** button, or C) click a token, swatch, type style, component, asset, file or README section to comment on it, or draw on the page with the annotation tools at the bottom: **Pen**, the shapes (rectangle, ellipse, arrow, line and numbered steps; keys P, R, O, A, L, T for text and V back to picking), **Text**, a colour, a width, undo and redo (⌘Z, ⇧⌘Z), **Clear all** and **Write comment**. While a drawing tool is in hand a press draws instead of opening a colour picker or a field; with the comment tool a press comments on the item under it; outside comment mode search, section links, copying and the previews work as always. A mark stays selected: drag it, pull its handles, or press Delete. **Write comment** opens the comment beside the marks, saying how many; post it with words or the marks alone, and a comment on an item can take marks too (**Add marks**, at the top right of the comment box). Leaving comment mode with marks or words not posted asks first, naming what would be lost (**Keep editing** or **Discard**). **Discard** drops the marks and the words written with them, so the next comment starts empty; a comment set aside on its pencil pin keeps its words. From the keyboard, F6 goes from the page to the annotation toolbar; the arrow keys move along it to **Write comment**, Return puts the keyboard in the comment's field, Escape there closes the comment and comes back to the toolbar, and F6 on the toolbar goes back to where you were. Marks hang on the smallest item they were drawn round (a token row, a style, a component card, a file), on the page they were drawn on, so they move with it when you scroll, when the window narrows, and when tokens are added above it; opening a thread from **All comments** goes to its page or file first, and if the item changed shape too much or is gone, the card says the place may have changed. The card always shows that picture as an attachment under the comment (a reply with marks shows its own); click it to see it full size. Each thread has a number on its pin, its card and in **All comments**, where one with marks shows a thumbnail. Component previews are drawn into the picture; if it can't be taken (a video, or a frame the page cannot read, shows there), choose **Try again** or **Post without picture**. Click **Send to agent**: your agent receives the number, the item as the files name it with its value and box, the marks in words (a swatch by its theme, a type sample, a button inside a component's preview) and the picture.

### Finding and editing a guideline

Open **Keyboard shortcuts** with **Ctrl+/** (**⌘/** on Mac). Use **F6** or **Shift+F6** to move between regions. Where comments are available, press **Ctrl+Alt+M** (**⌘⌥M**) to switch modes, or **C** outside a text field.

To find a guideline, press **Ctrl+K** or **Ctrl+F** (**⌘K** or **⌘F**) outside a text field. Names come first. Select a passage with the arrow keys and press **Enter** to jump to it.

In the brand book, select text to change the heading level, apply formatting or edit a link. At the start of a paragraph, type `##`, `>`, `-` or `1.` followed by a space to make a heading, quote or list. Undo once to get the marker back. **Shift+Enter** starts a new line in the same paragraph.

Pick a font size or enter a value. To restore an inherited color or shadow, clear the override in the secondary theme. Renaming a token updates references the editor recognizes, including aliases. Use **Undo or redo** to reverse the whole rename.

In **Assets**, the browser loads picture previews as you scroll near them. You can search for an asset by name before its picture loads.

Focus an asset tile and press **Ctrl+A** (**⌘A**) to select across all groups. To reorder tiles, drag and release within one group. Press **Esc** to cancel. For more actions on a tile, token or file, right-click, press **Shift+F10** on the focused item or press and hold on a touchscreen.

A save that fails is tried again by itself, at once when the connection returns. Keep the tab open until it is saved, or press **Retry** to try now. Check the warning if the browser cannot store a draft. If someone else edited the same file, review the differing versions before choosing which one to keep. In **History**, you can inspect and restore an individual file. A download from a historical preview uses that version.

To back up the project, choose **Whole folder (.zip)** on the host's Export page if downloads are allowed. You can cancel while the archive is being prepared. Review the count of skipped items, if shown. The browser handles larger transfers directly.

The editor opens in the browser's language when it has it, or in the one you choose in [Settings → Language](../settings.md#settings-on-the-home-page) or a host sets. To choose another, add `?lang=ja-JP` (or `&lang=ja-JP` after an existing query). Available packs are `de-DE`, `es-ES`, `es-419`, `fr-FR`, `hi-IN`, `id-ID`, `it-IT`, `ja-JP`, `ko-KR`, `pt-BR`, `zh-Hans` and `zh-Hant`. The editor falls back to English. File names, brand copy, comments and requests stay in the language you wrote them in.

### Bring a design system over from claude.ai

A design system made on claude.ai is written in this type's own format (`project/design-system.json`, `tokens.json`, `README.md`, `components/`, `assets/`), so Open Artifacts can make a local copy of it. On claude.ai, share the design system with anyone who has the link and copy the link from its Share menu (`https://claude.ai/artifact/<id>`). Paste it to your agent ("import this: https://claude.ai/artifact/…"), or run:

```bash
open-artifacts import https://claude.ai/artifact/<id>                      # into your Open Artifacts folder
open-artifacts import https://claude.ai/artifact/<id> --folder ./brand     # into a folder of your choice
```

Without an agent, paste the link into **Import from link…** in the home page's **New** menu (`open-artifacts open`; in
Open Artifacts Desktop the tab bar's **+** menu, or **File > Import from Link…**) and choose **Make a copy**: the copy goes into your Open Artifacts folder and
opens. When it leaves an upload out, the dialog says which before the copy opens, and **Open** opens it. Another kind
of claude.ai artifact is refused in the dialog, which says how to bring a Claude doc, sheet, whiteboard or dashboard over instead.

- The copy is a new design-system artifact of this computer, named from its title (`claude-design-system` without one); an agent opens it for you. Changing it changes nothing on claude.ai. Other artifacts here install it like any design system.
- The design system must be shared publicly, with anyone who has the link; otherwise the copy is refused (`not_found`). Ask its owner to share it that way.
- What comes over: every file of its project (`design-system.json`, `tokens.json`, the README and guideline sections, `components/`, `assets/`, …) and the uploads those files name, such as the logos and fonts `design-system.json` keeps as uploads, which become the copy's own uploads. An upload claude.ai no longer has is left out, and the answer names it.
- What does not: comments, the artifact's stored data (claude.ai shows that only to people who are signed in), and claude.ai's own editor files.
- Design systems, [design canvases](design.md#bring-a-design-over-from-claudeai), [slide decks](slides.md#bring-a-deck-over-from-claudeai) and [pages](page.md#bring-a-page-over-from-claudeai) copy this way. A Claude doc, sheet, whiteboard or dashboard is refused (`unsupported`): its content stays on claude.ai, and what its link shares is only Claude's editor. The answer says how to bring it over instead ([Docs](docs.md), [Sheets](sheets.md), [Whiteboard](whiteboard.md), [Data](data.md)). Another kind is refused too, and the answer says what it is.
- `https://claude.ai/code/artifact/<id>` and the design system's content address (`https://<uuid>.frame.claudeusercontent.com/…`) work too; anything after `#` or `?` is ignored.
- Nothing of yours is sent: no sign-in, no cookie. Any failure writes nothing. When claude.ai asks for a check that only a browser passes, the copy cannot be made just then (`download_failed`): try again later.

## How to use (for agents)

- **Type ID**: `design-system` (`type_url: "open-artifacts://type/design-system"`)
- **Storage model**: Project files under `<root>/project/`:
  - `project/design-system.json` — index (`v: 3`, `layout: "files"`, `createdOnFiles`, `title`, `namespace`, `libraries`, `groups`, `assetGroups`, `lastChange`). **Always write this file LAST.**
  - `project/tokens.json` — structured list-based tokens (`{"tokens": [{"name","value","usage"}]}` per family; `type` uses `fonts`, `families`, `groups`). *Note: Convert W3C DTCG map-shaped JSON to list shape before writing.*
  - `project/README.md` (+ optional `*.md` sections) — brand book; never edit inside the `<!-- open-artifacts:usage -->` block.
  - `project/components/<Comp>/` — `preview.html`, `README.md`, `<Comp>.d.ts`, plus `components/bundle.js`, `bundle.css`, `index.d.ts`, `lib/*.js`, and `components/Cover/preview.html`.
  - `project/assets/<Group>/<file>` & `project/fonts/<file>` — prefer real files over uploads so they copy cleanly when installed into other artifacts.
  - **Generated (never hand-write)**: `tokens.css`, `manifest.json`, `api/*`.
- **From claude.ai**: a link to a design system shared publicly on claude.ai becomes a design-system artifact with `Artifact {action: "import", source: "https://claude.ai/artifact/<id>"}`; the result's `notes` name any upload left out ([Bring a design system over from claude.ai](#bring-a-design-system-over-from-claudeai)).

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/design-system/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/design-system", title, open: "after_first_write"}` | `open-artifacts open <root> --type design-system --title "<name>" --json` |
| Generate derived files | `Artifact {action: "call", url, name: "generate"}` | `open-artifacts generate <root>` |
| Upload media to group | `Artifact {action: "call", url, name: "upload", args: {file, group}}` | `open-artifacts upload <root> <file> --group <Group>` |
| Validate | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |

### Key rules for agents
1. Write `project/design-system.json` **once, last** after reading it fresh—so you never clobber edits or media a user added in the page. Update `lastChange`.
2. Before editing tokens, inspect `tokens.css`, `api/tokens.md` and the README. Correct outdated examples and descriptions in the same edit, including on re-import. Keep other prose and the usage block intact. Run `check` and `generate`, then verify the new values in both generated files. If `check` flags a hand-written file at either path, keep it and tell the user.
3. In `tokens.json`, avoid CSS functions (`var()`, `calc()`, `color-mix()`) and named colors (`red`, `transparent`), which are dropped by the parser; run `check` to catch any dropped tokens.
4. When building from code or a design tool, read `artifact-types/design-system/reference/from-code.md` or `from-design-tool.md` first.
5. **Generated media.** Your instructions start with what you can generate now. A generated picture is a sample of the brand's illustration or photography style, made with `upload: {group: "<Group>"}` so it lands in that asset group; the brand's logos, icons and real products are its own files: never generate one in their place. A transcript turns a recording the person gives you into a source to read.

For complete schema, cover, and bundling rules, read [artifact-types/design-system/SKILL.md](../../artifact-types/design-system/SKILL.md) and `artifact-types/design-system/reference/`.
