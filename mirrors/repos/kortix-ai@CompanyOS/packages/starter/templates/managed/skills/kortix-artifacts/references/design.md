# Designing an artifact

Read before HTML; skim before a doc. Precedence: user's request, workspace
visual system, then this guide. Load `kortix-design` for general composition;
this file owns artifact-specific rendering and delivery constraints.

## 1. Decide the treatment

| Content | Treatment |
|---|---|
| plan, memo, spec, report, runbook | utilitarian: doc or calm page; no decorative hero |
| dashboard, tracker, calculator | UI: summary before detail; controls and state readable at a glance |
| deck, landing page, game | editorial: subject-specific identity, one strong opening thesis |

Use real content and one detail specific to this subject. Label missing data
and examples. Match the user's terms. Every number needs a unit and date.

## 2. The page contract (html)

Files are served unchanged. Include doctype, UTF-8 charset, viewport, title,
style and body. Gallery/browser title follows SKILL.md naming rules.

- Sandboxed: no cookies or Kortix access. Storage may throw; wrap every
  localStorage/sessionStorage operation and work without it. Store durable
  data in artifact files, not viewer storage.
- Assets use relative paths inside the folder; publish uploads that folder.
- Libraries only for substantial work (charts, slides, highlighting); exact
  pinned CDN versions, script before its caller. Google Fonts need fallback stacks.
- Third-party embeds require a separate content host. Prefer thumbnail links
  or bundled video with controls. No page print/PDF button; doc viewer owns export.
- Forms handle submit with preventDefault; no external action or mailto.
  Build confirmation into the page, not alert/confirm/prompt.
- External links use target="_blank" rel="noopener". Email/phone stay selectable.

## 3. Responsive and theme

Work at ~400px and large desktop; no body horizontal scroll. Keep 16px minimum
outer gutter; rows wrap/stack; text/table/code grid children have min-width:0.
Only tables, code and diagrams may scroll horizontally in their own overflow
box. Images/video: max-width:100%; height:auto. One-screen tools use 100%
html/body height, not 100vh.

Define light colors in :root, dark overrides in prefers-color-scheme with
color-scheme:dark. Components read tokens; body gets an explicit background.
A deliberate single-theme design must explicitly set all backgrounds/colors.

## 4. Fundamentals for every artifact

Before HTML, write :root with 4–6 named colors, fonts for 2+ roles (display,
body, utility as needed), and a layout comment. Derive later choices from it.
In chat describe design in at most one sentence.

- Running text ~65 characters wide; one type scale; balanced headings,
  tracked uppercase labels, tabular numerals for aligned figures.
- Deliberate neutrals; flex/grid gap for groups. Repeated items align edges,
  baselines and padding; column count fits items. Wrap/scroll clipped text.
- Use borders, fills, radius and shadow to encode hierarchy, not on every
  block alike. Big-number tiles only when those numbers are the point.
- Charts share one honest scale for marks/ticks/labels, use theme text,
  keep labels clear/in bounds and SVG fills explicit. Inspect real data once.
- Content visible at rest: no opacity:0/scroll reveal; content-sized hero;
  tools start with real data or clearly labeled examples.
- Number only a real sequence; eyebrows/dividers encode real information.
- Close tags, quote attributes, visible keyboard focus, reduced-motion support,
  stable control ids; check specificity. Canvas replaces decorative SVG paths.

## 5. Copy

Use reader-recognizable names, active voice and precise control/result labels.
Errors state cause and remedy. No dash asides, not-X-but-Y framing,
colon reveals, scare quotes or stock filler.

## 6. Dashboards and tools

Summary precedes detail. State uses shape/text as well as numbers; semantic
status colors are separate from accent. Charts get a faint grid and clear
endpoint; controls look operable.

## Variants

Several variants of one thing are one page (SKILL.md `<variants>`):

- One variant at a time at full size. A slim bar holds a control per variant
  (a short letter or number and a name that says the idea: "B · Task preview"),
  previous and next, and "Compare". Arrow keys switch, except while typing.
- More than 6: a menu or a scrolling row of small previews, never wrapped tabs.
- "Compare" shows them side by side, or as a grid, at one scale with the same
  content; a click opens one. Text variants (copy, emails, plans) compare as
  columns or a table of what differs.
- "Pick" marks one and says so in words. The page cannot reach the chat, so
  show a line to copy ("Go with B, Task preview").
- Say in one line under the bar what each variant bets on. Only the axis under
  test differs; the real content stays the same in all of them.
- Keep each variant's letter and name in later rounds; add new ones at the end.
- Keep shared styles once and scope each variant's own. Draw heavy variants
  (video, 3D, charts) only while they show. The bar stays usable at 400px.

## 7. Editorial pages

Review the token plan against this subject before building. Lead with its
characteristic headline/image/demo. Choose display/body pairing deliberately;
one orchestrated motion at most. Concentrate boldness in one place.
Avoid generated defaults unless requested: cream/serif/terracotta,
black/acid-green, purple-blue gradient, default Inter/Space Grotesk,
emoji section markers, all-centered layout, identical large radii everywhere.

## 8. Docs

One title then answer first; short one-idea paragraphs. Tables for 3+ attribute
comparisons, task lists for next steps, Mermaid fences for diagrams. Media
lives beside index.md under media/ with relative links. No HTML layout/CSS/scripts;
use HTML for charts or layout.

## 9. Check once, then publish

Publish or update existing artifact. `kortix artifacts open <id>` returns a
signed view URL: inspect desktop and phone once and fix in one pass. Without
a browser, fetch it and referenced assets and verify 200. Logic-heavy pages
may run one sample input first. Stop after this check; further polish needs
a user request.
