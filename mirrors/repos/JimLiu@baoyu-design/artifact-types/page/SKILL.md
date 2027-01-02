---
name: page
description: >-
  Make a free page: one complete HTML document you write yourself, kept as index.html in the artifact's folder
  with any files it needs beside it, opened as a live local page the person can use and comment on. The page can
  keep a small shared database, store files people add, hand the viewer a file to save, know who is viewing and
  talk to other open views, through the runtime capabilities you declare with the capabilities argument of
  Artifact publish. Use for a small interactive thing no other type fits: a widget or tool, a calculator, a mini
  game, an explainer page, a poll, checklist or sign-up sheet that remembers what people do on it. Use it too for a
  web page the person gives by URL to translate, rebuild or keep a copy of, carried over with its own markup,
  stylesheets, pictures, SVGs, fonts and scripts. Not for a
  slide deck, a design to iterate on, a dashboard from data, a document, a spreadsheet or a film: those have types
  of their own.
---

# Page

A page artifact is a folder, `<root>`, whose `index.html` is the page: a whole HTML document, written by you. Files
next to it (`app.js`, `style.css`, `images/logo.svg`) are served beside it, by relative URL. Nothing else is needed:
no build step, no framework, no template. Open Artifacts injects its runtime first in the page's `<head>`, so the page
finds `window.openArtifacts` ready when its own scripts run (`window.claude` is the same object, for a page written for
claude.ai, and so is `window.openArtifact`, the name before the rename).

Say "your page" to the person (or the word they use: tool, game, widget), and refer to it by its title, never by ids
or folders.

## Make one

1. **Create it**, declaring what the page will use:

   ```json
   Artifact {"action": "publish", "type_url": "open-artifacts://type/page", "title": "Team lunch poll",
             "capabilities": {"db": true}, "open": "after_first_write"}
   ```

   The result gives the folder (`root`). Until `index.html` exists, the page shows a quiet empty state.

2. **Write `index.html`** (and any files beside it) into `root`, with your own file tools, or with
   `Artifact {"action": "publish", "url": "<url>", "files": {"index.html": "<!doctype html>…"}}`. Open views reload
   when the file changes, and keep their place (see "When the files change"). Start writing soon: a plan of a few
   lines (the idea, the list of parts) is enough, and text, data and code are worked out as you write them.

3. **Give it a `<title>`, and a description after it.** Choose a short, specific title in sentence case ("Team lunch
   poll"), or the person's own name for the thing, as they wrote it. The library shows it until the person renames
   the artifact: keep it when you edit the body (changing it renames the artifact). Right after it
   put `<meta name="description" content="…">`: what the page is, what someone does on it, how it looks, and the
   other names people would search for (its genre, a familiar thing it is like), in two to four plain sentences of
   at most 600 characters. The library's search and `Artifact` `list`'s `query` match it, so a page is found by
   what it does, not only by its title. Anyone who opens the page can read it: name nobody, and nothing the page
   does not show itself, and never anyone's saved data. Whenever you change `index.html`, add it if it is missing
   and fix what your change made untrue.

4. **Look at it before handing over.** When you can look at images, take a picture of the page as it draws:

   ```json
   Artifact {"action": "call", "url": "<url>", "name": "snapshot", "args": {"width": 400, "height": 900, "scheme": "dark"}}
   ```

   The answer's `image` is a PNG path; `width` (320–3840, default 1440), `height` (240–2160, default 900) and `scheme`
   (`light` or `dark`) are optional. With it come `outline`, `problems` and
   `clickable`. Fix every problem it lists; a remote file unreachable from this computer can be fine for the person.
   Other checks (scrolling, clicking, a long page, motion): `reference/checking.md`.

   A page that stores things: read back once (`ArtifactData` `list`); `info` lists files and capabilities. For a **new**
   page, fix what is visibly broken in one pass (focus on the chart for a chart page; run one pure check for a
   calculator), then stop — no loop, no second picture. A page **carried over from an existing web page** follows the
   section-by-section comparison in `reference/from-a-page.md` instead. Tell the person in a line what you checked and
   what you could not.

## From an existing web page

When the person gives a URL (or saved page) to translate, rebuild, copy or edit in part, carry it over: read
`reference/from-a-page.md` before writing anything. Never redraw it, and change only what was asked.

`Design it` below does not apply to such a page: the original's design is the design.

## Design it

Nothing styles a page for you: what you leave undecided shows as a browser default. Before you write `index.html`,
read `reference/design.md`. The short form:

- The person's words first, then a design system or styles already in their project, then your own choices.
- Start from the subject, with its real content. Never placeholder text; examples are marked as examples.
- Put the design at the top of `<style>` as tokens on `:root` (colours, type, spacing), with a dark set under
  `@media (prefers-color-scheme: dark)`, and build every rule from them. Give `body` an explicit background.
- System font stacks, or font files beside the page. It works from about 360px wide and never scrolls sideways.
- Everything is visible when the page has loaded. A tool opens ready to work, with designed loading, empty and
  cannot-save states.
- Quiet by default: one bold idea at most, and only where the request calls for it.

## Send part of it to WeChat

A page can go to the drafts of the person's WeChat Official Account as an article, animated SVG included, when exactly
one element of `index.html` has `data-oa-article`. Read `reference/article.md` before writing such a page.

## Generated media

When the page needs a picture, a spoken line, music, a sound or a clip and the status above lists that kind, make it
with `Artifact {action: "call", url, name: "media", …}` as `reference/capabilities.md`, `media`, says. Only where the
page needs them: they spend the person's quota or account, so `draft` first. Never promise a kind the status doesn't
list. Every picture gets alt text.

## Declare capabilities, then use them

Capabilities are never written in the page. You declare them with the `capabilities` argument of `Artifact`
`publish`, on create or on a later write (a write may carry `capabilities` alone, with no files):

| `capabilities` | Means |
| --- | --- |
| left out | Keep the current declaration. |
| `{}` | Declare none: the page keeps only `artifact` and `permissions`. |
| `{"db": true, "assets": true}` | This is the whole set from now on (it replaces the previous one). |

A value is `true` or an object of options. Open views reload with the new set. The declaration lives in the
artifact's record and its `.artifact.json`; a page cannot change it, not even by replacing its own `index.html`.

In the page, ask for each one with `use`, and handle `null` (not declared, or not available here):

```html
<script>
  (async () => {
    const db = await window.openArtifacts.use('db');
    if (!db) return showOffline();
    const votes = db.collection('votes');
    votes.onSnapshot((snap) => render(snap.docs.map((d) => d.data())));
    document.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      votes.add({ choice: e.target.choice.value, at: Date.now() });
    };
  })();
</script>
```

`reference/capabilities.md` says what each does here and what does not work: read it before using one. In short:

- **Work here:** `db`, `artifact`, `assets`, `downloads`, `comments`, `user`, `room`, `permissions`, `network`,
  `sample`, `mcp` and `media` (asks first; may be `null`). Also `camera`, `microphone` and other devices, used through
  the browser's own calls.
- **Another artifact in the page:** embed it (`embed`, undeclared); never redraw it or write an `iframe`.
- **Comments.** Every page can be commented on without a declaration: keep page content accessible. Declare `comments`
  only when the page itself calls the comments API.
- **`sample`** asks one of the person's model sources to write; **`mcp`** calls tools of the person's connectors,
  declared tool by tool: `{"mcp": {"servers": [{"server": "github", "tools": ["search_issues"]}]}}`. The person allows
  each in a dialog the first call opens, and either may be missing: treat `not_granted` and no source as normal
  outcomes the page shows, and let the page work without them.
- **Only answer with an error here:** `tts` and `paste` (`capability_disabled`): the page must work without them.
- **Anything else** is unknown here: `use()` gives `null`.

## When the files change

Each write reloads the open views. Give scroll boxes and text fields stable `id`s so the page can restore scroll
positions, focus, and the draft and selection in the active text field. Sensitive fields are excluded, and a new
default or a value the page supplies takes precedence. What the page's scripts hold (a game in progress, a form
filled halfway, a chosen tab) is lost unless the page hands it over itself through `window.openArtifacts.hot`:

```html
<script>
  const hot = window.openArtifacts?.hot;
  let state = { level: 1, score: 0 };
  hot?.snapshot(() => state);                      // plain JSON, at most 256 KB
  function start(saved) {
    state = { ...state, ...saved };                // {} on a fresh load
    render();
  }
  hot ? hot.ready(start) : start({});
</script>
```

The rest of `hot` (`from`, `gen`, `signal`, keeping the view with `accept`): `reference/capabilities.md`, `hot`.

**Fields people fill in.** A reload puts back only the active text field. A page with fields to fill in (a form, a
calculator, a sign-up) puts back the rest itself: when you build one, or make more than a small change (adding a field
counts) to one that does not use `hot` yet, give each field an `id` and end the `<body>` with this, as it is:

```html
<script type="module">const h=self.openArtifacts?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>
```

Leave out of its selector (`input,textarea,select`) only the fields for secrets (passwords, card numbers, keys) and
those that save or send as they change, since putting them back would do that again; with none left, add no script,
or remove it. Do the same for fields you add or change later. Reset a form once it is sent. Where script holds the
values, draws the fields or has other state to lose (framework state, steps, added rows, a game), keep that state
yourself with `hot.snapshot` and `hot.ready` in place of this script, never beside it (`ready` takes one `start`), and
without passwords, card numbers or keys.

## Where things go

- `<root>/index.html`: the page. `<root>/<anything>`: files it loads by relative URL.
- Data over about 100 KB is a file of its own next to `index.html` (CSV, or JSON: one array, one record per line)
  that the page loads with `fetch()`: whoever changes the page next reads all of `index.html`.
- `<root>/db/`: the page's database (`db`), one JSON file per document. Read and write it with `ArtifactData`, or
  from the page; do not edit it by hand while the page is open.
- `<root>/_blobs/`: uploads, including what `media` made (how, in `_blobs/media-provenance.json`).
- `<root>/comments.json`: comment threads (`comments`); answer them with `ArtifactComments`. A comment someone
  clicks onto an element says what it is on (`target`): its `id`, else a selector that finds it, its kind, its words
  and its box in page pixels (`space`: the page's width then, `at.file`). Give the elements people will talk about
  (sections, cards, buttons, headings) an `id`, and keep it when you change the page.
- `.artifact.json`, names starting with `.` or `_`, `db/`, `history/` and `comments.json` belong to Open Artifacts:
  never write them yourself.

## Rules for the page

- One self-contained document. Inline your CSS and scripts, or put them in files beside it. Scripts and fonts from a
  CDN may not load: the page runs on its own origin, a site that hosts it loads them only from the CDNs its operator
  allows, and the person may be offline.
- Write a new page's code as plain scripts or modules, neither bundled nor minified: whoever changes the page next
  edits these files. A project that already has a build step keeps it: build it and write the result into the folder.
- The page can replace itself: `(await window.openArtifacts.use('artifact')).publish(html)` writes a new `index.html`, as long
  as nobody changed the page since this view loaded it (otherwise it is refused with `conflict`). Every open view then
  reloads, this one too. `publish({"notes.txt": "…"})` writes other files and leaves the view running.
- `openArtifacts` is a taken global name: a top-level `const`, `let`, `class` or `function openArtifacts` in a classic script is a SyntaxError.
- Keep state that must last or be shared in `db`, not in `localStorage` (which stays in one browser, and can be
  empty or refuse). `localStorage` is for one reader's conveniences (a remembered tab, a draft): wrap it in
  `try`/`catch`, and let the page work without it.
- When you change a page, whatever people saved with the old one has to open in the new one, attached to the same
  things: keep the `db` collections, document shapes, `localStorage` keys and ids, or convert the old ones. A page stays open for hours: stamp a time
  when the thing is saved (unless the person edited the time), never keep the time the page loaded.
- Pages are private to the person until they share them: on their network (guests have no models, connectors or
  devices: end of `reference/capabilities.md`) or on a site (`open-artifacts publish`, the Share panel). Viewers get
  the level of their role; `db` rules decide who writes what. A site that does not run pages refuses it with
  `unsupported`: say so.
- Never make a page that impersonates a real person or organization, or one that collects passwords or payment
  details. A copy of someone else's page stays marked as a copy, with its source named.

## The references

| Read | Before |
|---|---|
| `reference/design.md` | writing any new page, or restyling one |
| `reference/from-a-page.md` | carrying over a web page the person gives |
| `reference/capabilities.md` | using a capability, `hot` or generated media (types: `reference/capabilities.d.ts`) |
| `reference/checking.md` | a check beyond one picture |
| `reference/article.md` | an article for a WeChat Official Account, or sending a page there |
| `reference/diagrams.md` | drawing a flow, an architecture or a comparison in the page |
| `reference/charts.md` | a chart or a number tile |
| `reference/links-and-boards.md` | views a link can open (`#name`), a page that works with a whiteboard, a thumbnail |
