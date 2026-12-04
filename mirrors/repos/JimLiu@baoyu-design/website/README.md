# Open Artifact website

The public website: a static marketing and documentation site, plus live in-browser demos of every artifact type. It
is not an npm workspace and is not part of the repo's `npm test`. Each half has its own `package.json` and lockfile.

| Path | What it is |
| --- | --- |
| [`site/`](site/README.md) | The static site, EN and zh-CN (`/zh/…`). A plain Node build script renders the pages, and the docs are read from `../docs` at build time. It also produces `/llms.txt`, `/llms-full.txt`, `/llms/<repo path>`, the sitemap, robots.txt and `404.html`. |
| `playground/` | The live demos. The real Shell (`packages/shell`, built with Vite) runs the real prebuilt editors over an in-memory backend, with a scripted simulated agent. The Docs and Sheets demos run the real engines in the page ([`engines/`](playground/engines/README.md)). Each demo's artifact is a showcase folder ([`showcase/`](playground/showcase/README.md)), and each can replay the agent session that makes it. |
| `build.mjs` | Builds both halves into `dist/`: the site at the root and the playground under `playground/`. |
| `scripts/` | `serve.mjs` (a static server that behaves like a host), `check-links.mjs` (internal links and anchors), `verify-home.mjs` (the home page's live stage, in headless Chrome), and `verify.mjs` (the link check, the home page's checks and the playground's browser checks against `dist/`). |

## Prerequisites

- Node.js 22.18 or later, and a full checkout. The site reads `docs/`, `README.md`, skills and package versions, and
  the playground reads its own `showcase/` artifacts and `packages/` sources.
- The repo itself, installed and built: `npm install && npm run build` at the repo root. The playground copies the
  built editors from `dist/server/editors/`, the design runtime from `dist/server/support.js`, and frame-host's client
  from `dist/daemon/frame-host/client/`. It also uses the root `esbuild` to bundle the engines.
- Each half's dependencies: `npm run setup` here (`npm ci` in `site/` and `playground/`). `build.mjs` runs `npm ci` by
  itself in a half that has no `node_modules`.

## Develop

```bash
cd website/site && npm run dev              # http://localhost:4321, rebuilds and reloads on change
cd website/playground && npm run dev        # http://127.0.0.1:5190; landing at /, a demo at /<type>/
cd website/playground && npm run typecheck  # tsc strict over src/, pages.ts, vite.config.ts and the engines
```

The playground's landing page takes the type colors, icons, mark and each demo's one-line description
(`site/src/data/demos.mjs`) from `site/src/` and copies the site's tokens (`playground/src/landing/landing.css`), so it
matches the site. Its language follows the site's `oa-lang` choice, then
the site's `/zh/` pages when they linked here, then the browser. The Shell inside a demo follows the browser's language,
as the product does. Each demo page has a one-line bar above the Shell that says it is a live demo with a simulated
agent, and links to the demo's replay, back to the demos and to the site.

### A demo's replay

`/playground/<type>/?replay=1` first plays the session of an agent asked for that artifact, beside the real page
(`playground/src/replay/`): the person's `/open-artifact <type> …` types itself into a simulated agent session, the
agent's tool calls build the artifact in the editor a step at a time, a comment is left on it and sent to the agent,
and the agent changes the artifact and answers. The page cannot be touched while it plays. “Skip” lands everything at
once, and afterwards it is the usual demo, with the session still showing what the simulated agent does with the
visitor's own comments. Someone who asked their system for less motion gets the finished artifact instead. The script
is the `replay` of the demo's `demos/<type>.demo.json`; [`playground/showcase/README.md`](playground/showcase/README.md)
says how a demo's artifact, agent script and replay are written and checked. `?lang=en|zh` sets the language of the
session's words.

### The home page's live stage

The home page shows the demos themselves: a stage under the hero with a tab per type, each one the demo's own page in a
frame (`/playground/<type>/?embed=1&replay=hold&lang=<en|zh>`; `embed=1` leaves out the demo's hint bar, since the
home page says what it is, and `replay=hold` makes the demo's replay wait for the stage). The replay of the demo on
show plays while enough of the stage is in view, and pauses otherwise; a click on the veil skips it, and “Replay” in
the stage's bar plays it again.
The page's HTML holds only the tabs (plain links to the demos' pages, so they work without JavaScript) and a poster.
`site/src/assets/site.js` makes the frame after the page has loaded and the stage is near the viewport, so the page
never waits for an editor. A narrow window (760px or less) or a data-saving connection loads nothing until someone
presses “Load the live demo”. A loaded demo sits under a veil until someone clicks in, so the wheel stays with the page
while scrolling past; a press outside the stage, Escape, or scrolling away gives it back. The last three demos shown
stay loaded, with what was done in them. “Try it live” on a type card shows that demo in the stage.

Under the stage, a row names the agent apps (`site/src/data/apps.mjs`), and four cards say what sets Open Artifact apart:
any agent harness, files kept on your own disk, people and agents working together, and a site on your own server
(`pillars` in `site/src/i18n.mjs`). The stage's type tabs and the install picker's app tabs are tab strips, like the
app's `TabStrip` (`packages/ui/src/tab-strip.tsx`), in `site.js`: the tab in front stays in the row, the tabs that do
not fit go into a list behind ▾ at its end, and picking one there brings it into the row. Without JavaScript the row
scrolls.

The stage needs the playground on the same origin, so it only shows demos in the combined build
(`node website/build.mjs`, then `npm run serve`). Under `site`'s own dev server there is no `/playground/`.

Every demo opens at `/playground/<type>/`, which is a real HTML page, so deep links work on any static host.
`demo.html?type=<type>` still works too.

## Build

```bash
node website/build.mjs        # or: cd website && npm run build
```

This writes `website/dist/`, about 48 MB in all, with about 41 MB in `playground/`. Most of the playground is the
prebuilt editors and the Sheets engine's `.wasm`. `SITE_BASE` sets the sub-path the whole site is served from (default
`/`), and the playground is built with `PLAYGROUND_BASE=<SITE_BASE>playground/`. Set `SITE_URL`
(`https://example.org`) to get canonical links and `sitemap.xml`. Each half still builds on its own (`npm run build` in
`site/` or `playground/`). The standalone playground uses a relative base, so it works from any path.

```bash
cd website && npm run verify  # check links and anchors, then the home page's stage and every demo in Chrome, against dist/
npm run serve                 # serve dist/ at http://127.0.0.1:4330/
```

## Deploy

openartifact.net is a Cloudflare Worker with static assets (`wrangler.jsonc`). Each release deploys it: pushing a `v*`
tag runs the Publish to npm workflow, whose `website` job (`.github/workflows/website.yml`) builds the tag, runs
`npm run verify` and then `npm run deploy`, with the repository secret `CLOUDFLARE_API_TOKEN`. A push to `main` builds
and checks the site but does not deploy it.

To deploy between releases from a computer signed in to Cloudflare (`npx wrangler login`), build `main` and check it
first:

```bash
SITE_URL=https://openartifact.net node website/build.mjs
cd website && npm run verify && npm run deploy
```

Elsewhere, `website/dist/` is a plain static folder. Publish it as it is.

- **GitHub Pages**: upload `dist/` with `actions/upload-pages-artifact`. It already has `.nojekyll` and `404.html`.
  For a project page, build with `SITE_BASE=/<repo>/`.
- **Cloudflare Pages / Netlify**: set the output directory to `website/dist`. The build writes a `_headers` file that
  caches the content-hashed `assets/` folders (the site's, the playground's, and each editor's) as immutable.
- **Any host**: serve `.wasm` as `application/wasm`, so the Sheets engine compiles while it streams. Cache `assets/`
  files (they are content-hashed) with `Cache-Control: public, max-age=31536000, immutable`, and revalidate HTML.
  Redirect `/folder` to `/folder/`, and serve `404.html` for missing paths.
- **CI** needs a full checkout (not sparse, though shallow is fine), Node 22.18 or later, then `npm ci && npm run
  build` at the repo root, then `node website/build.mjs`. The build reads files from all over the repo, and the
  playground's seed step lists the demo artifacts' files with `git ls-files` (it falls back to walking the folder).
