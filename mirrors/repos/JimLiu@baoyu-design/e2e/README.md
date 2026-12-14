# End-to-end tests

These tests drive the built artifact types (`artifact-types/design`, `artifact-types/design-system`) the way an agent and a person use them. The agent runs `node scripts/cli.mjs …`, and the person works in the editor page in Chrome. Each type folder is copied to a temporary folder first, outside this repository, so nothing resolves from its `node_modules`.

```bash
npm run build
```

```bash
npm run e2e
```

Options:

| Option | What it does |
| --- | --- |
| `--only design,design-system` | Run some suites only (file names in `e2e/` without `.test.mjs`). A suite run in parts brings its parts (`design` brings `design-2` and `design-3`). |
| `--concurrency 4` | Run that many suites at once (`E2E_CONCURRENCY`). The default is half the cores, at least 2 and at most 8. |
| `--no-browser` | Skip the Chrome checks (`E2E_BROWSER=0`). |
| `--keep` | Keep the temporary folders and print their paths (`E2E_KEEP=1`). |
| `--dir <path>` | Test another copy of `artifact-types/` (`E2E_DIR`). |

The Cloudflare suites (`cloudflare*.test.mjs`) run the Workers of `deploy/cloudflare` under `wrangler dev`, so they need that folder's own dependencies too:

```bash
cd deploy/cloudflare && npm ci
```

Without them each Cloudflare suite skips itself, and says why. A suite that skips itself (no Chrome, not built, `deploy/cloudflare` not installed) counts no case at all in the totals `node:test` prints, not even as skipped, so after the totals `run.mjs` names every one again with its reason (`# e2e: not run, skipped with the reason:`). A run that ends green with suites listed there did not run them.

The Cloudflare suites can run at once, with each other and with the rest. Each starts its `wrangler dev` on a free port with `startWrangler` (`lib/cloudflare.mjs`), which starts it again when another start took one of its inner ports (workerd's sockets, which wrangler finds free and binds a moment later): with four or more of them starting together, most runs have a start or two that lose one, and the run prints `# wrangler dev lost a port to another start` for each. The rooms suite (`cloudflare.test.mjs`) used to start its own wrangler without that, waited out its minute on one that had stopped, and failed with `wrangler dev did not start` whenever it was the start that lost.

`e2e/sea/sea.test.mjs` is not one of these suites: `npm run test:sea` builds the single executable and runs it with no `node` on `PATH` (the daemon, a static and a server type's artifact, `harness --stdio` and `doctor`). It needs an official Node.js build of 25.5 or later (`OPEN_ARTIFACTS_SEA_NODE`), and `npm run build` and `node scripts/build-skill.mjs` first; otherwise it is skipped and says why.

Chrome is found in its usual places, or set `E2E_CHROME` to its path. `E2E_HEADFUL=1` shows the window. Nothing has to be installed: the tests use `node:test`, and Chrome is driven over the DevTools protocol with Node's own WebSocket.

Each test file runs its own server, with its own `OPEN_ARTIFACTS_TYPE_SERVER_HOME` and `HOME`. It never meets the server you use yourself, or another test file's server.

Several test files run at once (`--concurrency`), each in a process of its own. The longest suites start first (the `SLOW` list in `run.mjs`), so none of them starts last and runs on alone while the others are done; the rest follow by name. `run.mjs` starts the files with `run()` from `node:test`, not `node --test`, which sorts them by name. A full run took about 23 minutes two suites at a time; with the design suite in parts, about 6 eight at a time (on 18 cores). The design suite, the longest by far, runs its cases in Chrome in three parts side by side: `design.test.mjs` runs the shared main path and a third of them, and `design-2.test.mjs` and `design-3.test.mjs` import it as `design.test.mjs?part=2` and `?part=3`, each with a server of its own (`spec.part` in `lib/editor.mjs`). The cases are dealt out in turn, so each one makes and opens the artifact it needs. When you add a suite that takes a minute or more, put it in `SLOW`.

`run.mjs` points `OPEN_ARTIFACTS_HOME_WORKSPACE` at a temporary folder (unless you set it): an artifact a suite makes without naming a folder, from a session of an app without a profile, goes under the person's Open Artifacts folder, and that must never be your real `~/OpenArtifacts`. It points `OPEN_ARTIFACTS_APP_HOME` at an empty one the same way: the folder `~/` stands for in a profile's `nudge` and `start`, so a suite's daemon never offers or starts a session in an agent app running on your machine (Antigravity). It sets `OPEN_ARTIFACTS_PASEO` and `OPEN_ARTIFACTS_ORCA` to `off` (unless you set them), so it does not look for Paseo's or Orca's command line either; a suite that needs one points the variable at a stand-in.

When Chrome stops a frame's renderer (Chrome shows the frame as gone and the page around it carries on), the harness says so: the page gets a `renderer crashed: <frame>` problem, and a `waitFor` that times out or an `inFrame` that finds no framed page fails with that line, not with a plain timeout. Nothing is retried. Chrome keeps the crash's minidump in its own Crashpad folder (`~/Library/Application Support/Google/Chrome/Crashpad/completed` on a Mac).

The harness asks its questions (`waitFor`, `evaluateAll`, `load`'s `ready`) in a tab's page and frames only, never in a worker: workers are attached so their errors and exits are seen, and that is all. Chrome 157 stops the renderer when `location` is read in a module worker whose script has not all arrived, and the suites' questions start with `location.hostname…`. That was the `renderer crashed: iframe …/whiteboard/…` the Cloudflare suites showed on about one first load in four (the whiteboard starts its `whiteboard-looks` worker while the test waits for the board). `browser-lib.test.mjs` holds the case.

The real mouse (`page.click`, `clickTimes`, `rightClick`, `hover`, `dragMouse`, `dragDrop`) presses over a frame of another origin (the artifact's frame: another site, so another process) only once the tab has drawn what its page holds: two animation frames of the top page with the element under the point holding still, and a moment for a tab just brought to the front to show. It then presses where that element is by then. Chrome sends a mouse event to such a frame by the regions of the last frame the tab drew, not by the document. Pressed at once, a Shell dialog or menu just added over the artifact's frame let the press through to the frame under it, and a tab just brought to the front could miss its frame: about one press in fifteen, more on a busy machine. That was the "timed out waiting for the page to start a run" of the sample suites (the press on the page, or on "Allow this page", went elsewhere, and the cases after it failed in turn) and the "cover never went" of `host-refresh` (its press on Refresh went to the board). A person presses only on what has been drawn. Anywhere else, and in a tab with no frame in a process of its own, the mouse presses at once: Chrome hit-tests the document as it is, and a wait would only let what the case measured move before the press. Waiting before every press did that in the docs comment cases (a card still sliding into place took the press meant for its Reply box). `browser-lib.test.mjs` holds the cases.

`cloudflare.test.mjs` seeds its rooms from fixture folders in `test-artifacts/` and compares a room's files with the folder's. Both sides leave out what git does not keep there: the folder's `.gitignore` and the machine-local state it names (`_agent/`, `history/`, `.artifact*`, `.sharing.json`, `*.log`, `*.tmp`, `.DS_Store`), which opening a fixture on your computer leaves behind. A local run so seeds what CI seeds (`packages/host-cloudflare/test/room-node.test.ts` does the same).

`lib/fake-share-server.mjs` is a fake of the share service behind `open-artifacts share` and the Share panel's
"Anyone with the link" (on `127.0.0.1`, with `approve` for a sign-in, `failNext` to make one request fail, `holdUploads` to keep an upload
under way, `takeDown` for a share the service removes, keeping its live revision's files aside, and `restore` for one it
brings back: `pending` without its files, or with `{ kept: true }` `live` again on the same revision). It serves the copy links too
(`/a/<id>/copy`, `/a/<id>/copy.json`), each live revision's files from a content origin of its own on `127.0.0.1`, and
lists the requests made there (`contentRequests`). The daemon's unit tests, `shell-web-share.test.mjs`,
`share-copy.test.mjs`, `share-restore.test.mjs` and `library-import-link.test.mjs` use it. Nothing calls the real service.
A test can give it a discovery document to serve (`discovery`, as a site that says what it offers) and the
`capabilities` its `/api/v1/me` sends (`setCapabilities` changes them later: a plan that changed); by default it has
neither, as the share service today. It keeps where a snapshot's page redirects (`live_url`, set with a `PATCH` when a
snapshot is turned into a live artifact); `liveUrl: false` makes it a service from before that field (a `PATCH` with it
is 400 `invalid_request`).

`lib/fake-claude-server.mjs` is a fake of claude.ai's shared artifacts, what `open-artifacts import` reads to copy a
design canvas, a slide deck, a design system or a page shared there (on `127.0.0.1`). `add` serves an artifact: its page
(`/artifact/<id>`) names a content origin of its own on `127.0.0.1`, whose `/_f/current/` redirects to the live version
(or answers `current`'s status: 403 for one not shared publicly), whose `/_f/<ver>/_files.json` lists Claude's editor
files beside the `project/` ones, each with its size, sha256 and media type (`narrowed: true`, as claude.ai lists
them), and which serves each file and each upload (`/_blob/<id>`, 404 for one it does not have). As claude.ai does, it
serves every HTML file with a runtime block (`CLAUDE_RUNTIME`) right after its `<head>`, or at its very start when it
has none (a slide), which the listing does not count. With `document`, it is a page of one file: `_files.json` refuses (403) and `/_f/<ver>/` serves the document as
`text/html`. It lists every request, and whether it carried a token or a cookie (`requests`). `claude-import.test.mjs`
and `library-import-link.test.mjs` use it. Nothing calls claude.ai.

`lib/fake-agent-apps.mjs` stands in for the plugin commands of Claude Code, Codex, GitHub Copilot CLI, Grok Build,
WorkBuddy (the command line inside the app: it runs only with `CODEBUDDY_FORCE_LITE_WB_BUNDLE=1` and
`CODEBUDDY_CONFIG_DIR`, and writes its files in that folder), Hermes Agent, Pi, OMP, OpenCode, Devin, Orca, DeepSeek Harness
(the app's `dsh`, and npm's as `dsh-cli`: it refuses the desktop profile and needs a `pnpm` on PATH) and Kimi Work
(its `kimi-daimon`: it runs only with `DAIMON_BUNDLE_NODE_BIN` or `--node`, and registers a folder in the Personal
market of the share folder it is given; `clickKimiInstall` stands in for the person's click on + or Update), and for
`node` rendering a skill and `ps`, for the unit tests: each writes its registry under the home folder it is given, in
the shapes and with the exit codes the real ones have (`packages/daemon/test/fixtures/agent-apps/`; OMP's from its
source, OpenCode's as measured with 2.5.1 (its `FAKE_OPENCODE_VERSION` says another; below 2 it has no `plugin`), Devin's and WorkBuddy's sign-in refusals as measured, Orca's `--json` answers and its approval as its command
line has them). `lib/fake-agent-bin.mjs` runs it as a program and appends its argv to `$FAKE_AGENT_LOG`.
`agents.test.mjs` puts a `claude`, `codex`, `copilot` and `grok` script running it on PATH (and `hermes`, `pi`, `omp`,
`devin`, an `opencode` (version 1 first, then 2), and on macOS fake `Orca.app` and `DeepSeek Harness.app`, in (i); a `workbuddy` script named by
`OPEN_ARTIFACTS_WORKBUDDY_BIN`, in (j); a fake `Kimi.app` with `kimi-daimon` and the Node.js it runs with inside, in
(l)); the engine's unit tests (`packages/daemon/test/agent-apps-*.test.ts`) run it in process.

## What is covered

`lib/editor.mjs` holds the path both types share. Each `*.test.mjs` file adds what only its type has.

**Shared, for both types**

- `--help`; an unknown command fails.
- `check`: a good artifact passes. A broken one fails, in text and in `--json`. A folder that is no artifact is named as such.
- `open`:
  - starts the server (`server.json`, live pid);
  - run again, reuses the server and the address;
  - scaffolds an empty folder (`--type`, `--title`), and the result passes `check`.
- The page and every file it names load. The session names the owner. `support.js` is served beside the project files. A token-only URL is redirected (308) to the URL with the trailing slash.
- Access:
  - a made-up token returns 404, and so does the token under the other type;
  - a request for another Host returns 403 (DNS rebinding);
  - `localhost` is allowed.
- Saving:
  - a save with `ifMatch` reaches the disk, and `_api/file` / `_api/files` report the new hash;
  - a stale `ifMatch` returns 409 `conflict` and writes nothing from the batch;
  - creating over an existing file is a conflict;
  - a save without `ifMatch` overwrites.
- Writes from another origin (`Origin`, `Sec-Fetch-Site: cross-site`) are refused. So are paths outside `project/`, `..`, and hidden files.
- Agent channel:
  - a request from the page waits in `_agent/inbox`, and `wait` hands it over and moves it to `taken/`, then the next `wait` moves it to `done/`;
  - with `wait` running, the request is `delivered`;
  - a staged request is labelled as staged;
  - an empty request is refused;
  - control characters are removed;
  - `wait --timeout` exits 2 quietly;
  - `context` exits 2 before any page has written a view context.
- `upload` stores the file under `_blobs/`, and the server returns the same bytes at `/_blob/<id>`. The page's own upload of the same bytes gives the same URL.
- `status` lists the server and the open artifacts.
- `serve` (foreground, for a daemon):
  - prints the ready line;
  - `/__open-artifacts/health` requires the secret;
  - `/__open-artifacts/open` and `/__open-artifacts/actions/check` work;
  - the server ends with its process.
- In the Open Artifacts Shell (`open --shell`), the framed page:
  - sends `chrome_report`;
  - answers `chrome_hello`, `chrome_cmd exports` and `files_changed`;
  - reports a waiting agent.
- In Chrome:
  - the page opens with no errors and requests no host outside this computer;
  - it writes the view context that `context` prints;
  - a change on disk shows in the open page;
  - the session reports an agent while `wait` runs, and stops reporting it when `wait` ends.
- A second folder joins the same server at its own address, and a save through one address lands only in that address's folder. Eight editor tabs open on one server all still reach it, and each is counted as an open page. Each page's event stream is a WebSocket, so it does not use up Chrome's six HTTP connections per host. A folder of the other type joins the same server too, and `status` lists them all.
- `stop` ends the server and removes `server.json`. Run again, it says that no server is running.

**Design only** (`design.test.mjs`, its cases in Chrome in three parts with `design-2.test.mjs` and `design-3.test.mjs`)

- The multi-screen guide matches the example project file for file. It passes `check` without findings. Three screens that import Main instead each get one warning and the command still succeeds.
- `check` names the missing `support.js` line, and flags a board that `canvas.json` does not place. It takes a `{{hole}}` in a `style-hover` (before, the hole's braces read as a way out of the rule and check failed), and still flags a `style-hover` that closes the rule.
- `list` finds design systems under the given folders, and returns none when there are none.
- In Chrome:
  - Send to agent: the composer's request, from a page of its own, reaches `wait`;
  - Send to agent with two elements selected (a click, then a Shift-click on the artboard) and two lines typed: the request in `_agent/taken` has `userText` with the line break, its `text` starts with it, and its `selectionSnapshot` says `2 selected elements` with both items (and no `where`: the fixture canvas names no page), though Escape clears the selection right after Send;
  - Send to agent with 2,667 CJK characters (8,001 bytes of UTF-8) is not sent: the page says "That’s too long to send.", the composer stays open with the draft, and nothing is queued;
  - a comment in the Shell's comment layer: the box stops at 4,096 characters (its `maxLength`); 1,366 CJK characters (4,098 bytes of UTF-8) are not sent, the page says "That comment is too long." and the draft stays; a short comment is then saved to `comments.json` and listed in the comments panel (as the owner and as a commenter by link);
  - the canvas toolbar starts at the bottom, with nothing kept; the Shell's artifact menu moves it to the top and back ("Move toolbar to top" / "Move toolbar to bottom"), and the choice is kept in `localStorage`; at the bottom the toolbar has Comment, which turns comment mode on and off, and at the top it has none;
  - The print shop previews all four boards, including the shared card on Components. In Play the second print opens, its note survives Back, and adding it updates the bag only in Main.
  - Missing screens reserve their `hint-size` while the files arrive. Detail opens with the chosen print without reloading Main.
  - Dropping a photo on Detail's own picture slot writes an `<img>` there and Main displays the same upload.
  - Prototype view (the View switch's second segment) shows only the first interactive artboard, running: a click counts up in it, its link shows the next screen alone, and the screen menu lists the two interactive artboards but not the static one. Fill shows the screen in place of the canvas, without the foot toolbar or the zoom menu, and Fit brings the canvas back; opening the properties panel stops the screen (the Fill/Fit switch goes), and Canvas shows all three artboards and the page switcher again;
  - an artboard title's controls: an interactive artboard shows Play full screen, Export, Reset prototype and Play on canvas, a still one shows Open full window and Export (both after Tweaks, when the artboard has tweaks); Play on canvas turns into EDIT, which stops it and selects the artboard; the Export menu lists PNG 1×, PNG 2×, PDF, HTML, All artboards (.pdf, and .png in a .zip) and Entire project (Selected artboards only while two or more are selected), each format in its description; Open full window shows the focused view, and Play full screen opens Prototype view on that artboard;
  - a board that throws shows its error, and "Ask agent to fix" sends it (`wait` receives the title and the error);
  - "1 error" at the top right lists the artboards with errors and its "Ask agent to fix" sends them all; closing an artboard's error notice leaves a mark in its name strip that brings it back;
  - a pasted image is uploaded and becomes an image note in `canvas.json`;
  - a note's strip styles it: a sticky's size preset (written by name), ink (`color`), Bold and paper (`fill`), a rectangle's fill and a line's dash each land in `canvas.json`; a sticky being typed shows the typing strip, whose Bold marks the selected words in the draft without ending the typing, and Escape writes the draft and takes the strip away; a title being typed has no strip; on a read-only canvas (a viewer's or a commenter's link) a selected note shows no strip;
  - PNG and PDF exports draw an artboard in the web font its own `@font-face` loads, a Flow artboard's paper pages too;
  - with WebGL, live artboards stay visible throughout zoom gestures, and the overview stays stable around 30 % until zoom reaches 32 %;
  - in WebGL and DOM, artboard titles, controls, and size labels keep their CSS dimensions as the board and its grid move through each zoom frame, and the title still selects, moves and renames the board;
  - Rename in a selected artboard's right-click menu, with its title zoomed off screen: the canvas slides the title back into view at the same zoom, its name field takes focus, and Enter saves the new name to `canvas.json`;
  - zoomed out below 30 %, an artboard shows a snapshot at its own size and in its web font, and zooming back in shows the same frame without booting it again;
  - a snapshot of an artboard set in a big CJK web font carries a subset of the font that still draws the artboard's ideographs;
  - A child receives an object and a callback through `dc-props`. Clicking its button changes the label passed between the parent's `<dc-import>` tags.
  - Pages → Add page writes the page to `canvas.json`;
  - a rectangle dragged on an artboard is written into its page with its `width` and `height` once each (the dragged size replaces the template's 120 px). Before, the style named both twice, so a later Width edit in the panel changed the first, hidden one and the box kept its drawn size;
  - a right-button drag that starts on an element of the artboard pans the canvas by the distance dragged, keeps the selection where it was, and opens no menu; a right-click without travel still opens the menu;
  - an unreadable `canvas.json` shows the banner, and the file is left unchanged;
  - a box placed with `left: 50%; top: 2rem` and dragged 60 × 30 px is saved at its drawn place plus the drag (`left` about 440 px plus the drag at the canvas's zoom). Before, the move read `50%` as 50 px and `2rem` as 2 px, so the first step threw the box across the artboard.
  - R places a box on an artboard with the Properties panel open, and ⌘Z takes it back together with its selection: no Lock button, no width field and no "The element was not found". Before, the undone box stayed selected. Redo puts it back;
  - ⌘] with a heading and a box selected and a paragraph between them moves the heading past the paragraph while the box, last already, stays; ⌘[ then moves the two, now side by side, before the paragraph; ⌘Z and ⇧⌘Z undo and redo that step. Locked, the two stay where they are and it says "Locked: unlock first.". Before, the selection moved as one block past the last one's neighbour, so nothing moved;
  - a paragraph dragged below its artboard becomes a frameless piece and says "Moved onto the canvas"; the piece's menu keeps Rename, turned off, with "A loose piece shows no title on the canvas. Rename it in Layers." Before, the move said nothing, and Rename was on but did nothing, since a piece has no title to edit;
  - ⇧⌘G on a group holding a locked child ungroups it: the child is still `data-locked`, absolutely placed, at the same place on the screen. Before, the locked child refused the ungroup with no message;
  - ⌥A and ⌥W with a box and an element placed from `right` and `bottom` move the element to the left and top edges at its own width and height. Before, `left` and `top` were written beside `right` and `bottom`, so it stretched;
  - a box dragged from one artboard onto another moves into it as a positioned layer with the locked span inside it still `data-locked`, and says "Moved to Second"; ⌘Z puts it back. Alt-dragged onto the empty canvas it becomes a piece file without the lock, says "Copied onto the canvas", and the box stays; ⌘Z takes the piece away. A locked box selected from the layers list and dragged onto the other artboard stays in its own. Before, the box stayed in its own artboard, off its edge;
  - a selected artboard copied and pasted becomes a third artboard, not a layer of itself; deleting an artboard removes its file, and after the next saved change (a note nudged) the file is still gone and `check` passes. Before, the save wrote the deleted file back. With a paragraph and a note selected, a click on the note narrows to it, so Delete takes only the note;
  - an artboard whose root element covers the page with `background: rgb(30, 60, 90)`: its Background row reads that, a box's fill pasted on it with ⌥⌘V goes into the root's style and shows (⌘Z takes it back), and its properties pasted on another artboard give that page the same background. Before, the row read white and the paste went into a `body` rule under the root;
  - a rectangle drawn over a row of an `sc-for` list while editing the artboard goes outside the repeat and shows once; Shift-drawn rectangles on the canvas at a fractional zoom are square. Before, the drawing went into the row's template and showed in every row, and a square could come out a pixel off;
  - "8 16" typed in the Padding field says "Nothing changed. Padding takes a number in px.", and "1,5" in Line height says "Nothing changed. Line height takes a number only."; the file stays as it was. Before, the space and the comma were dropped, so they were written as 816 px and 15.
  - a picture pasted while an element with `data-picture-slot` is selected, and another dropped on a slot, each become an `<img>` that fills the slot's box, the slot mark is gone from the page, and no image note is added;
  - with nothing selected, N selects the first artboard of the page in reading order and N again the next; at the last one it says "This is the last artboard", and ⇧N goes back. The zoom menu offers Next artboard and Previous artboard, which step the same way, and S picks the Note tool;
  - Tidy up on two artboards lines them up with the note beside one, and one ⌘Z puts all three back. Move ▸ To a new page takes the selected artboard to a new page, which shows with it and says "Moved 1 item to “Page 2”."; ⌘Z brings it back to the first page with both artboards in view, and ⇧⌘Z moves it again and shows the new page;

**Design system only** (`design-system.test.mjs`)

- `check` refuses a namespace that is not a JavaScript identifier, and a `design-system.json` that is not valid JSON.
- `generate` writes `tokens.css`, and on a second run says the files are up to date.
- `upload --group` prints the record and its `indexPath`. Once written into the index, the record passes `check`. A group name with a slash is refused.
- `list` finds the design system.
- In Chrome:
  - the overview shows the README, and opening the page writes the generated files;
  - an empty system's Welcome page offers "From code", and its request reaches `wait`;
  - an image dropped on an asset group is uploaded into `design-system.json`;
  - in Add color group, the Enter that picks an input method candidate (key code 229, `isComposing` false, as Safari sends it) adds nothing and leaves the dialog open; a plain Enter then adds the group. Before, the name field read only `isComposing`, and on Chrome did not check at all.

**Slides: asking about a selection** (`slides.test.mjs`, on the shared deck's third slide, with `wait` running)

- A click on the heading and a Shift-click on the list select two elements; the Ask field says it asks about the selection. A request typed there and sent with Enter reaches `wait`, and in `_agent/taken` it has `userText`, a `text` that starts with it, and a `selectionSnapshot` of `2 selected elements` on `Slide 3 of 3`, though Escape clears the selection right after Send.
- The Ask takes as many UTF-8 bytes as the Shell's (8,000, `MAX_ASK_BYTES`): 2,667 CJK characters (8,001 bytes, far under 8,000 characters) sent with Enter are not sent, the page says "That’s too long to send." and the words stay in the field. Words of exactly 8,000 bytes then reach `wait` whole: in `_agent/taken` the request's `userText` is all of them, and its `text` starts with them and ends with the fenced selected element's closing marker (the type server keeps room for what follows the words). Before, the field stopped at 4,000 characters, a failed send cleared it, and the type server cut a request's `text` at 8,000 characters.

**Slides: polygon clipping** (`slides.test.mjs`, on the shared deck's second slide)

- `deck.css` gives a `--cut` token to a `clip-path:polygon(…)` with `calc(100% - var(--cut))`; the presenter shows the photo with that clip.
- The editable PowerPoint export draws two plain panels of different widths as custom shapes with the same 12px cut, a triangle and a concave arrow as custom shapes with their exact vertices, the clipped photo as a cropped picture cut to the polygon, and a clipped panel holding text as one picture (its text is not exported as text).

**Sharing from local and hosted libraries** (`site-folders.test.mjs`, `home-folder-sharing.test.mjs`, `shell-share-live.test.mjs`)

- The site lists inherited members separately. The artifact's address and its viewer invitation have distinct
  actions. A viewer can forward an allowed invitation without access to editor links.
- A live site card copies the same viewer invitation open or closed. Live folders let the owner change member
  roles and automatic updates separately.

**Slides: links from the Shell** (`slides.test.mjs`, a deck the daemon opens in the real Shell)

- Copy link to slide (⌘⌥L), **Copy artifact address** in the title menu and the Export tab copy the same
  `/a/…` address with the slide. Network sharing stays off. A role link in Share explicitly offers to start it.

**Slides: a refused drawing** (`slides.test.mjs`, a one-slide deck of its own, Chrome only)

- The slide's `<svg>` holds `<style><img src="x" onerror="…"></style>`: in an svg a `<style>` holds markup and `<img>` leaves the svg for HTML, so a check that reads `<style>` as text sees no handler. `check` fails with `<svg> holds <img>`; in Chrome the slide is held ("This slide's file has errors"), no element carries `onerror`, the handler never ran, and every drawn svg (stage and rail) is empty. Before the fix for PR #36, a held slide still drew the drawing's source, and this one ran its handler.

**Slides: an empty deck** (`slides.test.mjs`, a deck of its own with an empty `order`, Chrome only)

- The start is a heading and one line ("Start your deck" or "Nothing here yet", then "Choose a first slide." or "Pick a first slide, or ask the agent.") centred on the whole stage, within 2px, then a group of cards named by that line: Title, Bullets, Image + caption and Blank, each card's preview hidden from screen readers so it reads as its name. There is no top-left Add slide or View card, and `deck.json` still has no slides.
- The Title card adds one slide to the rail and saves it with the Title layout's text. Under that only slide, the Change layout strip offers Title, Title + body, Bullets, Two columns, Image + caption and Blank with Title current; Bullets swaps the slide for that layout.

**Slides: where the controls sit** (`slides.test.mjs`, the two-slide inline-style deck, Chrome only)

- The rail is a panel of its own (a background other than the stage's and a right edge), headed by a bare "+" Add slide at its start and View at its end; that Add slide opens the layout picker and is the only one on the page.
- The top-right card (with a shadow, within 16px of the stage's top and right edges) holds Download, Present, Properties, the pager (Previous slide, "n / N", Next slide) and the zoom in that order; on the first slide the back arrow stays, greyed. The zoom menu opens downward.
- Media has a menu: Image and Video from this computer, and Embed a video link…, which opens the video link dialog. On a deck without slides the waiting insert tools are Text, Media, Table and Shapes.

**Slides: who else is here** (`slides.test.mjs`, Chrome only)

- A waiting agent alone leaves the "People here and following" button hidden. When another viewer joins, the button appears in a card matching the adjacent toolbar and opens the follow menu. The card disappears when the other viewer leaves.

**Slides: a narrow window and the Comment button** (`slides.test.mjs`, the two-slide inline-style deck in its Shell, Chrome only)

- At 1400px the rail shows and there is no top-left card. The toolbar's Comment button turns comment mode on (pressed) and opens All comments; the stage ends where the panel's reserved room starts, and the properties panel is not shown under it. Comment again closes both.
- At 900px the rail hides, and a card at the top-left of the stage holds Add slide and View.
- View › Slide thumbnails shows the rail in the narrow window; back at 1400px the rail shows and the top-left card goes.

**Slides: videos** (`slides.test.mjs`, a deck of its own with an uploaded clip recorded in the browser and a YouTube video with an uploaded still, Chrome only)

- In the editor a round play sign covers the clip on the stage, and a larger one each video in the rail.
- Presenting the clip: it starts with its slide, with no play button over it; moving over it shows the bar at its bottom-left with Restart, Pause and Unmute. A click on the clip pauses it without turning the slide and brings up the play button, which plays it again; Unmute turns the sound on.
- Presenting a clip marked `data-video-start="click"`: its picture and play button stay up; the forward step (→) starts the clip and keeps the slide, and the next step turns to the next slide. Before, the forward step went past the waiting clip.
- Presenting the YouTube video: its still and a play button show and no player loads until the button is pressed; then one player frame loads in the presentation with `autoplay=1` and `referrerpolicy="strict-origin-when-cross-origin"` (YouTube refuses an embed with no Referer), and the slide stays. The frame is emptied as it is added, so the test needs no network.

**Slides: page numbers of slides that arrive** (`slides.test.mjs`, a source deck of its own, Chrome only)

- The deck's sheet numbers its pages (`section { counter-increment: page }`, `.folio::after { content: "Page " counter(page) }`). Its `deck.json` lists four slides and only the first is written when the editor opens it.
- The second slide is written to disk: the rail shows it as Page 2. The fourth is written before the third: it is Page 3, the third page among the slides there are. The third is written: it is Page 3 and the fourth becomes Page 4, on the stage too. Before the fix, every slide that arrived in the open page showed Page 1.
- The first slide's file is deleted: the others become Pages 1 to 3. A second tab that loads the deck whole shows the same numbers, and the slide files and `deck.json` are as they were written.

**Slides: page numbers after a move or a delete in the editor** (`slides.test.mjs`, a three-slide source deck of its own with the same sheet, Chrome only)

- The third slide's title is retyped on the stage and saved into its own markup. Move up in its rail menu makes it Page 2 and the slide it passed Page 3, in the rail and on the stage; `deck.json` gets the new order and no slide file changes. Before the fix, each slide kept the number it was read with until the page was reloaded.
- ⌘Z takes the move back (numbers and `deck.json`), and a second ⌘Z the retyped title, with no warning that someone else changed the slide; the file is the one first written, not a flat copy.
- Delete in the first slide's rail menu makes the others Pages 1 and 2 and removes its file. ⌘Z, as soon as the file is gone, brings the slide and the numbers back, its file is the one first written, and the other two files are as written.

**Slides: undoing the delete of a slide** (`slides.test.mjs`, two three-slide source decks of their own with the same sheet, Chrome only)

- After the save: Delete in the second slide's rail menu removes its file and takes it out of `deck.json`. Once the save has come back, ⌘Z brings the slide back and its file is byte for byte the one that was deleted, with its classes and no page number written into it. Before the fix, it was saved flat (`<section data-flat …>`, inline styles, the page number as a literal `<p>Page 2</p>`). ⇧⌘Z deletes the file again, a second ⌘Z writes the same file back, and a tab that loads the deck whole shows three slides.
- While the save is on its way: the page's `fetch` is wrapped so that the host's answer to `_api/publish` is held back. Delete in the first slide's rail menu; once the host has removed the file, ⌘Z brings the slide back in the rail while the answer is still held. When the answer is let through, the slide stays, its file is written again as it was, `deck.json` lists it, the badge says All changes synced, and a tab that loads the deck whole shows three slides. Before the fix, the slide stayed in the editor with no file on disk, and was gone on the next load.

**Slides: editing after a save that moved elements** (`slides.test.mjs`, a one-slide source deck of its own whose three boxes take their size and first colour from a `.box` rule, Chrome only)

- ⌘[ on the second box puts it first in the file; once saved, ⌘] puts it back, and the file is as written: each box on its own `<div class="box">` with only its own style. Before the fix, the first box was written onto the second box's tag, with the colour its class gives it written inline.
- Delete on the first box removes its tag; once saved, → nudges the last box, and it moves on its own `<div class="box">`. Before the fix, it was written as a `<p>` with every style inline and no class.
- ⌘Z twice, each after its save, undoes the nudge and then the delete: the first box comes back on its own `<div class="box">` and the file is as written. Before the fix, it came back as a `<p>` with every style inline and no class.

**Slides: catching up after the event stream was down** (`slides.test.mjs`, a two-slide source deck of its own, Chrome only)

- The page's WebSockets are kept, and while the stream is held new ones go to a port nobody listens on. With a box on the first slide selected, the stream is closed; the first slide's title is rewritten on disk, a third slide written and added to `deck.json`. After 1.5 s the stage still shows the old title. Once the stream comes back, the stage shows the new title, the rail three slides, the box is still selected, and nothing was written over the changed file.

**Motion: the export dialog's estimate against the export, and its frames a second** (`motion.test.mjs`, "export estimate", a silent 40 s film of its own at 30 fps, Chrome only)

- Its one scene's render waits 250 ms (a timer: the stage's `performance.now()` keeps film time) whenever it goes to a new moment, and not when it steps to the next frame. The dialog's estimate for the default MP4 (720p, sharper text) must be the same order as the export that follows: at most twice as long, and at least half as long, as the export took. Before the fix, it timed only the first frame at each of three moments and said about 5 minutes for an export of a few seconds.
- While the 1200 frames are drawn, the progress says `… / 1200 frames · N% · X fps`, how many frames a second the export drew over its last two seconds.

**Motion: a MOV of hundreds of megabytes, its frames on disk** (`motion.test.mjs`, "long MOV", a silent 4 s film of its own at 30 fps, Chrome only)

- Its one scene is stripes one pixel wide in five colours that move a pixel a frame, so each of the 120 frames keeps about four bytes a pixel: the MOV (720p, the dialog's defaults) must come to more than 300 MB (423 MB here, under the 512 MB a host saves) and start with `ftypqt  `.
- `performance.memory.usedJSHeapSize` (Chrome started with `--enable-precise-memory-info`), read every 100 ms from just before Export until the file is saved, must grow by less than a third of the file: about 80 MB, the frames not yet collected and those in the chunk being written. Before the fix, every frame stayed in the page until the end and it grew by 436 MB.
- After the export, the page's origin private file system holds one folder in `open-artifacts-mov-frames` with at least 90% of the file's bytes: the frames the movie is made of.
- The page is closed and the film opened again: within 30 s (the editor looks 10 s after it opens) that folder is gone, its page no longer holding its lock.

**Motion: the toolbar** (`motion.test.mjs`, the "floats the playback and action bars on top" case, Chrome only)

- At 1200px two bars float on top. Playback holds Play, Back to the start and Loop, a divider, then the time (and Mute, for a film with sound); Actions ends with Export, Full screen, More and Properties. Neither has a shape menu or a Comments button (comments sit in the Shell's header).
- At 340px the two join into one bar at the bottom, with Properties in it.

**Motion: an export's sound, how far it has come and its cancel** (`motion.test.mjs`, three cases in "band" that render from the audio package itself, and the "says how far the sound has come" case in "current format", Chrome only)

- A 30 s score under a loudness target with a line said over it renders in two passes (the score alone, measured, then the film), telling how far it has come from 0 to 1 at each stretch's stop, the measure as the first half and the film as the second. Before the fix it said nothing until the sound was made.
- A cancel while the film's pass renders stops it in under a second (the pass goes silent and runs out); before the fix it rendered on to the end.
- The export asking for the sound while the player is still measuring the score (as it does when a film opens) waits for that measure, told as the first half, and takes its gain: two renders, not three.
- In the editor, each stretch of the sound's render is held 1.5 s, so a 15 fps MP4 has its frames drawn long before its sound: the dialog says **Rendering sound…** with a share that moves forward, then saves the file. Before the fix it said 100% (0% in 0.26.1, where the sound came before the frames) until the sound was made.

**Motion: stills without a login keychain, and `kit.fx` drawn part of the time** (`motion-stills.test.mjs`, two cases, Chrome only; skipped on Windows)

- Under a `HOME` with no login keychain, `stills` draws a PNG, and on macOS its Chrome is started with `--use-mock-keychain`, so it never stops at "Keychain Not Found". The browser runs through a stand-in that writes down its switches and, on macOS, will not start Chrome without that one: before the fix the case fails there instead of putting the dialog on the screen.
- A frame does not read the `#fx` canvas while nothing has drawn on it since it was cleared, and still takes every drawing: in one run of stills, a scene's red box on `kit.fx` (from 1 s to 2 s of the scene) is in the still at 3.5 s and gone at 2.5 s and 4.5 s, and another scene's fill through a clip on the left half is red on the left only at 5.75 s and gone at 6.5 s.

**Sheets** (`sheets.test.mjs`)

- `read` on a folder with no Sheet is refused; a first `update` makes the Sheet (one blank `Sheet1`) and applies its edits.
- `read` gives values, and formulas with what they work out to; `formatCells` reads back through `readCellFormats`.
- `writeCells` takes formulas with many words of their own (Chinese or English texts in quotes), and more than 50 different ones in one edit: the page shows such formulas to the person before pasting them (`toBeShownFirst`), but an agent's write shows nothing first.
- A stale `base`, an unknown edit and an unknown key are refused as JSON on stderr, and the revision stays.
- `check` passes the Sheet. `export` writes an Excel file, and `--csv --sheet` the shown values of one sheet.
- A Sheet with a named range, default values with limits and a protected range: `export` lists what Excel loses in words (cells can't be reset to their defaults, protected cells are locked with no password), never an engine code such as `defaultValues`. The three are set with `setNamedRange`, `saveAsDefaults` and `setLimits`, and `setProtection`. After the named cells' column is deleted, `readSheets` gives the name with a `null` range, not `#REF!`.
- `open` serves the page and reuses the address. In Chrome, the grid shows the sheet, and an `update` sent while it is open reaches the formula bar at once.
- A connected table the agent fetches when the owner presses **Load data** (after **Run**): the records sent with `refresh` reach the grid and the bar counts them; a `refresh` with `failed` shows its reason on the bar.
- A refresh the agent took and never answered (Chrome only, about a minute): a second tab's press is turned away with "Couldn’t refresh right now", and 61 s after the first request a press reaches the agent again. Before, the server held every press back for 15 minutes after an agent that ended its turn without records or `failed`.
- `comments` lists no threads on a new Sheet; `stop` stops the server.

**Docs writing and review** (`docs-writing.test.mjs`, Chrome) exercises permission, cancellation, outdated replies, rewriting and undo with a local test model.
**Docs collaboration and visuals** (`docs.test.mjs`) checks a rewrite by a second writer, words added inside a deletion, folding and keyboard access, chart source rows, a label change and the confirmation before a proposed diagram is shown.

**Docs: writing in a second tab** (`docs.test.mjs`, one case, Chrome only)

- A doc with two tabs is opened on the first. Three characters are typed there, one at a time, and each reaches the disk (`export --tab`). The second tab is chosen from the tab list in the page bar, and four characters are typed at the end of its line: each reaches the disk, and 400 ms later the editor still shows it. Before the fix for issue #25, every tab's sync counted its calls from 1 under the page's one session, so the second tab's first three writes went out under the first tab's opIds; the server answered them as replays, landed nothing, and the page read the tab back over the typing.

**Docs: name fields and the input method's Enter** (`docs.test.mjs`, the "keeps the daemon library, editor title and tab links in sync" case, Chrome only)

- In Rename (the doc's own Document name field, in the docs frame) and Duplicate (the Shell's Name of the copy), an Enter with key code 229 and `isComposing` false, the way Safari sends the Enter that picks a candidate, neither renames nor copies, and the field keeps the focus; a plain Enter then does. Before, these fields read only `isComposing`, so on Safari picking a Chinese or Japanese candidate also submitted the name.

**Docs: a link the page may not open** (`docs.test.mjs`, one case, Chrome only)

- An agent's `update` writes `[the bad one](javascript:…)` and `[the good one](https://example.com/a)`; the stored doc keeps both addresses (`read --markdown`). The editor draws the first as an `<a>` with no `href` and the second with its address, and no link on the page starts with `javascript`. Before the fix for PR #36, the editor and its read-only views (a version, a deleted tab) drew any stored address as the link's `href`.

**Docs: Ask Agent's words and line** (`docs.test.mjs`, the first case of the "Ask Agent as a comment on an agent chip" group, Chrome only)

- With `wait` running, `@` → Ask Agent at the end of "The ferry leaves at nine." puts the agent chip in, and "Say when the last ferry leaves" plus Enter posts the `@Agent` thread on it. The request in `_agent/taken` has `userText` "Say when the last ferry leaves", its `text` starts with those words and then "(The person wrote this in the comment thread on "@Agent" …", and its `selectionSnapshot` is `{kind: 'line', label: 'The ferry leaves at nine.', count: 1, items: [{id: <the line's block>, kind: 'block'}], text: …}`: the line without the chip, and no `where` in a one-tab doc.
- An Ask is a comment, so it takes what a comment takes (4,096 bytes of UTF-8, `@Agent ` included): 1,364 CJK characters at "Bikes ride free." are refused with "That comment is too long.", the draft stays in the prompt, and no chip or thread is added. Before, the words were cut to 4,000 characters without a word.

**Docs: @mentions in Chinese** (`docs.test.mjs`, the "a reply in Chinese names someone" case of the "comments button's news … assigning a comment" group, Chrome only)

- A thread Ana has answered: in its reply box, `麻烦@A` (an `@` right after a Han letter) opens the list of people with Ana in it. After Escape, `na，订一下票` completes `麻烦@Ana，订一下票`; the box offers **Assign to Ana**, and the reply sent with it checked assigns her (`to: ["Ana"]`, `assignee: "Ana"`) and draws `@Ana` as a mention. Before, an `@` counted only after a space and a name only before a space or ASCII punctuation, so the list did not open, no one was named, and `@Agent，帮我改` did not go to the agent.

**Docs: the More menu's icons** (`docs.test.mjs`, the word count case, Chrome only)

- Every icon in the More menu starts at the same left edge. Before, Show all comments and Version history drew an empty check column before their icons, so those two stood a column to the right of the others.

**Docs: a dropdown template in Insert dropdown** (`docs.test.mjs`, the last case of the first group, Chrome only)

- `/drop` + Enter on a new line opens Insert dropdown; pressing its Status template puts a dropdown chip in, and the doc then holds one list, Status (`read`). Then the server is stopped under the open page: a second Insert dropdown's Priority template becomes "Create failed — retry", can be pressed again, and the menu stays open. Before, a template whose list could not be made (the page's server gone, as after a daemon restart left a tab with unsaved edits on the old port) left its row as it was, so the press looked like it did nothing.

**Docs: a page left open while the daemon restarts** (`docs-restart.test.mjs`, a real daemon run from source on a temporary home and a free port, with the built Docs type, two cases, Chrome only)

- A new doc is opened in the Shell and the daemon is stopped and started again under it. A call on the doc starts the Docs server again on its old port, which no longer has the old page open. A phrase is entered as one edit because the server can answer between keystrokes. Within 5 seconds the banner is `outdated` ("This page is out of date, so it can’t save"). The page shows the whole draft, refuses a further keystroke and has saved nothing. Its Reload saves the words once, and the reloaded page shows them with no banner.
- The same with the words typed while the daemon is down: the banner says the edits wait (`unsaved`), the page waits out its retries for 6 seconds, and within 5 seconds of the daemon being back the banner is `outdated`; Reload saves the words once. Before, the page took the old port's `not_found` (refused with no CORS header, so the Shell saw a network error) for a server it could not reach, and kept saying "Some edits aren't saved. They're only on this page, so keep it open." although they could never be saved there.

**Docs: wide tables** (`docs.test.mjs`, two cases in the "wide tables and folded sections" group, Chrome only)

- A tall 16-column table docks a scrollbar at the foot of the window, from its wrapper's left edge; the bar and the table scroll together, and at the right end the table is no longer cut off on its right.
- A 26-column table starts at the text's left edge, and its wrapper reaches to 24 px from the page's left edge. Scrolled by the width of the space left of the text, it is drawn there (a cell is under a point 40 px from the page's edge) and is cut off on both sides (`data-clip="left right"`, with the left edge drawn); at its right end only on the left. An 8-column table wider than the text that fits the room beside it starts at the text and does not scroll. Before the fix for issue #26, the wrapper stopped 48 px left of the text, so a scrolled table was cut off there and the space left of the centred text stayed empty.

**Docs: the heading gutter and check items** (`docs.test.mjs`, a case in the "wide tables and folded sections" group, Chrome only)

- A check list under a heading: each item's box is in the middle of its first line, and the item's text starts at the item's top. Before, the item's paragraph kept its `0.6em` margin inside the check body, so the text sat about 10 px below the box.
- The real mouse over the heading or the list shows no handle: only a table has one. The heading's fold button is one line high, on its first line and right beside the text; in a screenshot, the chevron's drawn pixels are centered in that line (within 1.5 px). The real mouse on the fold button folds the section and opens no menu. Before, every block showed a handle that lay over the fold button, and the chevron sat below the middle of the line.
- The real mouse over the heading shows a "Copy link to heading, Action items" button, 24 px square, 8 px after its last word and level with that line; clicked, it says "Link copied" and the clipboard holds the page's address naming the tab and the heading. Over the list, no button. Before, a heading had no such button.

**Docs: the table handle** (`docs.test.mjs`, the last case in the "wide tables and folded sections" group, Chrome only)

- The real mouse over a paragraph shows no handle; over a table, a "Drag to move table" handle 18 px left of the table, level with its top edge, inside the page. A click on it selects all six cells and opens no menu. Dragged with `page.dragDrop` (a real HTML5 drag) into one of the table's cells, it changes nothing; dragged past the end of the doc's last line, it moves the table there, the doc still holds one table, and `read --markdown` shows it once, after that line. While it is over that point (`dragDrop`'s `over`, before the drop), a rounded 4 px bar in the accent colour at half strength marks where it lands, below that line. Before, every block had a handle that opened a menu (copy, duplicate, delete) and could not be dragged, and the drop bar was a 2 px line in the full accent colour.
- Dragged back up with the pointer left of the text (level with the handle, where it is when the table hangs from its handle), over the paragraph under the heading: the bar shows between the heading and that paragraph, and the table lands there, once. Before, a drag beside the text never reached the editor, so no bar showed and the drop did nothing.

**Docs: a table's grips and its corner handle** (`docs.test.mjs`, the case after the table handle's, Chrome only)

- Over a cell, the column grip is a 24 × 8 pill and the row grip an 8 × 24 one, without dots; the table handle shows its 8 × 12 dots. The real mouse on the column grip fills it out to its 24 × 14 box and shows 12 × 8 dots. Before, the grips were always drawn full, with an icon.
- A "Resize table" handle, 24 px square, sits at the table's bottom-right corner. Dragged 150 px left with the real mouse, the table is 150 px narrower (within 2 px), every column has a set width, the widths keep their order, and each column is drawn at its set width (the drag's preview is what is saved). One undo takes every width away. Dragged 2000 px right, the table is as wide as the room beside the text, and the HTML export's columns have the same shares. Before, a table had no such handle.
- That table, now wider than the text: the real mouse in its last cell shows the table handle, an "Add column" bar beside the table (18 px wide, as tall as the table) and an "Add row" bar below it (18 px tall, as wide as the table); the column bar's strip is level with the corner handle's square. Over the first cell, neither bar. Clicked level with the last row, the column bar adds a fourth column with the caret in its last row; clicked under the first column, the row bar adds a fourth row with the caret in its first cell. Before, there were no such bars, and the handle was gone once the pointer was past the text's right edge.

**Docs: a picture's side handles** (`docs.test.mjs`, one case in the "wide tables and folded sections" group, Chrome only)

- A 120 × 60 picture uploaded into a centered table column is clicked, and its right and left handles are dragged out and back in small steps: each handle stays within 1.5 px of the pointer. Before, the width changed by exactly the pointer's travel, so a centered picture (which grows on both sides) moved its handles half as far as the pointer.

**Data: the empty dashboard's start** (`data.test.mjs`, the "offers the formats on an empty dashboard" case, Chrome only)

- Opened standalone with `open-artifacts wait` running: the four format cards; picking Scrollyteller reaches the view context's `form`. Two files picked (a CSV and an `.xlsx`) are listed by name and stored as uploads, and nothing goes to the agent until **Build**; then `wait` prints one request naming the format and each file's `/_blob/` url and kind, and the page says it was sent, with the format and the files' names.

**Data: claude.ai token names** (`data.test.mjs`, a check case each way and one case in Chrome)

- A page whose CSS writes the names of the dashboards on claude.ai (`--cds-pad-lg`, `--cds-gap-md`, `--cds-radius`, `--font-anthropic-serif`, `--cds-chart-status-critical`) passes `check`; a claude.ai name with nothing behind it here (`--cds-text-accent`) fails it with an error saying only the names in `reference/design-defaults.md` are set.
- In Chrome, the fixture dashboard opens under a `dash/look` with its own light colors and 4px corners. In light and in dark mode, every claude.ai name computes to the value of the token it stands for, and a probe drawn with the claude.ai names draws as its twin drawn with the tokens: 16px padding, the look's corners, the serif font, the critical chart color and the popover surface, which is the look's card in light and the dark theme's own in dark. Before, most of those names were set nowhere and fell back to nothing.

**Data: printing** (`data.test.mjs`, one case, Chrome only)

- The fixture dashboard, opened by `open`, is laid out for print (`Emulation.setEmulatedMedia`) and sent `beforeprint`, as Print… and the browser's Print both mark the dashboard's path. The dashboard prints at its full length with its title, the data note prints under it, and nothing of the editor around it shows; `afterprint` clears the marks. Before the fix for issue #24, the sheet held only the data note.

**Data: the PDF file** (`data.test.mjs`, one case, Chrome only)

- The fixture dashboard is framed by a stand-in Shell page, as `open --shell` serves it. Its report lists `pdf`, `print`, `html` and `json`; only `print` says it opens something first.
- The Signups tab is opened (a bar chart drawn by script at the dashboard's width), and the page is given a print rule of its own that sends the note under the chart to a new sheet, with a screen rule that says the opposite.
- `export_format pdf` answers `started` then `done` and saves `Sales and signups.pdf` into the test's own Downloads folder, with no print dialog. The file is a PDF of three US Letter sheets on their side (the print rule applied, the screen one did not; a box that scrolls on screen is printed whole, its 60 rows running onto the third sheet; the dashboard is wider than the paper), and the first sheet's picture is the dashboard's width at two pixels a CSS pixel, mostly light, with ink on it.
- Afterwards the live page holds neither the export's hidden frame nor a print mark, and reads as it did before.

**Data: a calculation that reads the filters** (`data.test.mjs`, one case, Chrome only)

- The fixture dashboard gets two calcs over the signups file, which no filter reloads: one whose `fn` calls `dash.params()` and returns the region with the row count, one that only counts. Each is drawn once and has run once.
- The page calls `dash.setParams({region: "South"})`: the first calc shows `South:6` and has run twice, the second still shows 6 and has run once. The page's Clear filters button takes the first back to `all:6` on its third run. Before the fix, `dash.params()` did not go through the calculations, so the first calc kept `all:6` whatever the filter.

**Data: a shared draft of the page alone** (`data.test.mjs`, one case, Chrome only)

- A dashboard with one stored source (`notes`, two documents) and a shared draft (`drafts/shared`) that holds only a new `index.html`. The page opens on the draft: its title shows, and the count drawn from `notes` reads 2, with no page problem. Before, the content made from the draft was read again as documents when the page prepared it, which dropped every source, so the draft showed no data.

**Data: typing in the shared draft** (`data.test.mjs`, the "keeps hand edits in the shared draft as they are made" case, Chrome only)

- In the shared draft with the pencil on, the title is retyped, then typed on after a 1.5 s pause: the title keeps the focus through the pause, and the draft, Undo and Redo, the page and the published file all read `Live now then`. Before, the keep timer ended the typing session 400 ms after the last key, so the caret left the title and the words typed after the pause went nowhere.

**Cloud host** (`host.test.mjs`, Chrome only)

- The real host (`packages/host`) on a free port, with its own data folder and an imported whiteboard. The app is on `localhost`, and each artifact is on its own `*.content.localhost` origin.
- The owner opens the printed sign-in address. The fragment fills the key, a click signs in, and the home page lists the artifact by its own title. Opening it frames the page on the content origin, and its session says owner.
- In Share, general access set to "Anyone with the link" shows the commenter link, which is on.
- A second Chrome with nothing in it opens the link, types a name and joins. Its page may comment (200) but not edit (403).
- The owner resets the commenter link. The guest's page loses access, and the old address says the link does not work.
- A real daemon (`open-artifacts daemon run`, with its own home and port) is linked with `open-artifacts remote add`; the owner approves the code in Chrome. A local whiteboard folder is published with `open-artifacts publish <folder>`, and the cloud page draws it.
- On the cloud page, the owner comments with "Send to <agent>" on. `open-artifacts wait` in the agent's session gets the comment.
- A file written in the local folder shows on the open cloud page without a reload. The daemon's folder watcher pushes it (the periodic rescan is off), the host's type server sees an outside change, and the page hears it over its event stream.

**The cloud home page** (`host-home.test.mjs`, Chrome only)

- The signed-in owner moves an open artifact to the trash from its title menu, returns to the library and restores the card with Undo.
- The owner signs in on the real host and uploads a whiteboard zip with **Upload** (the chooser is intercepted and the file goes in through the page's own input): the page uploads it and opens the new artifact. A zip that is no artifact is refused in plain words.
- The page is the library page (`@openartifactsai/library-page`, as on the daemon's home page), on the whole window: one title ("Open Artifacts", the site having no brand), the **Artifacts** and **Settings** tabs, Upload first among the heading's tools and the account button beside it; no second header and no old tab row. Pictures in light, dark and a window 420 px wide, which the page does not overflow. `/#trash`, where a trashed artifact's page links, opens Settings → Trash and the address becomes `/#settings/trash`.
- A `.zip` dropped on the library (a `DataTransfer` in `dragenter`, `dragover` and `drop` events) shows the outline while it is over the page, then uploads and opens the new artifact.
- The card's More menu (shown while the mouse is over the card) has **Move to trash**, which asks first; the notice says where it went and has Undo. Settings → Trash lists it with its type (Upload is not shown over the settings), Restore brings it back with a line that says so, and "Delete forever" asks first (the Node host answers 501: the action then goes, and the artifact stays in the trash).
- Settings → Trash opened while a move to the trash is still on its way: the page's own requests are held so the list the section reads before the move answers after the list read once the move is done. The artifact stays listed in the trash, both with the trash not yet loaded on the page and with it loaded, and "Delete forever" on it asks first. Before, the older list answered last and took it out of the view.
- Search and filters: two more uploads, renamed and one pinned through the page's API. The search button opens the box with the keyboard in it; typing keeps the card whose title has the words, whatever their case; Escape clears and closes it. **Pinned** in Sort and filter keeps the pinned one and the button shows a filter is on (`data-active`). A search that leaves nothing says "No artifacts match", and Clear filters and Clear search bring every card back with nothing picked.
- In Chinese (a browser started with `--lang=zh-CN`, the session's cookies copied over): the tabs say 作品 | 设置, Upload says 上传, and Settings → Trash says 回收站, with pictures.

**`return_to` stays on a cloud host** (`host-return-to.test.mjs`; the HTTP case needs no browser)

- The real host on a free port with an owner key, and a second small server on `127.0.0.1` standing in for another site (the host is on `localhost`): it counts every request that reaches it, and nothing leaves this computer. The values tried name that server: paths whose dot segments go when they are resolved (`/.//host/x`, `/..//host/x`, `/a/..//host/x`, `/%2e//host/x`, `/%2e%2e//host/x?x=1#y`), which leaves `//host/x`, and the plain ones (`//host/x`, `/\host/x`, `http://host/x`).
- Over HTTP, for each value: the owner-key sign-in answers 303 to `/` with a session; the sign-in page, signed in and signed out, holds no link off the site (its "Continue" link and its hidden `return_to` are `/`); `/auth/owner-key/start` answers 303 to `/auth/sign-in?return_to=%2F`; sign-out answers 303 to `/` and ends the session. An ordinary `return_to` (`/a/art_1?tab=share#top`) still comes back as it was.
- In Chrome: a signed-out person opens the crafted sign-in link with the key in the fragment and signs in, landing on the site's front page. Signed in, each crafted link shows "Continue", whose address is the site's front page, and pressing it goes there. A form on the site's own page posts sign-out with each value and ends on the site's sign-in page. No page asked another host for anything, and the other server was never reached.
- Before the fix, the value was checked before it was resolved and not after: sign-in and sign-out answered `Location: //host/x`, and "Continue" took a signed-in person to the other server.

**A whiteboard reloads on a slow cloud host** (`host-refresh.test.mjs`, Chrome only)

- The same host with an imported whiteboard, behind a small proxy that holds `_api/db` and `_api/session` requests for 800 ms. Every load gets a new page token in its path (`/whiteboard/v1.<token>/`).
- On first open and on reload, the Shell's cover is never lifted while the board is empty or under its "Opening the board…" veil, and the Share button stays where it first showed.
- The owner zooms out with ctrl + wheel. Two reloads open at that zoom. Storage then holds one camera (`wb-camera:artifact:<id>`) and one saved copy (`wb-copy:…`). A whole-board copy and a camera that an older page filed under its own token (`wb-saved-copy:/whiteboard/v1.…`) are gone.
- Dragging an element with the real mouse while writes are slow never shows "Couldn't save". "Saving…" shows, then goes once the write lands.
- The owner drags an element and at once picks Refresh in the artifact options. The page's own address is held for 2.5 s and writes for 0.4 s, so the old page hears its move was saved and reports it before the new page comes. The cover stays until the new page's board shows: never over the old page's report, never on the new page's veil.
- With `_api/db` held past the Shell's cap, the cover goes about `CHROME_READY_TIMEOUT_MS` (10 s) after the reload. A page that reports `ready: false` cannot keep it up for longer.

**The Shell over a static page** (`shell-frame.test.mjs`, Chrome only)

- A real daemon, started in the test's own process from source in a temporary home, with a user type `linked`: a static page of two files (`index.html`, `two.html`) that link to each other.
- Following the link inside the page, with the real mouse, both ways: the new page shows and the Shell never covers it (a static page never reports, so nothing would lift a cover before `FRAME_READY_FALLBACK_MS`).
- Refresh in the artifact options covers the page, and the cover goes on the page's `load`, well before the 1.5 s fallback.

**The Shell's bar in a snapshot view** (`shell-snapshot.test.mjs`, Chrome only)

- No daemon: a test page (`fixtures/snapshot-shell/`, built here with Vite into a temporary folder and served on this computer) mounts the real Shell from `packages/shell` with a boot of its own that has `snapshot` (a home link, an updated time 27 minutes ago), sets a main action ("Make a copy", which waits for the test at each press) and the title menu's rows (a separator first, Print, a separator, a link, Copy link, a separator last) with `setSnapshotActions`, and frames a static page as the artifact.
- The bar shows, in order, the home link (a 32 px icon with no visible text, same tab, named "Open Artifacts", which is also its tooltip on hover), the title as a button with a chevron (`aria-haspopup="menu"`, its text the title), "Read-only" as 13 px muted text with no lock, and "Make a copy", and no other control: no artifact menu, Share, History, comments, Ask, account, Close or ⋯ menu, and no updated time in the bar. `?ask=1&panel=share` opens neither the Ask pane nor anything else.
- The main action goes busy ("Working…", `aria-busy`, announced), a second press runs nothing, its progress ("Copying 3 of 12…") shows, and it is idle again when the run ends; a run that fails shows its message, and Enter on the focused button runs it again.
- A click on the title opens its menu below it, at its start, with the title's hover pill on: "Updated 27 minutes ago" first (a `<time>` with the full date and time as its title, no role, not focusable), a separator, Print, a separator, the link as an `<a>` with `target="_blank"` and `rel="noopener noreferrer nofollow"`, and Copy link (the fixture's first and last separators are dropped). Copy link runs and closes the menu. From the keyboard Enter opens it on Print, the arrows move over the separator through the rows and never to the updated line, Enter runs a row and gives the focus back to the title, and Escape closes it the same way, with the focus ring showing. With no rows (`?rows=0`) the menu has only the updated line.
- At 360 px nothing overflows sideways: the home link stays 32 px, the title truncates before the main action, which is an icon (keeping its name), and "Read-only" is only for screen readers (1 px, still in the page). The menu opens inside the screen at 360 and 375 px. In dark mode the bar is dark with light text. With only `snapshot: {}` (`?bare=1`), the title is plain text with no chevron, the read-only mark shows, and there is no control. A docs artifact keeps the 40 px bar.
- With `OA_E2E_SHOTS=<folder>` it saves `snapshot-wide.png`, `snapshot-busy.png`, `snapshot-failed.png`, `snapshot-menu.png`, `snapshot-360.png`, `snapshot-360-menu.png`, `snapshot-375-menu.png`, `snapshot-360-dark.png`, `snapshot-dark.png` and `snapshot-bare.png` there.

**The agent at work on what its turn works on** (`shell-agent-turn.test.mjs`, Chrome only)

- A real daemon from source in a temporary home, the built Design type, and a session attached with `harness-kit` that owns an empty canvas.
- The session runs a turn about something else: the empty canvas keeps asking for an artboard and the Shell's top bar does not say the agent is working.
- The turn reads the canvas: the canvas says the agent is working, as the top bar does, before anything is written. The turn ends: the canvas asks for an artboard again.
- A Page that does not ask makes no reads of the agent status; once it asks during a turn that made it, it hears that the agent is working, and that it stopped once the turn ends; eight asks at once leave one read every ten seconds.

**A whiteboard request the session took from its inbox** (`whiteboard-ask-taken.test.mjs`, Chrome only)

- A real daemon from source in a temporary home, the built Whiteboard type in the Shell, and a session attached with `harness-kit` whose adapter holds what it is sent, so a request waits in the session's inbox.
- **Ask** on a board with a note sends a request: its row says Queued. The session's turn starts and its next tool call hands the request over: the row says Sent. The turn ends with no claim written on the board: the row says Done.

**The Ask pane with a session that runs on hooks** (`shell-ask-reply.test.mjs`, Chrome only)

- Hiding and reopening the pane keeps the draft. Alt+Enter adds a line. A reply to a send leaves any newer draft intact. Reloading clears the draft.
- A real daemon from source in a temporary home, the built Page type in the Shell, and an owner session with no adapter: its `UserPromptSubmit` and `Stop` hooks run through the command line (`open-artifacts hook --harness claude-code`), as its app runs them.
- A message sent from the Shell's Ask pane shows once after the send answers (the daemon's `request/state` says the request waits before that answer, which comes after the wake merge window). The turn takes it, and its `Stop` hook hands over the agent's last message (`last_assistant_message`): the reply shows once, under the message, which says "handled". After a reload, still one message and one reply. Before, the message and the reply showed twice, also after a reload.

**The owner state of a session that runs on hooks** (`shell-hook-presence.test.mjs`, Chrome only)

- A real daemon from source in a temporary home (`OPEN_ARTIFACTS_OWNER_GONE_MS` 20 s), the built Page type in the Shell, and an artifact a WorkBuddy session made through the tools; its `SessionStart`, `UserPromptSubmit` and `Stop` hooks run through the command line (`open-artifacts hook --harness workbuddy`), as WorkBuddy runs them.
- The Ask pane says Offline ("The session is offline") before any hook of the session ran; Idle ("WorkBuddy is idle") once its `SessionStart` ran; Working while a turn reads the artifact; Idle once `Stop` ends the turn; Offline again, with no reload, once no hook ran for the 20 s (the daemon's sweep tells the page). Before (issue #144), it said Offline all along: only an adapter's connection counted as online.

**Making an artifact without an agent** (`home-new.test.mjs`, Chrome only)

- A real daemon, started in the test's own process from source in a temporary home, and no agent session.
- The home page (the library page, at `/`): its **Docs** tile makes an untitled doc and opens the Shell on the doc's editor, not the empty state, and the doc has `doc/doc.json` and no owner; its **Design** tile makes an untitled design, owned by nobody, that opens on the empty state.
- Its **New** button (+), at the end of the tab row, lists **Folder** and a rule, then the types, the same as the tiles (no **New session**: this page starts none), then a rule and **Import from link…**; **Sheets** from it makes an untitled sheet, owned by nobody, and opens its editor.
- An empty whiteboard opens on the empty state with its hand-over prompt; **Start blank** opens its editor. An empty design shows no **Start blank**; its hand-over prompt tells the agent to ask the person what it should be when nothing says, and what the person types in **What should it be?** goes before that prompt. The prompt ends telling an agent on another home not to adopt the folder; the command line on a home of its own (its own daemon) adopting the url the prompt names is told the artifact is another home's (`not_found`, "Do not adopt the artifact's folder"), makes nothing there, and leaves the folder's `.artifact.json` and the artifact's owner as they were.
- A Design System made blank opens on its welcome page; **Start by hand** brings its Colors section into view.
- A blank doc no session owns: with no session online, its Ask pane offers the take-over prompt; a message sent from it waits in the unowned inbox, and a session that adopts the doc later gets it in that call's result, once.
- With a session online (a polling session attached in the test), the Ask pane lists it; **Hand over** makes it the doc's owner, and it gets what was sent at once.
- An empty doc no session owns is handed over on its own page: with no session online the page says so and the Ask pane (open by itself, the focus left on **What should it be?**) offers no second way; once a session is online the page lists it, and **Hand over** makes it the owner with one message: that the person picked it, what they typed, then the take-over prompt. The page then says the session has it, the pane's log shows what the person typed (not the whole prompt), and when the artifact is written (the type's starting files) the editor takes the empty state's place by itself, the pane still open.
- A fresh tab restores the same brief from the daemon’s Ask history without the original tab’s session storage.
- After closing and reopening Ask, Enter hands the draft to the selected session. If that session left, the person must pick again. A new session retains its selected app, model and effort across a close. Reopening during a pending hand-over and pressing Enter again starts just one session.
- A connected app that can start a session (a `createHarness` app with `startSession` and no session attached) is offered on the empty page as **New session in Starter App**; **Hand over** has it start one with what the person typed and the take-over prompt, the session it names becomes the owner, and the page and the pane say so.
- An app that also lists its models (`sessionModels`) shows a model picker under the hand-over picker, grouped by provider and on the app's default; a model with reasoning efforts adds an effort picker on that model's default, one without shows none. **Hand over** sends the model and effort picked to `startSession`; the next empty artifact starts on what was picked last, and a model with no effort sends none.
- An app with no adapter is offered through its profile's `start` (the person's own profile file, whose command is a script): **New session in Launcher App** lists **Default model** (where the picker starts, the profile naming none) and the profile's models with no effort picker, **Hand over** runs the command as one argument list (the model, the title and, after `--`, what the person typed with the take-over prompt), and the session id it prints becomes the owner.
- An app whose profile's `start` has `modelsFrom` (a local HTTP server standing in for the app, its port and token in a live hub file): **New session in Lister App** lists **Default model** and the models the server answers, in its order and with its labels, in place of the profile's own; the server got a `POST` with the hub file's token, and **Hand over** passes the id picked as `--model=`.
- An agent of an app that hosts several (Paseo; `OPEN_ARTIFACTS_PASEO` points at a stand-in script for its command line, whose daemon runs, with Claude available and Codex not): the picker offers **New session in Paseo · Claude** and not Codex; it lists **Default model** and the models `provider models` prints, a model's thinking options as its efforts on its own default (Medium). **Hand over** runs `paseo run --no-wait --json` with `--provider=`, `--model=`, `--thinking=`, `--cwd=` (the artifact's folder) and `--title=`, then, after `--`, what the person typed with the take-over prompt; the artifact keeps no owner until the new session adopts it. Skipped on Windows (the stand-in is a script with a `#!` line).
- The Ask pane hands over too while no session owns the artifact. Beside a written doc with a session online, **Send** gives way to the picker under the box: **Hand over** sends what is in the box with the artifact in one message, then **Send** is back, the box is empty and the log shows what went. Beside an empty design, the box asks what it should be, and Enter starts a new session in the app picked, on **Default model** (no `--model` is passed), with what was written before the empty artifact's prompt.
- A session seen lately of an app the daemon can wake is offered too (the person's own profile file with a `nudge` script, and a session the daemon remembered): the picker names it by the app, its folder and when it was last heard from, **Hand over** runs the nudge with that session and one message (the artifact is theirs, and how to take it over), the session owns the artifact, what was written waits in its inbox, and the pane goes back to **Send**.
- Once a session owns the artifact, the pane's picker sits beside **Send** and starts on its current session: Send goes to that session; another session online picked, **Hand over** moves the artifact and what is in the box goes to that one only; a new session picked with nothing written starts on a written artifact's take-over prompt and owns it. After each the picker is back on the owner.
- The Ask pane opens by itself beside an empty design no session owns, without taking the focus; closed by the person (**Hide**) it stays closed after a reload; opened again from the bar it takes the focus and opens by itself again after a reload; `?ask=0` keeps it closed. Beside a written doc (its editor) it does not open by itself.
- A blank dashboard no session owns opens on its format cards: a real click on Scrollyteller picks it; a CSV picked with **Import a file** is listed under its name, then as stored (CSV). A real click on **Build** sends one request, which waits in the unowned inbox (the format and the file's `/_blob/` url), and the page says **Waiting for an agent** with the format and the file's name and points to **Ask Agent**, where a toast used to say "Request prepared" and go. A session that adopts the dashboard gets the request in that call's result.

**The daemon's home page and its settings** (`home-settings.test.mjs`, Chrome only)

- A real daemon, started in the test's own process from source in a temporary home, with two artifacts made as two apps' agents make them (two harnesses).
- `/` (and `/index.html`) is the library page, listing both, under its title and two tabs: Artifacts (on screen, the library's tools at the tabs' end) and Settings; there is no gear. The Settings tab opens Settings on the first section (Sharing), the title and tabs staying and the library's tools gone, and the address becomes `/#settings/sharing` in a new history entry; another section takes that entry's place (`#settings/types`).
- `/#models` opens on Settings → Models, the address then `/#settings/models`; `/#settings/types` opens on Types. Opened that way, the Artifacts tab shows the library in the same entry (the address `/`, the history no longer).
- From the library: the Artifacts tab returns there and drops the hash; the browser's Back (the tab's history, from another section) returns there too, and Forward opens the section again.
- Settings → Access: new limits and **Save limits** write `limits` into `models.json` (`perArtifactPerHour`, `maxOutputTokens`), and a reload shows them.
- Settings → Types: a built-in type's switch turns it off (`settings.json`'s `disabledTypes`) and on again.
- The old home page's address: `/_open-artifacts/home/?from=bookmark#settings/types` lands on `/?from=bookmark#settings/types` (the daemon's redirect keeps the query, the browser the fragment) and shows Types; `/_open-artifacts/home/index.html` lands on `/`.
- An app that frames `/` with harness-kit's `embedLibrary` (bundled from source with esbuild, in a page on another origin; `harness`, `onOpenSession`, `onOpenArtifact`, `onReady`): `onReady` runs once (`home_ready`), the page lists only the artifact of the app's harness (its hello's `library`), and a click on that card calls `onOpenSession` with the owner session and the harness, then `onOpenArtifact` with the artifact.

**Settings → Sharing on the home page** (`home-sharing.test.mjs`, Chrome only)

- A real daemon, started in the test's own process from source in a temporary home, whose official site is a fake share service (`OPEN_ARTIFACTS_OFFICIAL_SITE_URL`; its discovery document offers read-only snapshots, with comments and edits to come), a second fake share service (Team Share), and a fake Link host (a live site).
- `/#settings/sharing` is the first section; it lists this network (no switch, no menu) and the official site (the default, signed out), each with what it offers in words (`Read-only snapshots · Coming soon: comment, edit`), the official site's **Manage my shares** link, and below the list the default site, automatic sharing (off and disabled: the default site takes snapshots only) and sharing to the web.
- **Add a site**: the fake's address, then its name, what it offers, its terms and privacy links and the upload sentence from its discovery document; a name of the person's own; the code to approve, the same one the fake holds; a change in the library while it waits (the list read again, the sign-in still under way); once the fake approves it the dialog closes and the site is listed third, signed in, and kept in `settings.json` (`sharing.sites.team.url`); "team was added." stays, with no error and no second wait on the finished sign-in.
- The official site's **Sign in** shows the code in its row and, approved at the fake, the account; **Sign out** and **Sign in** from the `…` menu do the same.
- **Make default** in the menu, and the Default site select (the sites one can share to), move the Default mark and write `sharing.defaultSite`.
- An artifact shared only on the official site (`shares.start`): the library's Sharing filter offers **On Open Artifacts** with its count; **Shared** lists that artifact only, and the list view's mark says `Shared on Open Artifacts`.
- Turning the official site off while it is the default and has a share asks first: the next default (Team Share) and **Only hide it** leave the share at the site; on again with nothing asked; off again with **Also stop this share** stops the share at the site and the count goes to nothing.
- With a live site added (the fake Link host), automatic sharing stays disabled for the snapshot-only default (Team Share, with the reason) and can be turned on once the live site is the default (`sharing.autoShare`); **Allow sharing to the web** off shows the note and writes `sharing.enabled: false`, then on again.
- Automatic sharing on again, **Remove** on the live default site: the dialog says removing it turns automatic sharing off; removed, the page says it is off (`sites.remove` answers `autoShareOff`), and `sharing.autoShare` is no longer `auto`.
- Screenshots of each step go to the folder `OA_E2E_SHOTS` names, when it is set.

**The MCP App view in a host on a public address** (`mcp-app.test.mjs`, Chrome only)

- A real daemon, started in the test's own process from source in a temporary home, with a user type `linked`: one static page. The test reads the view resource (`ui://open-artifacts/view.html`) and calls `ShowArtifact` over the daemon's `/mcp`, as an MCP Apps client does.
- A stand-in MCP Apps host: a page on 127.0.0.1 that Chrome is told is public (`--ip-address-space-overrides`), as Codex keeps its apps on a web address. It frames the view from a second such origin with the CSP of the view's `_meta.ui.csp` (or, with `?csp=codex`, the two CSPs of a Codex card: its sandbox's `frame-src 'self' https: data: blob:`, and the app's with every frame domain that is not https left out), answers `ui/initialize`, sends ShowArtifact's result as `ui/notifications/tool-result`, and answers `ui/open-link` in one of four ways (opens it, `isError`, never answers, offers no `openLinks`). It grants the page the Chrome permission for each network permission the view declares in `_meta["openai/ui"].permissions`, or denies it (Chrome DevTools `Browser.setPermission`).
- The view declares `loopbackNetwork`, and with it granted the static page shows inside the Shell inside the view; the view's notice stays hidden past its wait for the Shell's `shell_hello`.
- With it denied, Chrome blocks the frame (Local Network Access), and the view says the page did not show, naming its address, with Retry, Open in browser and the address to copy. Open in browser sends `ui/open-link` with `view_url`; the host opens it, so the notice does not say the page may not have opened. Once the permission is granted, Retry shows the page and the notice goes.
- When the host answers `ui/open-link` with `isError`, offers no `openLinks`, or never answers, Open in browser shows `view_url` to copy: at once on the host's answer, after the view's 3 s wait when none comes. Close hides it, and the page stays.
- The library (`ShowArtifact {}`, `?show=library`, skipped when the build has no library page): the view frames `/_open-artifacts/home/library/` with no bar, light as the host says, no notice. Clicking the `linked` card shows that artifact's Shell in the same view with no bar of the view's own, also past the wait for the Shell's answer: the Shell took the view's `host_hello` (`caps.home`, `caps.browser`), so its bar starts with a home button and has no close button, and its title menu offers Open in browser and no Open in new tab. Open in browser asks the host to open the Shell's address (`ui/open-link`); the home button goes back to the cards. Clicking a type tile makes one more artifact, titled "Untitled …" (or "未命名…"), and shows it, again with no bar.
- When the Shell in the view goes elsewhere itself, as Switch artifact and the close button do (`location.href` in its frame): switched to a second artifact, the bar names it, the Shell is not loaded again, and Send comments (`ui/message`, which the host offers) and Open in browser name the second artifact; closed to the home page `/`, the card shows it as its library, without the bar. In the library, with another app's adapter connected that declared its own host origin (so neither the library page nor the Shell takes the view's `host_hello`), an artifact the frame navigated to itself keeps the Shell's close button and no home button, gets the view's bar with **Library** back once the wait for the Shell's answer ends, and closing back to `/` hides it again.
- With a Codex card's CSP, the view hears the refusal (`securitypolicyviolation`) and says so before its 4 s wait for `shell_hello` ends: the app does not let the page's address show in the conversation, with Open in browser and the address to copy, no Retry, and the browser's own error page hidden. Open in browser sends `ui/open-link`, and the notice stays as it was after the wait.

**Everything through one forwarded port** (`one-port.test.mjs`, Chrome only)

- A real daemon, started in the test's own process from source in a temporary home; a TCP forward that gives it another port, as `ssh -L 4801:127.0.0.1:4800` does; and Chrome whose every request goes through a proxy that passes that one port only, this computer's own addresses too (`--proxy-bypass-list=<-loopback>`).
- A slides deck opened at `http://127.0.0.1:<forward>/a/<id>`: the Shell and the editor load (the rail shows the slide), the editor is reached as `slides.type.localhost` on the forward, and the browser never asks for another port of this computer.
- A page opened the same way: its inner shell (`page.type.localhost`) and its own origin (`<id>.frame.localhost`) come through the forward, and the agent's change to its `index.html` reaches the open page.
- Screenshots of both go to the folder `EVIDENCE_DIR` names, when it is set.

**Feedback from a page as MCP events** (`mcp-events.test.mjs`, Chrome only)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port) with the built Slides type, and MCP clients on the real stdio bridge (`open-artifacts mcp --events`, one process per session, `OPEN_ARTIFACTS_SESSION` naming it) speaking revision 2026-07-28: no `initialize`, each request's `_meta` naming the revision and declaring the Events extension (`io.modelcontextprotocol/events`).
- Session A: `server/discover` lists the extension, `events/list` lists `artifact.feedback`; a tool call makes a three-slide deck, and A's bridge exits.
- Session B opens `events/stream` with no cursor. In the Shell, the person comments on slide 3's heading with the deck's own comment tool (the composer says `Slide 3 › Close`), ticks **Send to Agent** and sends. B gets no event.
- A comes back and opens a stream with no cursor: exactly one `artifact.feedback` event, on the deck, for session A. A comment sent to the agent arrives as a request made from its thread: `reason` is `request`, `requests[0].label` is `Comment: Slide 3 › Close`, and `text` carries the words and the thread's location (`"slideIndex":3`); no structured field holds the slide's number.
- A stream from the cursor `notifications/events/active` gave before that event sends it again with the same `eventId`; A's next tool call does not carry it, and B still has nothing.
- A bridge without `--events` answers `server/discover` itself with `-32601`.

**Feedback as MCP events on a cloud host** (`host-mcp-events.test.mjs`, Chrome only)

- The real host (`packages/host`) on a free port with `OA_MCP_EVENTS=poll,push,webhook` and a pre-registered OAuth client (`OA_OAUTH_CLIENTS`), and an imported whiteboard. The owner signs in in Chrome; two MCP connections of theirs (A and B, each its own OAuth code flow with that session) speak revision 2026-07-28 over `/mcp`, declaring the Events extension.
- `server/discover` offers the extension and `events/list` lists `artifact.feedback` by `poll`, `push` and `webhook`. A reads the board with a tool call; B never touches it. A opens `events/stream` with no cursor (`notifications/events/active` comes first); both note their cursor with an `events/poll` of no cursor.
- On the cloud page the owner comments with "Send to <agent>" on (the box shows because A's token was just used). A's stream gets one `artifact.feedback` event on the board: its `artifact` has `id`, `url`, `title` and `viewUrl` and no `root`, there is no `session`, `from` is the owner, and `text` carries the comment's words. The suite prints the event.
- A's poll from its earlier cursor gets the same `eventId` again; B's poll from its cursor gets nothing; A's next tool call carries no feedback. A then closes its stream.
- By webhook: a receiver on `127.0.0.1` (an http server in the test; the app's origin is local, so http and a loopback address are allowed) and a third connection C that reads the board and sends `events/subscribe` with a `whsec_` secret. The answer (`sub_…` id, `refreshBefore` an hour on) comes only after the receiver got the `verification` envelope (`webhook-id` `msg_verification_…`, `X-MCP-Subscription-Id`, signed) and echoed its challenge.
- The owner comments again on another element: the receiver gets the `artifact.feedback` event as a POST (`content-type: application/json`, `webhook-id` `msg_…`, `webhook-timestamp`, `webhook-signature` `v1,…`, the subscription id); the signature is checked with node:crypto's own HMAC (not the host's code) and does not verify under another secret. The suite prints the POST's headers and body.
- The artifact's requests (`/api/open-artifacts.artifact?id=`, what the Ask pane reads) all say `taken`; C's poll from the cursor the subscribe answered gets the same `eventId`. `events/unsubscribe` answers; a second one is `-32023` with `kind: subscription`.

**Cloud host on a LAN, set up in advance** (`host-auto.test.mjs`, Chrome only)

- The real host on plain http under made-up private names: the app at `http://oa.lan:<port>`, each artifact at `http://<id>.oa-content.lan:<port>`. Without `OA_ALLOW_HTTP` and without a signing key: a private name is allowed both. Nothing resolves `.lan` here, so the daemon gets a `dns.lookup` preload (via `NODE_OPTIONS`) and Chrome `--host-resolver-rules`, both mapping `*.lan` to 127.0.0.1; the names are what decide whether http is allowed.
- `open-artifacts-host link-token --user <email>` prints the Link token once, with the `OPEN_ARTIFACTS_REMOTE` to set.
- A real daemon starts with only `OPEN_ARTIFACTS_REMOTE`, `OPEN_ARTIFACTS_REMOTE_TOKEN` and `OPEN_ARTIFACTS_PUBLISH=auto`. With no `remote add` and no browser, `remote list` shows the remote named after the host, signed in as the person, as the default. `remote status` says the connection is plain http and that publishing is automatic.
- An artifact created through the CLI's Artifact tool is answered with its local `view_url` and a note that it is being published by itself. A later `read` gives its web address on the LAN name. The token is not in the daemon's log.
- In Chrome, the owner signs in with the printed key and opens that web address: the Shell frames the page on its `*.oa-content.lan` origin, and it draws.

**Harness compatibility** (`harness-compat.test.mjs`; the Chrome cases are skipped, and say so, with `--no-browser`)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME`) with two user types: `note`, a static page, and `farstub`, a URL type at `http://0.0.0.0:<port>/far/{id}`. It counts as remote because 0.0.0.0 is not a loopback name, but a stub on this computer answers it.
- Two hosts are built in-process from the reference host's modules (`examples/harness-node`: `connectHarness`, `ScriptedAgent`, `wakeHandler`, `registerTools`):
  - `compat-frame` frames the Shell from host page origin A, with `embed.remote: deny`, rules, a `policy.roles` entry and a profile `title` (`Compat Frame`);
  - `compat-view` shows top-level views, with `embed.remote: allow`.
- (a) `open-artifacts doctor --harness compat-frame --session compat-1 --json`, run as its own process, passes every conformance step in order. Each step's verdict is `ok`, and what needs a person or a browser is `n/a`. The host gets exactly one `host.open` and one wake from the owner, and doctor removes its test artifact. The remote-type check finds the stub answering and warns that `compat-frame` denies it, naming the fallback. The stub is never sent a token.
- (d) `host.open` for a `farstub` artifact carries `remote` `{type, origins}` to the allow host. The deny host's `open` is never called, and the artifact is not reported as shown.
- (e) A host says in `hello` the runtime the DSH plugin declares (`runtimeOf()` of `plugins/dsh`, the built plugin folder). The daemon records it in `runtimes.json` with `update: bundled`, logs nothing as "not recorded", and `open-artifacts runtime status --json` lists the folder as a registered runtime of that harness. Skipped, and says so, when `plugins/dsh` is not built.
- (c) Without a browser, a top-level view's `host.open` carries a ticket and `embed_url` (`/a/<id>?oa_view=<ticket>`). The ticket is claimed from Node as the Shell would claim it, and a second claim gets 404. `shell.command` comes down the stream, and a posted event reaches the adapter as `shell.event`.
- (c) In Chrome, the Shell loaded at `embed_url` claims the ticket, says `shell_hello` through the daemon, and takes the ticket out of the address bar. A `host_hello` sent with `shell.command` gets `shell_ready` back as `shell.event`, and a second claim gets 404.
- (c) In Chrome, a page on an undeclared origin frames `embed_url`. The framed Shell still talks through the daemon: `shell_hello` and `shell_ready` reach the adapter, and the parent page hears nothing.
- (b) In Chrome, a host page on each of two 127.0.0.1 ports frames the Shell and answers `shell_hello` with `host_hello`. The Ask goes through the real mouse and keys.
  - On origin A, which is declared, a draft one byte over 8,000 bytes of UTF-8 (`MAX_ASK_BYTES`; it ends in an emoji) stays in the Ask pane, marked invalid, with Send off. With the last character removed it is sent: the Shell says `shell_ready`, and the Ask sends `comment_summon` with the whole text and wakes the owner session with the same text. That wake's request has the same text as `userText` and no `selectionSnapshot`, and `requestBubbles` (examples/harness-node) shows it as the owner's message. The Ask pane names the owner session by the profile title (`Compat Frame`), never by the id `compat-frame`.
  - On origin A again, the page sends `host_hello` with a dark theme and the accent `#ffee00`: the Shell's root gets `data-theme="dark"` and the three accent properties, the text colour `#0b1220` included. Then the Shell's next read of the declared list fails, and the page sends a light theme without an accent. The Shell's root is light, the accent the dark theme set is gone, and the Ask's `comment_summon` still carries the text: a failed refresh does not make the declared host undeclared. (Before the fix, the old accent stayed, and the host lost its texts.)
  - On origin B while A is declared, the page hears nothing after `shell_hello`, even though the Ask is sent and wakes the session.
  - On origin B once `compat-frame` has gone and no origin is declared at all, the page is taken (`shell_ready`), but `comment_summon` comes with empty text.
- The suite uses the workspace kit by default. To check a published kit, set `OA_E2E_HARNESS_HOST` to a copy of the reference host's `harness.mjs` next to that kit's `node_modules`. Both hosts then connect through the installed kit. The daemon, Shell and DSH check still use the current build. For example, after building the skill, run the following for the two preceding minor releases of 0.26.

  ```sh
  for version in 0.24.0 0.25.4; do
    host=$(mktemp -d) || exit 1
    cp examples/harness-node/harness.mjs "$host/" || exit 1
    npm install --prefix "$host" --ignore-scripts --no-save "@openartifactsai/harness-kit@$version" || exit 1
    OA_E2E_HARNESS_HOST="$host/harness.mjs" npm run e2e -- --only harness-compat || exit 1
  done
  ```

**Names from before the rename** (`legacy-wire.test.mjs`; (e) in Chrome, skipped, and says so, with `--no-browser`)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME`), met the way programs written for 0.22 meet it. Nothing goes through `@openartifactsai/harness-kit`: each case speaks the wire as the 0.22 kit, CLI or page did.
- (a) `GET /__open-artifact/health` answers 200 with `openArtifact: 1` (and `openArtifacts: 1`), as the 0.22 kit's `readDaemon` requires.
- (b) A WebSocket at `/__harness` that asks only for `open-artifact-harness` gets that subprotocol; `hello`, `session.attach` and `tools.call` work. A user type whose `artifact-type.json` keeps its hints under `openArtifact` (and `engines.openArtifact`) is created from by its `open-artifact://type/…` address. A request from the page reaches the adapter as `wake.deliver` with `source.kind` `open-artifact.event`.
- (c) A poller attaches at `POST /api/open-artifact.session.attach` with the `X-Open-Artifact-Harness` header, calls tools over `/mcp` with the 0.22 bridge's `X-Open-Artifact-*` headers and the Library API at `/api/open-artifact.artifacts.ask`, and `session.wait` at the older path hands it the wake with the older kind.
- (d) An `open-artifact://artifact/<id>` address in `Artifact {action: "read"}` and `ArtifactData` is the artifact.
- (e) In Chrome, a page that calls `window.openArtifact.use('db')` and one that imports `/_/openartifact:db` both write to the artifact's database, and the agent reads what they wrote.

**Pi** (`pi.test.mjs`, no browser; skipped, and says why, when `pi` is not on `PATH` or Node.js is older than 22.19)

- The real `pi` command loads the extension from `plugins/pi` (`pi -e plugins/pi`) against a real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME`, with a `note` user type). The model is a scripted local endpoint (OpenAI chat completions, streamed) named in the `models.json` of a temporary Pi agent folder (`PI_CODING_AGENT_DIR`, with `PI_OFFLINE=1`). Nothing reaches the network, and your own Pi settings, sessions and sign-ins are not read.
- (a) Print mode (`pi -p`): the model is offered Artifact, ArtifactData and ArtifactComments with the daemon's parameters, and its system prompt has the `<open_artifacts>` section. Its `Artifact {action: "list"}` call reaches the daemon: while the call runs, the daemon lists a `pi` adapter with a session in the test folder. The daemon's answer comes back as the tool result. The skill is written to `<home>/skills/pi/open-artifacts/SKILL.md`.
- (b) `Artifact {action: "read"}` of an artifact that does not exist comes back to the model as a failed tool result with the daemon's `not_found`. Arguments the schema refuses never reach the daemon, because Pi checks them against the daemon's schemas first.
- (c) RPC mode (`pi --mode rpc`, kept running): the session attaches at start, since a daemon runs. `open-artifacts doctor --harness pi --session <id> --json` passes every conformance step, and `session`, `tools`, `commands` and `wake` are `ok`. The doctor's wake (a request from the page, in the owner's words) starts a Pi turn whose last message is a user message with the doctor's text. The suite prints each step that is not `ok`.
- The collaborator's and the system's wakes (a custom message, never a user message), Esc during a call, the status, `agent.wrote` and the command are covered by the unit tests in `plugins/pi/test/`.
- `OA_E2E_PI_EXTENSION=<folder>` runs the suite against another copy of the extension, such as the staged `dist/npm/pi-open-artifacts` packed and installed with npm, to check the package as Pi users get it.

**OpenCode** (`opencode.test.mjs`, no browser; skipped, and says why, when there is no OpenCode 2: `OA_E2E_OPENCODE_BIN`, else an `opencode` on `PATH` whose major version is 2 or more, else on macOS the newest command line of OpenCode Desktop, `~/Library/Application Support/ai.opencode.desktop/cli/<version>-<arch>/opencode-cli`)

- The real OpenCode 2 runs as `opencode serve` on a free port of its own (`--hostname 127.0.0.1`, basic auth with `OPENCODE_SERVER_PASSWORD`), with the plugin folder `plugins/opencode` in `plugins` of its `opencode.jsonc`, against a real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME`, with two user types: `note`, and `sampler`, whose server (f) uses). The model is a scripted local endpoint (OpenAI chat completions, streamed), OpenCode's only provider (`@opencode/ai/providers/openai-compatible`); every tool is allowed. OpenCode gets its own `HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME`, `XDG_CACHE_HOME` and `TMPDIR`, with `OPENCODE_DISABLE_AUTOUPDATE`, `OPENCODE_DISABLE_MODELS_FETCH` and `OPENCODE_DISABLE_FREE_MODELS`: nothing reaches the network, and your own OpenCode settings, sessions and the background service OpenCode Desktop runs are never read or used. The suite makes its sessions and sends prompts and commands through OpenCode's HTTP API (`/api/session…`). The model decides each answer from the words of the prompt, not from the order of the requests; OpenCode's title requests (no tools) get a title, and (f)'s request (no tools either, its mark in the text) its answer. OpenCode and the daemon run in process groups of their own, ended when the suite ends.
- (a) A prompt whose model calls `Artifact {action: "list"}`: the model is offered Artifact, ArtifactData and ArtifactComments as functions of its own (not only inside OpenCode's Code Mode), each with the daemon's `inputSchema` exactly (`GET /api/open-artifacts.tools`), and its system prompt has the `<open_artifacts>` section. While the call runs, the daemon lists an `opencode` adapter with the `ses_…` session attached, live and `running`, in the test folder; the tool result is the daemon's answer to the same call. Once the turn ends, the daemon has the session `idle`.
- (b) `Artifact {action: "read"}` of an artifact that does not exist comes back to the model as a failed tool result (OpenCode's `{"error": {…}, "content": []}`) whose message is the daemon's error, `not_found`.
- (c) A session attached by a call and idle: `open-artifacts doctor --harness opencode --session <id> --json` finds no failure, every conformance step passes, and `session`, `tools`, `commands` and `wake` are `ok`. The doctor's wake (a request from the page, in the owner's words) starts a turn of that session whose last message is a user message with the doctor's text. The suite prints each step that is not `ok`.
- (d) With another app's command-line `open-artifacts` skill in `~/.agents/skills` (and an `e2e-probe` skill beside it), OpenCode lists `e2e-probe` and offers the plugin's skill, `<home>/skills/opencode/open-artifacts/SKILL.md`, as `open-artifacts` (`GET /api/skill`). `/open-artifacts slides a test deck` (`POST /api/session/<id>/command`) sends the request with that skill: the model gets `<skill_content name="open-artifacts">` written for OpenCode (its native tools, "Send to OpenCode"), with its base directory, and nothing of the planted skill.
- (e) The model makes a note with `Artifact {action: "publish", folder: "e2e-note"}`; once that turn ends, the daemon shows the session at work on nothing. In the next turn it calls only OpenCode's own `write` with a path relative to the session's folder (`e2e-note/index.html`): the file is written, and while the turn still runs the daemon shows the session at work on the artifact (`owner.working` in `GET /api/open-artifacts.artifacts`). Only a tool call naming the artifact, a wake or a reported write (`agent.wrote`) sets that, so it is the plugin's report of the write. The daemon reads the new file back.
- (f) A page asks a model (`sample`). Once the plugin is connected, the daemon lists OpenCode as a model source by its adapter (`GET /api/open-artifacts.models.list`: `way: "adapter"`, available, no streaming, no native tools, no images). The model makes a page of a `sampler` user type (`folder: "e2e-sampler"`), the person's permission is recorded for it with `harness:opencode` (`grants.revoke` with `provider`, as the page's AI models panel does), and its type's server, started by `artifacts.preview`, makes the page's call through the Type API with its own token (`type.sample`: three turns, user, assistant, user, `modelTier: "inherit"`, no cache). The scripted model gets exactly one request for it, through OpenCode's `generate.text`: one user message, no tools, on the session's model, holding the daemon's framing under `<system>` and then the three turns in order under `<user>` / `<assistant>`. Its answer is the call's `done` text, and OpenCode's session list is the same as before.
- (g) Pages in OpenCode Desktop, as one of its windows would see them (needs `npm run build`, or `npm run build -- --only opencode`, for the bundle). OpenCode lists the plugin with a GUI part (`GET /api/plugin`: `features.gui`) and serves its bundle, `plugins/opencode/dist/gui-experimental.cjs`, as it is (`GET /api/plugin/gui?id=open-artifacts`). The plugin's RPC `state` (`POST /api/rpc/open-artifacts/state`, a window's hello) answers the daemon's origin and library page. With a subscriber on OpenCode's event stream (`GET /api/event?types=rpc.open-artifacts.open`), the model's `Artifact {action: "open"}` of an artifact the session made reaches it as the RPC event `open` from the session's folder (the session, the page's `view_url`, its title, an id); answering it with `opened` (`POST /api/rpc/open-artifacts/opened`) makes the call say `opened: true` with no `opened_in`. Unanswered, the call says `opened: false` once the plugin's wait is over (`OPENCODE_OPEN_ARTIFACTS_OPEN_WAIT_MS`, 2 s here; 8 s otherwise). It runs last: the window's hello counts for minutes.
- The window part itself (`gui.test.ts`: the bundle evaluated as Desktop evaluates it, with fakes of its modules, a window's sessions and its browser pane) and the waits of the server part (`open.test.ts`) are unit tests in `plugins/opencode/test/`; OpenCode Desktop itself is not run.
- The collaborator's and the system's wakes (synthetic messages), the person's stop during a call, `edit` and `patch` (and `apply_patch`), renames and deleted sessions, several projects in one process and new sessions from a page are covered by the unit tests in `plugins/opencode/test/`; so are a page's model calls in detail (`sample.test.ts`: the folded prompt with tool calls and results, the model a round names, the session's for `inherit` and OpenCode's default, the effort as the model's variant, each kind of failure, and a cancel reaching `generate.text`).
- `OA_E2E_OPENCODE_PLUGIN=<folder>` runs the suite against another copy of the plugin, such as the staged `dist/npm/opencode-open-artifacts` packed and installed with npm, to check the package as OpenCode users get it.

**Runtimes across the rename** (`legacy-runtime.test.mjs`, no browser; skipped, and says why, without git, without the `v0.22.0` tag, or before `npm run build` and `node scripts/build-skill.mjs`)

- The plugins installed with Open Artifact 0.22 carry its harness-kit and daemon, which know a runtime by the old names. The suite runs that code itself: `packages/harness-kit`, `packages/protocol` and the daemon's `runtime.ts` and `paths.ts`, taken from the tag with `git show` into a temporary folder, with the old `OPEN_ARTIFACT_*` variables. The bridge packages are staged with `node scripts/build-npm.mjs --legacy --out <temporary folder>` and `npm pack`ed; a fake npm registry on 127.0.0.1 serves `@open-artifact/cli` (the bridge) and `@openartifactsai/cli` 99.0.0. Nothing reaches the network.
- (a) The 0.22 daemon's `updateRuntime` takes the bridge as an update of `@open-artifact/cli` (its `openArtifact.protocols`, the sha512 checked) and installs it in `<home>/runtime/<version>/`.
- (b) The 0.22 kit's `daemonStartPlan` picks that folder by its old entry, `scripts/open-artifact.mjs`, with the protocols of the `openArtifact` field. Its `startDaemonProcess`, with the home and port in `OPEN_ARTIFACT_HOME` and `OPEN_ARTIFACT_PORT`, starts this release's daemon: it writes `daemon.json` in that home, listens on that port, answers `/__open-artifacts/health` with the bridge's version, and runs from the installed folder.
- (c) The 0.22 kit's `readDaemon` and `ensureDaemon` find that daemon and reuse it. They read `/__open-artifact/health`: until the daemon answers that route, the case says so and is skipped.
- (d) The installed bridge, run through its old entry (`runtime status --json --check`, the registry in `OPEN_ARTIFACT_REGISTRY`), finds `@openartifactsai/cli` 99.0.0 as its update and asks the registry for no other package.
- (e) The built skill folder, registered in `runtimes.json` as an adapter of this release registers its runtime, is a candidate for the 0.22 kit by its old entry and `vendor/runtime.json`.
- The pieces (the shims, the bridge packages, the deprecations, a 0.22 runtime beside a new one, an update of the bridge, the old `.npmrc` scope, the profiles of 0.22) have unit tests in `scripts/legacy-runtime.test.mjs`, `packages/daemon/test/runtime-legacy.test.ts` and `packages/daemon/test/harness-profiles-legacy.test.ts`.

**The Doubao Work plugin** (`doubao.test.mjs`, no browser; skipped, and says why, before `npm run build` and `node scripts/build-skill.mjs`)

- The plugin the skill build writes (`skills/open-artifacts/vendor/agent-plugins/doubao/`, the same files as `dist/plugins/doubao/`), zipped with `writeDoubaoZip` as `node scripts/build-plugins.mjs` zips it, installed where Doubao Work copies a personal plugin's skill (`…/Application Support/DoubaoWork/…/.user_skills/open-artifacts/`, a path with a space) and run as Doubao runs a command: `node "<skill>/scripts/open-artifacts.mjs" …` in a task folder (`~/DoubaoWork/chats/<date>/<task>`) with `DOUBAO_OFFICE_AGENT_NAME`, `DOUBAO_SANDBOX_TYPE` and `MCP_VM_CONVERSATION_ID`, on a temporary `HOME` and `OPEN_ARTIFACTS_HOME`. The runtime it downloads is this build's `@openartifactsai/cli` (the built skill with the package's `package.json`, `npm pack`ed) on a fake npm registry on 127.0.0.1 (`OPEN_ARTIFACTS_REGISTRY`); nothing reaches the network. `note` is a static user type.
- (a) The ZIP has no problem by `doubaoZipProblems`: within Doubao's limits (16 MB, 1024 entries, 2 MB a file), `plugin.json` at this build's version, the icon, `skills/open-artifacts/` with `SKILL.md` (`name`, `metadata.generated-by`, the quoted command line), `reference/new-type.md` and the launcher (under 200 KB, importing Node's built-ins only); no `src/`, `test/`, hooks or `README.md`. `dist/plugins/open-artifacts-doubao.zip` is checked too when it is there.
- (b) `runtime-path` with nothing installed: no runtime, the version required, the home, and the registry the first call downloads from; the registry is asked nothing.
- (c) With `OPEN_ARTIFACTS_RUNTIME_UPDATE=off` a command exits 1 with how to install a runtime by hand (Open Artifacts Desktop, or `npm install -g @openartifactsai/cli@<version>`); the registry is asked nothing and no runtime is installed.
- (d) The first `artifact` call downloads exactly this version (the package metadata, sent gzip-encoded with the encoded size as `content-length` as registry.npmmirror.com sends it, then the tarball), says so on stderr (`正在下载…`, `已装好（sha512 已核对）`), installs it in `<home>/runtime/<version>/` with `.install.json` (the registry's integrity) and no staging folder left, and answers from a daemon of this version started from that folder.
- (e) An artifact made in the task goes in the task folder's `artifacts/<slug>` (the profile's `policy.artifacts: workspace`) and `list` shows it owned by `doubao:<MCP_VM_CONVERSATION_ID>`.
- (f) The second call downloads nothing; `runtime-path` names the installed runtime, its version and `shared`.
- (g) Run from the skill's own folder (`OPEN_ARTIFACTS_PLUGIN_DIR`, which the launcher sets), the artifact does not go in the skill folder.
- Choosing a runtime (the version floor, protocols, registered or shared, the pin), the registries (Open Artifacts' own, npm's configuration with Doubao's global npmrc, then npmjs), the fallback when a registry lacks the version or answers 404, a sha512 that does not match, two downloads at once, the machine policy, the environment the runtime gets (harness `doubao`, the skill folder, never Doubao's credentials) and the exit code are unit tests in `plugins/doubao/test/launch.test.ts`; the profile, the SKILL.md and each rule of the ZIP check in `packages/daemon/test/doubao-package.test.ts`.

**The MiniMax Code plugin** (`minimax.test.mjs`, no browser; skipped, and says why, before `npm run build` and `node scripts/build-skill.mjs`)

- The plugin the skill build writes (`skills/open-artifacts/vendor/agent-plugins/minimax/`, the same files as `dist/plugins/minimax/`), copied where MiniMax Code keeps a local plugin (`~/.minimax/plugins/open-artifacts`, under a temporary `HOME` whose path has a space) and run as MiniMax runs it. A hook is the command of `hooks/hooks.json` with its `${NAME}` filled in from the hook's environment, run by the system shell in the session's folder (`~/Projects/e2e-project`) from a read-only copy of the plugin, as MiniMax keeps one for hooks (`~/.minimax/v2/plugin-hook-cache/…`, its `MINIMAX_PLUGIN_ROOT`, with `CLAUDE_PLUGIN_DATA` and `PLUGIN_DATA` in `~/.minimax/v2/plugin-data/hooks/open-artifacts`), Claude Code's input on stdin (`hook_event_name`, `session_id`, `cwd`, `source`, `prompt`, `stop_hook_active`, `last_assistant_message`), and only the variables MiniMax passes on (`PATH`, `HOME`… and `MINIMAX_PLUGIN_ROOT`, `MINIMAX_PROJECT_DIR` and their Claude Code and Codex names): no `OPEN_ARTIFACTS_HOME`, so hooks and the MCP server use the default home under the temporary `HOME`, whose `settings.json` gives a free `serverPort`. The MCP server is `open-artifacts.mcp.json`'s command and arguments, `./` resolved against the plugin's folder, started once in the home folder with nothing that names a session. The runtime is this build's (the built skill, registered in the home's `runtimes.json`); nothing is downloaded and nothing reaches the network.
- (a) The plugin has no problem by `miniMaxPluginProblems` (MiniMax's limits, portable paths, the manifest, the MCP file, the hooks, the skill); its manifest is at this build's version, there is no `plugin.json` at its root, its `SKILL.md` is the skill's own, and it holds no `src/`, `test/`, `vendor/` or TypeScript; the launcher imports Node's built-ins only. `dist/plugins/minimax/`, when there, is the same files byte for byte.
- (b) The plugin's launcher (`runtime-path`) finds this build's runtime, `registered`, in the default home, and downloads nothing.
- (c) The SessionStart hook ends within its timeout (MiniMax's 10 seconds), starts a daemon of this version in the default home, and registers the session in its folder: `session.resolve` with no folder and no process answers that session.
- (d) The MCP server (`initialize`, `tools/list` with `Artifact`, `ArtifactData` and `ArtifactComments`) makes an artifact in the session's folder (`artifacts/<slug>`, nothing in the home folder), and `list` shows it owned by `minimax:<session_id>`.
- (e) A comment sent from the page (`artifacts.ask`, by the inbox) comes back in the next UserPromptSubmit hook as `{hookSpecificOutput: {hookEventName: "UserPromptSubmit", additionalContext}}`, once.
- (f) One sent while the agent works comes back in the Stop hook as `{decision: "block", reason}`; the Stop of the turn that went on (`stop_hook_active: true`) gives the next one the same way (the `claude-code` dialect) and prints nothing when nothing waits, so the turn ends.
- The plugin's files, the profile, the plugin the build writes, the hooks' answers on MiniMax's input and `mcp --no-workspace` (or `OPEN_ARTIFACTS_NO_WORKSPACE=1`) are unit tests in `packages/daemon/test/minimax-plugin.test.ts`; each rule of the check in `packages/daemon/test/minimax-package.test.ts`; the launcher both light plugins share (the harness, the plugin folder, MiniMax's credentials kept from the runtime, English lines, a hook that never downloads) in `packages/daemon/test/light-launcher.test.ts`.

**Agent apps and their plugin** (`agents.test.mjs`, no browser; skipped, and says why, on Windows or before `npm run build` and `node scripts/build-skill.mjs`)

- The built command line (`skills/open-artifacts/scripts/open-artifacts.mjs agents …`) on a throwaway HOME and `OPEN_ARTIFACTS_HOME`, with only the suite's environment: no agent session, no login shell (`OPEN_ARTIFACTS_AGENTS_LOGIN_SHELL=off`), no `.app` folders (`OPEN_ARTIFACTS_AGENTS_APP_DIRS=`), and fake `claude`, `codex`, `copilot` and `grok` on PATH (`lib/fake-agent-bin.mjs`). No real agent app runs and no daemon starts.
- (a) `agents list --json`: every app absent, the four command lines found, `node` new enough; no app command runs and the Open Artifacts home is not made.
- (b) `agents install` into the four apps from an older runtime (`OPEN_ARTIFACTS_AGENTS_RUNTIME`), each app's exact commands (Claude Code: `marketplace add`, `install`; Codex: `marketplace add`, `plugin add`; Copilot: `marketplace add`, `install`; Grok: `install <folder> --trust`); `installs.json` lists them. The list says `outdated`; `agents update --all` brings each to the built runtime (Claude Code `plugin update`, Codex `plugin add` again, Copilot nothing, Grok uninstall and install), and the plugin the app runs carries the built skill.
- (c) Cursor and Antigravity: `agents install` copies the plugin into their plugin folder with `.open-artifacts-install.json`.
- (d) `agents uninstall` of all six: the apps' registries are empty again (Copilot's key stays `false`), and `<home>/agent-plugins/` holds only `installs.json`.
- (e) `agents migrate codex` (the old name from a checkout: removed, then the new one installed), `agents remove-legacy claude-code` (a leftover old marketplace), `agents migrate cursor` (a folder copied by hand).
- (f) `agents skill install --global` (a whole copy in `~/.agents/skills/open-artifacts`), `--project <dir> --link .claude/skills --light` (a light SKILL.md whose commands run the global copy by a `~` path, with no home folder path in it, and `.claude/skills/open-artifacts` a relative link to it), `skill list --json` (both, the MCP entry, every global folder with the copy in it or none, the project copy's project and links, the count to update), `skill list` (each global folder installed or not, then the projects with their links), `skill remove` (the copy and its link); then `--project <dir>` with no `--light`: a whole copy with `vendor/runtime.json`, listed as `full`, and removed.
- (g) With `CLAUDECODE=1`, install, uninstall, `update --all` and `skill install` exit 1 with the person-only refusal and the command to run, and nothing runs or changes; `list` and `guide` still answer.
- (h) `agents prepare hermes` (Hermes found by its `~/.hermes` folder): the guide's first step is `guide-prepare` with the folder, `list` offers `guide, prepare`, and `prepare` is refused with `CLAUDECODE=1`; then it assembles `<home>/agent-plugins/hermes` (the built `plugin.yaml` and `__init__.py`, the skill's `runtime.json` at the built version, recorded in `installs.json`, no command run), a second `prepare` is `not_available`, the guide no longer says to prepare, a link `~/.hermes/plugins/open-artifacts` to the folder makes the plugin `current` and `managed`, and `doctor --harness hermes` reports it `ok`.
- (i) The apps that can also be set up by hand, from their files: Pi (`~/.pi/agent/settings.json` and its `npm/node_modules` folder: `current`, `npm`), OMP (inferred layout: `outdated`), Devin and ZCode (found by their folders, the plugin never reported: `detection-unknown`; Devin, without its command line, offers only `guide, prepare`), Orca (its `plugins.lock.json`, only on macOS: the old name, `legacy`, and the guide's command to remove it; elsewhere Orca is not found); without their command lines `update --all` runs nothing. Then with fake `hermes`, `pi`, `omp` and `devin` on PATH and, on macOS, fake `Orca.app` and `DeepSeek Harness.app` (`OPEN_ARTIFACTS_AGENTS_APP_DIRS`) with their command lines inside: the list's first actions are the engine's (OMP `update`, Devin `install`; ZCode stays `guide`); `update --all` updates OMP (`omp plugin install omp-open-artifacts@<built version>`); Hermes (linked in (h)) is uninstalled (`hermes plugins disable`, the link and the managed folder gone) and installed again (assembled, linked, its skill rendered into `~/.hermes/skills/open-artifacts` by the real `node` from the linked plugin, `plugins enable`, `config set`); Pi is removed and installed pinned (`pi install npm:pi-open-artifacts@<built version>`); Devin signed out is `sign_in_first` and leaves no folder, signed in it runs `devin plugins install --local -y <folder>` and shows `current` from `installs.json`; Orca that cannot be opened (its `orca open` times out) is `app_not_running`, the failed `Open the app in the background.` step first in both the JSON and the text; closed, `migrate` asks `orca status --json`, opens it (`orca open --json`) and is `needs_approval` with the fingerprint, changing nothing; running, `migrate --approve <fingerprint>` asks again, opens nothing, installs the pinned release and removes the old name; DeepSeek Harness runs `dsh plugin --profile desktop add dsh-open-artifacts@<built version>`, without checking that the app is quit, and its next step is `dsh-restart`. Then, without the app (on any system), npm's `dsh` on PATH (with a `pnpm` beside it) runs `dsh plugin --profile web add dsh-open-artifacts@<built version>` in its own `DSH_HOME`, and the next step is `dsh-profile-restart` for `web`.
- (j) WorkBuddy: a `codebuddy` on PATH (CodeBuddy Code's name) does not make it found. A fake command line named by `OPEN_ARTIFACTS_WORKBUDDY_BIN`, laid out as in the app (`cli/bin/<it>`, with `cli/product.json` naming the folder `.workbuddy-e2e`), which refuses to run without `CODEBUDDY_FORCE_LITE_WB_BUNDLE=1` and `CODEBUDDY_CONFIG_DIR`: the list finds it (`install, guide, prepare`); signed out (`fake-signed-out` in that folder) the install stops at `marketplace add` with `app_signed_out` and leaves no folder; then installed from an older runtime (`marketplace add <home>/agent-plugins`, `install open-artifacts@open-artifacts --scope user`, the step's command starting with the two variables, its files in `~/.workbuddy-e2e`, next `workbuddy-new-task`), `current` for that runtime and `outdated` for the built one; `agents update` runs `plugin update` and the app runs the built skill, which its plugin carries at its root (`SKILL.md`, `scripts/`, `vendor/`, no `skills/` folder); `agents uninstall` runs `plugin uninstall` and `marketplace remove`, and its registries, the managed folder's `workbuddy/` and `.codebuddy-plugin/`, and its `installs.json` record are gone.
- (k) Doubao Work, on macOS (elsewhere it is not looked for: not found, method `cli`, only `guide`, the `detection-other-system` note, `prepare` refused): found by a fake `DoubaoWork.app` (`OPEN_ARTIFACTS_AGENTS_APP_DIRS`), `absent`, with no `dbx` (the suite's `OPEN_ARTIFACTS_DBX_BIN` names a file that is not there, so the real `npx` never runs Doubao's command line) the `cli-not-found` note and `guide, prepare`; the guide's steps are `guide-doubao-prompt` (the message to paste, whose command, also its `args.command`, is `node "<built entry>" agents install doubao`, quoted; the text output prints it indented under its sentence), `guide-prepare-zip` (the command and the ZIP's path), `guide-doubao-upload` (the same path; the text names 插件 · 技能, + 添加 and 上传插件), then using it, the runtime download and 「看评论」; `prepare` is refused with `CLAUDECODE=1`, then writes `<home>/agent-plugins/doubao/open-artifacts-doubao.zip` alone (`step-zip`, next `prepared-zip-follow-guide`, no command run, recorded in `installs.json`): no problem by `doubaoZipProblems`, the same bytes as the skill's `vendor/agent-plugins/doubao/` zipped, the launcher in it and no whole skill, under 1 MB; the list then offers only `guide`, and a second `prepare` is `not_available`. The skill Doubao copies from it, at `~/Library/Application Support/DoubaoWork/Default/.doubaowork/agent_mode/workspace/.user_skills/open-artifacts/SKILL.md`, makes the plugin `current` at the built version (its `metadata.generated-by`), the guide ends with removing it, and `doctor --harness doubao` reports it `ok`; rendered by an older version it is `outdated` and the guide's upload step is `guide-doubao-update`. Then with a fake `dbx` (`lib/fake-agent-apps.mjs`, named by `OPEN_ARTIFACTS_DBX_BIN`; it keeps its sign-in and the personal plugins in `~/.fake-dbx/state.json`) and no Doubao copy: the list offers `install, guide`, and the guide starts with `guide-use-install`; `install doubao` signed out begins a sign-in and stops with `doubao_sign_in` (the `https://open.doubao.com/…` page and its user code; the device code in neither output, saved in `<home>/agent-plugins/.doubao-sign-in.json` with mode 0600; the ledger's record still the ZIP's); once approved, the next `install doubao` completes the sign-in with the saved code (`dbx auth login --complete`, the file gone, the code still not printed), uploads a new personal plugin named Open Artifacts at Doubao's 1.0.0 carrying the built `plugin.json`, says to start a new 本地电脑 task, records `method: cli` with the resource id and version, lists it `current` with the `doubao-upload-pending` note, and leaves no `.doubao-upload-*` folder. With that record deleted and Doubao's copy older, inside a Doubao Work session (`DOUBAO_OFFICE_AGENT_NAME`, `MCP_VM_CONVERSATION_ID`): `install claude-code` is refused (`doubao: DOUBAO_OFFICE_AGENT_NAME is set`), and so are `prepare doubao` and `update --all`; `update doubao --json` runs (the guard's one exception), pulls the plugin found by its display name and uploads its next version (1.0.1, still one plugin, the record's resource updated); with `CLAUDECODE=1` the same command is refused.
- (l) Kimi Work, on macOS (elsewhere it is not looked for: not found, method `cli`, only `guide`, the `detection-other-system` note): a `kimi` on PATH (Kimi Code's own command line) does not make it found. A fake `Kimi.app` (`OPEN_ARTIFACTS_AGENTS_APP_DIRS`) laid out as the real one, `Contents/Resources/resources/daimon-bundle/bin/kimi-daimon` with `resources/runtime/node` beside it: the list finds its command line (`absent`, `install, guide, prepare`). Installed from an older runtime, it runs only `kimi-plugin register-personal <home>/agent-plugins/kimi --share-dir <share> --json` (the step's command starting with `DAIMON_BUNDLE_NODE_BIN=<that node>`, which the fake needs to run), the registration in `~/Library/Application Support/kimi-desktop/daimon-share/daimon/plugin-market/personal/open-artifacts.json` naming the folder's real path at that version; the plugin is `current` and `managed` with the `kimi-install-pending` note, and the next step is `kimi-install-in-app`. The person's click (`clickKimiInstall`) installs it: `current` for that runtime with no note, `outdated` for the built one, which offers `update, guide` and no `uninstall`. `agents update` registers the folder again at the built version (`current`, the note `kimi-update-pending` naming the version Kimi Work still runs, next `kimi-update-in-app`); after the click, the copy Kimi Work runs is the built plugin: its `kimi.plugin.json`, `vendor/runtime.json` at the built version, the skill's `SKILL.md` and `scripts/` at its root, `icon.png`, and no `skills/` folder. `agents uninstall kimi` is `not_available`; the guide's steps are `guide-kimi-register`, `guide-run` (the command line inside the app), `guide-kimi-install` and `guide-kimi-remove`. Inside a Kimi Work chat (`KIMI_CODE_SESSION_ID`), `install claude-code` is refused (`kimi: KIMI_CODE_SESSION_ID is set`).
- (m) MiniMax Code (method `copy`): found by a fake `MiniMax Code.app` (`OPEN_ARTIFACTS_AGENTS_APP_DIRS`) on macOS, elsewhere by its data folder `~/.minimax`, which the list does not make (`absent`, `install`). Installed from an older runtime: one step, `step-swap`, puts the light plugin at `~/.minimax/plugins/open-artifacts` with `.open-artifacts-install.json` (`current`, `managed`, that version; next `minimax-new-session`; no command runs). The list from the built runtime says `outdated` (`update, uninstall, repair`); `agents update` (its text says to start a new session in MiniMax Code) leaves the plugin the skill carries (`vendor/agent-plugins/minimax`, the same as `dist/plugins/minimax` when that is built), byte for byte, plus the mark at the built version, with no problem by `miniMaxPluginProblems` and no `vendor/` in its skill. `agents uninstall` removes it and its `installs.json` record. After each action `plugins/` holds only `open-artifacts` (or nothing), and neither it nor `~/.minimax` keeps a `.open-artifacts.next-…` or `.open-artifacts.old-…` folder (MiniMax Code loads every folder of `plugins/`, so they are made in `~/.minimax`). With `MINIMAX_DATA_DIR` naming another folder, the install goes to its `plugins/` and `~/.minimax/plugins/` stays empty.
- Each driver's detection against the fixtures (the apps set up by hand beyond DeepSeek Harness are in `agent-apps-guides.test.ts`, with `prepare`, and Doubao Work's profile folders, its ZIP and a plugin Doubao would refuse, which is not zipped), what the engine runs for Hermes, Devin, Pi, OMP, DeepSeek Harness and Orca (`agent-apps-installs.test.ts`: install, update, uninstall, the old name, a step that fails put back, `sign_in_first`, a closed Orca opened in the background for an install, an update and an uninstall (and not when it runs), `app_not_running` when it cannot be opened or its status cannot be read, its status read as Orca prints it, DeepSeek Harness acting while it runs, npm's `dsh` (the web profile, pnpm needed, `dsh_desktop_profile`) and a `dsh` on PATH linked to the app's, `needs_approval` and `--approve`, `--replace`, dev installs never changed), WorkBuddy (`agent-apps-workbuddy.test.ts`: its command line only inside its `.app`, its folder from `product.json`, its files, the commands and the two variables they run with, the marketplace from another folder, `app_signed_out`, a printed `✘ Failed`, the steps by hand, the skill at the plugin's root), Doubao Work (`agent-apps-doubao.test.ts`: where `dbx` is found (a `dbx`, the `npx` beside a new enough `node`, `OPEN_ARTIFACTS_DBX_BIN`, Windows' `npx-cli.js` and `npx.cmd`), a sign-in begun, completed and expired with the device code never shown, a sign-in page that is not Doubao's refused, a new plugin and an update found by its display name, one of that name that is not this plugin, an upload Doubao refuses, a `dbx status` that does not match rolled back, pending then loaded then outdated, a broken copy installed again, `prepare` in every state, the prompt, and the guard's one exception), Kimi Work (`agent-apps-kimi.test.ts`: its command line only inside `Kimi.app` or named by `OPEN_ARTIFACTS_KIMI_BIN`, on macOS, and the Node.js it runs with; its share folder from `KIMI_SHARE_DIR`, `daimon-storage.json` or the default; registered and not installed, installed, off, outdated and pending an update; a registration from another folder (`--replace`) and an install with no registration (`kimi_installed_elsewhere`, refused before it runs); what Kimi refuses (`kimi_refused`, the folder taken back) and a failed step; the steps by hand), MiniMax Code (`agent-apps-minimax.test.ts`: found by its `.app` or its data folder; that folder from `MINIMAX_DATA_DIR`, `MAVIS_DATA_DIR`, the folder its settings moved it to (its desktop store, the Chinese build's, on Windows `%APPDATA%`) or `~/.minimax`; installed here, outdated, newer, copied by hand, another plugin, a link it skips (`minimax-link-skipped`), Open Artifacts in another folder of `plugins/` (`minimax-name-taken`); the new folder built and the old one set aside in the data folder, watched during the build and before the commit; a failed update put back, a failed copy; the steps by hand), the states, actions and notes, the apps' quirks, the refusals (another source, the daemon in use, a link, another plugin's folder), the folder swap and its rollback, finding programs, the skill copies and the assembly being `dist/plugins/<name>/` byte for byte are unit tests in `packages/daemon/test/agent-apps-*.test.ts`.

**Type servers in worker threads** (`node-threads.test.mjs`, no browser)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME` on a free port) with `OPEN_ARTIFACTS_NODE_CHILDREN=threads`, the mode an Electron app with its `RunAsNode` fuse off ends up in. Its built-in types are copies of `slides` and `docs`; a host connects with `createHarness`.
- (a) `/__open-artifacts/health` reports `nodeChildren` `{mode: threads, reason: env}`; `open-artifacts doctor --json` has the `node-children` check saying worker threads; the daemon log says the mode once.
- (b) Slides: create, open (the server is ready in a thread: `(thread N)` in the log, no pid), publish a slide, the `view_url` answers 200 and `check` works.
- (c) Docs: created through the `create` call and read back.
- (d) A type change (the manifest touched, `builtin/.changed` written) stops the docs server through its `SIGTERM` handler (`--- exit 0` in its log); the next call starts a new thread.
- (e) `SIGTERM` to the daemon: it waits for its threads and exits 0, `daemon.log` has `daemon <version> stopped (SIGTERM)` once, every server log ends with `--- exit 0`, `daemon.json` and the lock are gone, the ports refuse connections and no process is left.
- Not covered here: a real Electron utility process (it was checked by hand, see `docs/integrating/runtime.md` and `examples/harness-electron/README.md`, the stop on quit included) and the other six built-in types in threads.

**Where new artifacts go** (`artifacts-location.test.mjs`; (i) in Chrome)

- A real daemon (`open-artifacts daemon run` from source) with a temporary `HOME` and `OPEN_ARTIFACTS_HOME` and no settings, real Git checkouts (`git init`, `git worktree add`), and the `open-artifacts` command line run in them as an agent's session would (`artifact '{…}'`) and as the person would (`config set`). `note` is a static user type, so nothing has to be built. Skipped when `git` is not installed.
- (a) With nothing set, a session of an app without a profile makes the artifact under the person's Open Artifacts folder, `~/OpenArtifacts/<project>/<slug>`, from a folder deep in the checkout: the project's folder carries `.open-artifacts-project.json`, the result says the files are outside the working folder, `git status` is clean, and the session lists it again.
- (b) A session of an app whose profile keeps artifacts in the workspace (`--harness claude-code`) makes it in the checkout's `artifacts/<slug>`; the daemon writes `artifacts/.gitignore`, so `git status` stays clean. An `artifacts/` folder that was already there gets no `.gitignore`.
- (c) `location: "workspace"` and `location: "home"` move one artifact either way (a workspace asked for is not hidden from git); `folder` still wins; an unknown `location` is `invalid_argument`.
- (d) `open-artifacts config set artifactsLocation home` comes before the app's default, `workspace` leaves git to show the folder, and `config unset` gives the default back. Run inside an agent's session (`CLAUDECODE`), `config set` is refused and nothing is saved.
- (e) `config set … --project` writes `.agents/open-artifacts/settings.json` at the top of the checkout from a folder deep in it; its `artifactsDir` is used; `trustedProjects`, `homeWorkspace` and `cloud` in that file are listed as ignored and change nothing. `config set … --local` comes before the file without touching it, and `config unset … --local` leaves the person's file empty.
- (f) A linked worktree is the same project: both make their artifacts in the same folder under the Open Artifacts folder, a new session in the worktree lists both, and a session in another checkout lists none.
- (g) Two checkouts with the same folder name get two folders (`app`, `app-<4 hex digits>`), each stable for its project, and neither session lists the other's artifacts.
- (h) `open-artifacts doctor --json --harness claude-code` in a checkout: `artifacts-location` says the workspace and that it is the app's default; after `config set artifactsLocation home --local` it is a warning that names `claude --add-dir <the Open Artifacts folder>`, which goes away once `~/.claude/settings.json` lists the folder under `permissions.additionalDirectories`; `--harness pi` needs nothing. A project file with `trustedProjects` makes `project-settings` a warning naming the key, and nothing fails.
- (i) In Chrome (skipped without it or without the built home page), the daemon's home page (the library page): every card of a session's artifact names its project by the folder's name; **Sort and filter** → **Project** tells two projects of one name apart by the folder each is in and says how many artifacts each has, none picked; picking one shows that project's artifacts only (kept in the Open Artifacts folder, outside the checkout), and picking it again brings the rest back.

**Names from before 0.23** (`legacy-home.test.mjs`, no browser)

- Open Artifacts was "Open Artifact" before 0.23; a person's machine still has its names. Each case runs a real daemon (`open-artifacts daemon run` from source) and the `open-artifacts` command line with a temporary `HOME` of its own; `note` is a static user type. Skipped when `git` is not installed. `run.mjs` removes every `OPEN_ARTIFACT_*` variable from the suites' environment, and `lib/cli.mjs` from a type's command line, since every process still reads them; this suite sets them itself.
- (a) A library made by a daemon and put in the old home, `~/.agents/open-artifact`, with no `~/.agents/open-artifacts`: a daemon with no home named moves it to `~/.agents/open-artifacts`, leaves a link (a junction on Windows) at the old place that leads there, says so in `logs/daemon.log`, and still lists its artifact; `daemon status` from a later process names the new home.
- (b) Every variable by its old name only (`OPEN_ARTIFACT_HOME`, `OPEN_ARTIFACT_HOME_WORKSPACE`, `OPEN_ARTIFACT_USER_TYPES`, …), as an adapter of 0.22 sets them: the daemon and the command line use that home and make the artifact in that Open Artifacts folder, and nothing is made under `HOME`.
- (c) A checkout whose settings file has the old name, `.agents/open-artifact/settings.json`: its `artifactsDir` is used from a folder deep in the checkout and `config list` names it as the project's; `config set … --project` writes to that file and makes no `.agents/open-artifacts/`; a `.agents/open-artifacts/settings.json` added later comes before it.
- (d) Both `~/.agents/open-artifact` and `~/.agents/open-artifacts` are folders: the daemon uses the old one and moves nothing (a file in the new one stays), its log says both exist, `daemon status` names the old home, and `doctor --json`'s `home` finding is a warning whose fix says to keep one of them.

**Workspace confinement** (`workspace-confinement.test.mjs`, no browser)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME`) started with `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1`, as a sandboxed agent host runs it. The built-in `docs` and `whiteboard` run from the built tree; `note` is a static user type, so the daemon serves its folder itself. Next to the workspace sits an `outside` folder with a secret file.
- (a) A `folder` outside the workspace (absolute, or `..`) and a caller with no workspace are refused with `not_granted`, and nothing is made; `folder: "inside"` makes the artifact at the workspace's real path.
- (b) Links in an artifact folder that lead out (a folder link and a file link): a publish through them writes nothing outside, a `read` returns nothing from outside, and the static page's `/_root/` answers 404 for them while it serves the artifact's own `index.html`.
- (c) Action arguments: upload's `file`, docs `import`'s `file` (a path or a `file:` URL) and `export`'s `out` outside the workspace, or through a link in the workspace that leads out, are refused with `not_granted` before the type's server sees them, and no file is written; the same calls with files in the workspace work.
- (d) ArtifactData: `file_path` and `out_file` outside the workspace (absolute, or `..`) are refused and nothing is written or imported; `out_file: "out/n1.json"` lands in the workspace. A `set` with a stale `if_match` answers `conflict` with `executionStatus: "not_executed"`, and the document is as it was.
- (e) An artifact made at the workspace's top (`folder: "."`) is listed for another session in that workspace; a session in another workspace sees nothing of it under `mine` or `all`.
- (f) The workspace moved away and a new folder made at its path, with a planted `index.html`: `read`, `publish` and `call` answer `not_granted`, the planted file is not overwritten, the static page answers 404 and the zip is refused.

**A picture on a whiteboard, uploaded by an agent** (`agent-upload.test.mjs`, no browser)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME`) runs the built whiteboard; the agent's every step is a tool call, as the board's skill gives it.
- (a) `Artifact {action: "publish", url, file_path, asset: true}` (no `files`) answers `invalid_argument`, its `fix` names `Artifact {action: "call", url, name: "upload", args: {file: "<absolute path>"}}`, and nothing lands in the board's folder.
- (b) `call upload` with a PNG's absolute path keeps its bytes in `_blobs/<id>.png` and returns `/_blob/<id>`; an `image` element with that `src` passes `check`, and reading it back gives the same `src`.

**A reconnect hands back what the host did not take** (`reattach-inbox.test.mjs`, no browser)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME` on a free port) with a static `note` type, and a host connected through `createHarness` whose `wake` turns every request down (as Cindy does for a collaborator's comment). Requests are sent as the Shell's Ask sends them (`artifacts.ask`). Between cases the daemon is stopped and started again on the same port, and the kit attaches the session again by itself.
- (a) A request sent while the host turns it down waits in the inbox. After the restart the kit's re-attach takes it, `wake` turns it down again, and the kit puts it back (`inbox.return`; the daemon log says so). The session's next tool call has it in `messages`, and the call after that does not.
- (b) After another restart, `ArtifactComments wait` answers with the request that was put back at once; a request sent during a second wait is taken by that wait (`via: "wait"`).
- (c) What was put back is on disk: the daemon restarted again before any tool call still has it, and the next call has it once.

**watch ends with the app that started it** (`watch-exit.test.mjs`, no browser; skipped on Windows)

- An app (a small Node script) starts `sh -c "node open-artifacts.ts watch --harness claude-code"` the way Claude Code runs its monitor, with stdin the null device and no daemon (watch waits for one).
- (a) While the app and its shell run, watch keeps running.
- (b) The shell is killed outright: watch exits.
- (c) The app is killed and its shell stays (as a monitor does on Windows): watch exits, and the shell ends after it.

**An agent's page in Orca** (`orca-open.test.mjs`, no browser; skipped on Windows)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME` on a free port) with `OPEN_ARTIFACTS_BROWSER=orca`, so the browser step does not open the page, as on a Remote Orca Server with no screen. `OPEN_ARTIFACTS_ORCA` names a stand-in for Orca's command line (a `#!` script) that keeps its arguments, its folder and the `ORCA_*` variables it got, and answers with Orca's `--json` envelopes. The daemon is started with a stale `ORCA_WORKTREE_ID`, `ORCA_CLI_CWD` and `ORCA_PANE_KEY`, and an `ORCA_USER_DATA_PATH`. The agent is the `open-artifacts` command line run in its folder as a Claude Code session (`artifact '{…}' --harness claude-code`); `note` is a static user type, so nothing has to be built.
- (a) `Artifact {action: "open"}`: `tab list --worktree active --json` lists only another daemon's artifact, so `tab create --url <view_url> --worktree active --json --focus` runs, and the result says `opened_in: "orca"`. Both runs are in the agent's folder, and the only `ORCA_*` variable they got is `ORCA_USER_DATA_PATH`.
- (b) The same artifact again: its tab is listed, so `tab switch --page <its id> --worktree active --json --focus` runs and no second tab is made.
- (c) A second daemon with `OPEN_ARTIFACTS_BROWSER=none`: `Artifact open` answers `opened: false` with the link, and the stand-in is never run.

**An idle agent in an Orca terminal, woken by the daemon** (`orca-wake.test.mjs`, no browser; skipped on Windows)

- A real daemon (`open-artifacts daemon run` from source, in a temporary `OPEN_ARTIFACTS_HOME` on a free port), started with a stale `ORCA_PANE_KEY`, `ORCA_WORKTREE_ID` and `ORCA_CLI_CWD` and an `ORCA_USER_DATA_PATH`. `OPEN_ARTIFACTS_ORCA` names a stand-in for Orca's command line (a `#!` script) that keeps its arguments, its folder and the `ORCA_*` variables it got, answers `worktree ps --json` with one agent row for the hook's pane (address `term_e2e`) whose state it reads from a file the test writes, and accepts `terminal send`. The agent is a Cursor session: its hooks are `open-artifacts hook <event> --harness cursor` run in its folder with `ORCA_PANE_KEY` set, and it owns a `note` artifact (a static user type). Requests are sent as the Shell's Ask sends them (`artifacts.ask`).
- (a) `open-artifacts config set orca.wakeIdleAgents on` (macOS has a screen, so `auto` would not type); `config get` reads `on` back, and `orca.wakeLine` is the default line.
- (b) After `hook sessionStart`, a request lands in the session's inbox. While the agent is `working`, `worktree ps --json --agent-wait --limit 10000` runs and nothing is typed. Once it is `done` (for 5 s, by `stateStartedAt`), `terminal send --terminal term_e2e --text <the default line> --enter --json` runs once, and the log says `orca wake: typed the wake line for cursor:cursor-e2e`. Every run is in the agent's folder, and the only `ORCA_*` variable it got is `ORCA_USER_DATA_PATH`. Eight seconds later Orca is still read and nothing more is typed.
- (c) `hook postToolUse` hands the agent the request; the daemon logs that the session took its messages, Orca is not read for the next eight seconds, and there is still one line typed.

**Where the owner's export goes** (`shell-away-export.test.mjs`, Chrome only)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` (so the computer's Downloads folder is the run's own) on a free port; a host connects with `createHarness` and opens a deck in the Shell. Chrome downloads into a temporary folder.
- From a browser on the daemon's own system, "Current slide as image" in the Shell's Export tab lands in the computer's Downloads folder, and the browser downloads nothing.
- From a browser whose user agent names another system, the same row is the browser's own download, and nothing lands in the computer's folder.
- A second daemon started with `OPEN_ARTIFACTS_DOWNLOADS=browser`: the browser downloads on the daemon's own system too.

**Sharing from the Share panel's site cards** (`shell-web-share.test.mjs`, Chrome only)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port, its official site the fake share service (`lib/fake-share-server.mjs`, through `OPEN_ARTIFACTS_OFFICIAL_SITE_URL`; its discovery document names commenting as `upcoming`, its `GET /api/v1/me` names editing as an `upgrade` with a plans page, and its viewers, `0.1.0` and `0.2.0`, are all older than the runtime), a second fake as a site to add, and automatic updates a moment after an edit (`OPEN_ARTIFACTS_SHARE_AUTO_MS`); a host connects with `createHarness` and makes three decks, one with a file over the fake's per-file limit.
- `webshare.start` and `shares.start` with the agent header are refused (`not_granted`), and nothing reaches the service.
- The cards: this network first, then the official site marked Default; every card starts closed, as one row with its state ("Only this computer", "Not signed in · …") and Share, and no body. Opened by their rows, the official card offers Sign in.
- The rows line up: general access's title starts where the line under it does and its icon is level with it, the Sign in row's sentence and icon are level with its button, and with nothing to say neither card has a footer (no space under its last row). Sign in and Copy link are pills with the same grey fill as the rows' icons.
- This network from the first card: general access "Anyone on your network" (real mouse), the viewer link has its address, the Share button counts one place and its tooltip names it, the plain-HTTP note shows, Stop sharing is red; Stop sharing, confirmed, takes it back and the count goes.
- Signing in on the official card: the device code shows, the test approves it at the fake, and the card shows who is signed in and the site's page of every share. No token is in the page. Signed in from the open card, the confirmation comes by itself (no Share… to press). Before it is shared the card is calm: one locked line ("Edit: paid feature · Upgrade · Comment: coming soon", Upgrade to the plans page), no access block and no link rows; once shared, its links: viewer available, commenter "Coming soon", editor "Paid feature" with Upgrade.
- The confirmation (the card's first step, with no Share… before it) shows the daemon's facts (the file count, the terms and privacy links, the allow-copy box), and no refusal although every viewer is older than the runtime: the facts name the newest, `0.2.0`, and the fake holds the share with it. Sharing with the box unticked: while the upload is held at the fake, the card says how many bytes of the whole have gone ("Sending 1.2 KB of 9.8 KB…", not files); then the link shows, the fake holds exactly the files the facts counted (no history, no agent files) with copies off, the link answers 200, and the Share button counts it.
- An edit: the card says the share is behind; Update now sends the changed slide alone.
- Both kinds of upload written into the folder (a bare `_blobs/<id>` with its record `<id>.json`, and `_blobs/<id>.mp4`): after Update now the fake holds each at `_blob/<id>` with its folder path as `source` and its media type (`image/png`, `video/mp4`), and the record at its own path. The fake refuses a manifest whose `_blob/<id>` has no `content_type`.
- Update automatically: a later edit reaches the fake by itself. Allow copies changes the share at the fake.
- Delete from the title menu (real mouse): the confirmation says, in a paragraph of its own, that the link stays live; cancelled.
- Stop sharing, confirmed: the link answers 404, and the Share button's count goes.
- The deck with the large file: opening the official card brings the confirmation, which says it is too large, with no Share button, and nothing is shared.
- Add a site…: the second fake's address, Check: its name, what it offers, the sentence that artifacts go to its host and are kept by whoever runs it, and its terms; Add and sign in, the code approved at that fake: its card comes third, open, with its confirmation already there.
- A deck shared on the added site, then the site turned off through `sites.settings`: its card goes, a "Still shared on Team Share" line stays (Copy link, Stop sharing) and the Share button still counts it; Stop sharing on the line takes the link down.
- `open-artifacts config set share.enabled false`: an artifact that is not shared has no Share on its row, and opening the card brings no confirmation, Share… or Sign in; the shared one keeps its link and Stop (no switches), and Stop still takes the link down.
- With `OA_E2E_SHOTS=<folder>`, screenshots of the panel at each step go there.

**The Share panel and a site with both ways of sharing** (`shell-share-live.test.mjs`, Chrome only)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` on a free port. Its official site is the fake share service, whose discovery document names the fake Link host of the daemon's unit tests (`packages/daemon/test/fake-host.ts`, on another origin, with `share` and `pages` on and `guests: false`) as its live API; a second fake service is added as `team` and signed in through the API.
- Three sites, nothing shared: every card is one row (a shared card too: its state is in the row, its link only once it is opened); this network (a page cannot be shared on it) says why ("Can’t be shared on the network yet: Page stays on this computer"), with no Share; the others have Share. A card opened by the person stays open across the panel's polls; opening the signed-in third brings its confirmation, closing takes it away, and Cancel leaves one sentence and Share….
- Every page of this suite opens menus with the mouse; one opened while the Shell's tab is behind the sign-in page (`scope_missing`) used to open nothing (see `shell-share-menus.test.mjs`).
- The two-way card: "The version I update" and "Live", a line each. Signed in for snapshots from the card, the snapshot's confirmation comes by itself; picking Live takes it away and says signing in for live is a second approval at the live origin, whose address the code box names; approved at the Link host, the live confirmation comes by itself and the account row names both people. The home page's Settings → Sharing then shows one account line per way ("The version I update: signed in as Pat", "Live: signed in as Kim").
- Sharing live: the confirmation says only people signed in can open it with the link; general access "Anyone signed in with the link" (picked from the menu) reaches the host, and the links say people must sign in.
- `scope_missing` (the host takes the `share` scope away while the access menu is open): "Sign in again to manage access from here", nothing changed on the site; its button signs in again (approved at the host) and access changes from here again.
- A snapshot turned live: the confirmation's three lines from `ShareFacts.convert` (the original, the earlier link leading to the live artifact, signing in); then one live card with "The earlier link leads here" and the snapshot's address, which the fake service redirects. Back: the confirmation's three lines; then a snapshot again at the same link, nothing left on the host.
- The service refuses `live_url` once: the live share stands, said under the card as "Done, with one thing left:" in the page's own words for the warning's code (`warningDetails`), not as an error. With the host offline, turning back stops before anything changed and says where, from the refusal's `current` ("It stopped at reading the latest from the site: …"); once it answers, it goes through.
- Picking the other way on a card with a confirmation open swaps it for that way's, and back.
- `upgrade_required` (the host's plan for the account changes while the confirmation is open): "Sharing live on Open Artifacts needs another plan." with Upgrade to the site's page; nothing is published, and Live is greyed with Upgrade.
- The plan ended on a live share: the card says the site keeps it read-only, with the daemon's words, Upgrade and "Turn back into a snapshot", whose confirmation says it is shared at a new link; confirmed, it is a snapshot and gone from the host.
- In Chinese (`--lang=zh-CN`): 我更新的版本 / 实时, and the conversion's 改为实时？.
- With `OA_E2E_SHOTS=<folder>`, pictures of the panel at each step go there.

**The Share panel's menus, and people by email only** (`shell-share-menus.test.mjs`, Chrome only)

- A real daemon from source in a temporary home, the built-in site off; the fake Link host (`share`, `pages`) added as `lab`, whose live sharing takes people by email address only (`capabilities.live.people: ['email']`). A page shared live there with `ann@example.com`, and a whole domain added to it at the host (a kind the site no longer shares with).
- The general access menu, a member's role menu and the role of the people added: each opened with the mouse 20 times (pressed and let go at once, after 8, 16, 40 and 120 ms, and as `page.click` sends it; at the middle, the edges and the corners), open and still open 350 ms later, closed with Escape. Then the access menu once more with the Shell's tab behind another one (a tab that draws no frames): the press opens it. Before the fix that press opened nothing: the menu library opens on the press inside an animation frame, which a hidden tab never runs.
- The people field: placeholder "Email address", "This site shares with people by email address only." under it; `@example.com` refused in the panel with nothing asked of the host; `bob@example.com` added, and the host has him.
- In Chinese: 邮箱地址, the line under it and the refusal, and the domain member's line.
- The domain member: greyed, "No longer has access: this site does not share with whole domains now", no role menu, only Remove; Remove (asked) takes them off at the host.
- With `OA_E2E_SHOTS=<folder>`, pictures of the panel go there.

**The Share panel of an artifact in shared library folders** (`shell-share-folders.test.mjs`, Chrome only)

- The title menu shows the current folder and can move an artifact into a shared folder without publishing it.
- A real daemon from source in a temporary home whose official site is the fake share service with folders (`lib/fake-share-server.mjs`, `folders: true`; its discovery says `snapshot.folders`), signed in as the command line does. "Harbour guide" holds the Lighthouse and the folder "Coast walk", which holds the Tide chart; both folders are shared as snapshots. The Tide chart was shared on its own first (the service has it as `link`); the Lighthouse went up with its folder (`folder`).
- The Tide chart's card: "In the folder “Coast walk” and 1 more" (the nearest folder first), a link to `/#folder/<id>` that opens the library on that folder, and the switch "Its own link", on.
- Stop sharing asks "Stop everywhere" or "Keep it in its folders"; kept, the service has it as `folder`, the card is still shared and the switch is off ("Reached only through its folders."); the switch on gives it its own link again (`link`).
- The Lighthouse: "In the folder “Harbour guide”", its address inside the folder, the switch off; Stop has one choice, Stop everywhere, and says it leaves its folders too; Cancel changes nothing.
- In Chinese: 在文件夹「Coast walk」里（还有 1 个） and 独立链接.
- With `OA_E2E_SHOTS=<folder>`, `panel-folder-line.png`, `panel-stop-question.png` and `panel-folder-line-zh.png` go there.

**Sharing library folders from the library page** (`home-folder-sharing.test.mjs`, Chrome only)

- A real daemon from source in a temporary home whose official site takes folders both ways: as snapshots on the fake share service (`lib/fake-share-server.mjs`, `folders: true`) and live on a fake Link host (`packages/daemon/test/fake-host.ts`, `folders` and `pages` on) named by the discovery document's `live.api`. Signed in for each way as the command line does. "Harbour guide" holds the Lighthouse and the folder "Coast walk" (the Tide chart); "Night ferries" holds the Lantern list and the folder "Stars"; two artifacts are made in a second workspace, the project "garden".
- **Share** on the folder's page opens its sharing: the site's card, not shared; **Share** asks first. The confirmation offers Live and Snapshots, says the subfolder goes with it, and (snapshots picked) shares; while the service holds the uploads the card shows the upload as the daemon's `folders/progress` events say; then the card is shared, its link `<service>/f/<id>`, which the service serves; the service has the folder, its subfolder and both artifacts. The folder's card on the library has the Shared mark.
- The Lighthouse, uploaded with the folder, has no page of its own: its own link answers 404 at the service, and its view's `webShare.url` is its address inside the folder (`<service>/f/<folder>/<share>`, which the service serves). **Delete** in its menu on the folder's page warns with that address, never its own link; Cancel deletes nothing.
- Moving an artifact into the shared folder asks with Cancel, **Move only** and **Move and share**: Move and share files it and sends it; Move only files it and leaves it out (`unsent: 1`), and the folder's page says "One artifact here is not shared on Open Artifacts yet." with **Send now**, which sends it.
- **Do not share with the folder** in an artifact's menu: the card has the Not shared mark and the share's `excluded` has it; its menu then puts it back, and so does the sharing dialog's list of what is left out.
- **Edit description…** in the folder's menu and **Set as folder home page** in an artifact's: the description is under the name, the artifact has the Home page mark; the card says the shared copy is behind, and **Send now** sends both (the service's folder has the description and the home page's share).
- **Delete** of the shared folder says it is shared and opens its sharing instead.
- The filter menu with one project chosen offers **File this project’s artifacts in a folder**: the folder "garden" takes the project's two artifacts, follows it (`follow: suggest`) and its menu has the follow choice; an artifact made in the project later is suggested on its page, and **Add** files it.
- Live: the confirmation's Live says who can open it; the card is shared live; the Link host has the folder with its subfolder, and the daemon's share has the artifact.
- In Chinese, the sharing dialog of the shared folder (分享“Harbour guide”, 停止分享).
- **Stop sharing** (asked first), both ways: the card is not shared again, the service's folder is revoked and the Link host's is no longer the computer's.
- `OA_E2E_SHOTS=<folder>` saves `folder-confirm.png`, `folder-sharing-progress.png`, `folder-sharing.png`, `folder-card-shared.png`, `folder-delete-inside-link.png`, `folder-move-dialog.png`, `folder-strip-unsent.png`, `folder-home-page.png`, `folder-strip-suggested.png`, `folder-confirm-live.png` and `folder-sharing-zh.png`.

**The cloud host's Share panel with people by email only** (`host-share-people.test.mjs`, Chrome only)

- The real Node host with `OA_SHARE_PEOPLE=email` and one imported doc; the owner signs in with the printed address. The Shell's boot says `cloud.people: ['email']`.
- The Share panel's field says it takes email addresses only; `@example.com` is refused with no request but GETs sent; `bob@example.com` is added.
- A library folder made through the Library API: `folder.share` answers `people: ['email']`; on the folder's page (`/f/<id>`) its Share dialog's field says the same, refuses `@example.com` with no request but GETs, and adds `cat@example.com`.
- With `OA_E2E_SHOTS=<folder>`, a screenshot goes there.

**Making a copy from a copy link** (`share-copy.test.mjs`; the last case in Chrome)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port, its `share.endpoint` the fake share service; a host connects with `createHarness` (an app that shows pages itself) and makes a deck with a picture whose name has a space and an upload in `_blobs/`. The person shares it (`open-artifacts account login`, `open-artifacts share <id> --yes`), so the copy is made from what the daemon uploaded.
- The sites see it too: `open-artifacts site list --json` has `local` and `official` first, then the fake's address as a site of its own (from the older `share.endpoint`), the default one, signed in for snapshots, one artifact shared there; `share <id> --status --site <it>` shows the snapshot and its link; `artifacts?sharing=shared` lists the deck with that one share in `shares`.
- `open-artifacts import <copy link>`: a new artifact with every file of the share, byte for byte (the upload back at `_blobs/<id>.png`), a marker with a new id and nothing else. Every file was asked for with `sec-fetch-dest: empty`, with no token and no cookie, and the daemon log has the audit line naming the link. Its page answers.
- `open-artifacts import <share page link>/ --folder <dir>`: the copy is made in that folder; a second time the folder exists and the command fails.
- `Artifact {action: "import", source}` over `/mcp` in the host's session: the result has `open: "now"`, the host is asked to show the copy at its `view_url`, and the session lists it.
- In Chrome, the copy's page shows its slide.
- Copies turned off (`share <id> --no-copy`): `copy_not_allowed` with a fix, no file read and nothing written. Sharing stopped (`share <id> --stop`): the command says nothing is shared at the link and exits 1.

**A snapshot the share service took down and restored** (`share-restore.test.mjs`, no browser)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port, its `share.endpoint` the fake share service; a host connects with `createHarness` and makes a page, and the person shares it (`open-artifacts account login`, `open-artifacts share <id> --yes`). The fake takes it down (`takeDown`) and restores it, with its files kept (`restore` with `kept`: live again on the same revision) or without (`pending`).
- Taken down: the link answers 410, `share <id> --status` says "Its link … was taken down by the share service: <reason>.", and the Share panel's view (`shares`) has no snapshot on the fake's card and the ending (`removed`, the link) under its site.
- Restored with its files: the link answers 200. `share <id> --status --json` has the share back (the same id, link and revision, `behind` false, `ended` null, `remote.status` `live`); the text says "<id> is shared: <link>" and nothing about a takedown; the panel's view shows the snapshot at that link and no ending; the daemon log says it was shared again. `share <id> --update` sends a new revision to the same share.
- Taken down and restored with its files again, then shared again with nothing asked first (`share <id> --yes`): the same share and link, a new revision, still one share at the fake, the panel's card at that link.
- The sites' way: `share <id> --refresh --site <it>` shows "ended (removed)" after a takedown, and the snapshot shared at its link once restored with its files.
- Restored without its files: `--status` says to share it again to make the same link live, the link answers 404, and `share <id> --yes` makes it live again (200) with no second share.
- Taken back after a restore with its files (`share <id> --status --json` has the share again), then taken down and restored without them with nothing here asking in between: the link answers 404; `share <id> --status --json` has no share, `ended` `removed` at that link and `remote.status` `pending`; the text says "<id> is not shared to the web.", that the link was taken down, and to share it again to make the same link live, and nothing says it is shared; the panel's card has no snapshot and the ending under its site; the daemon log says it was removed and restored without its files. `share <id> --yes --json` answers the same share and link, the fake has one share for the page, live on that revision, and no pending share; the link answers 200.
- Then an artifact of a shared library folder, on a second daemon whose official site is the fake with folders (`folders`, a discovery document): two pages in a folder shared as a snapshot (`folder create <name> <ids…>`, `folder share <id> --yes`), each with no page of its own (`visibility` `folder` at the fake). Taken down and read again (`share <id> --status`): `folder share <id> --status` says "left out: <id>", and the folder at the fake answers only the other page.
- Restored with its files and read again (`share <id> --status --json`: the same share, `ended` null): the folder is sent again by itself, its tree at the fake holds the page again (still `visibility` `folder`, live, no second share), `folder share <id> --status` leaves nothing out, and the daemon log says the folder takes it again.
- Taken down, read again, and the folder sent (`folder share <id> --update --yes`, after a change to the other page): the fake's tree no longer holds it. Restored with its files, then the folder sent again before anything here asked: the share is still `live` (the fake revokes a `folder` share that a tree drops), the tree holds it, and `share <id> --status --json` has it back.

**Importing from a link on the home page** (`library-import-link.test.mjs`, Chrome only)

- Delay the download and switch folders. Verify the original destination, the Open notice, and the sharing confirmation when the destination is shared.
- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port, its `share.endpoint` the fake share service, beside the fake claude.ai (`lib/fake-claude-server.mjs`); a host connects with `createHarness` and makes a page, and the person shares it (`open-artifacts account login`, `open-artifacts share <id> --yes`). No agent makes the copies: the person does, on the daemon's `/`.
- **Import from link…** is the last item of the heading's **New** menu (+), after a rule (**Folder** comes first, then a rule, then the types), and the heading has no button of its own for it. It opens a dialog whose input has the keyboard. **Make a copy** is off with no link; `hello` shows the hint ("This is not the link of an artifact shared to the web, or of a design canvas, slide deck, design system or page on claude.ai.") and keeps it off; the copy link turns it on, and Enter makes the copy: a new artifact with the page's file, byte for byte, and a marker with a new id, which opens in the page's place (`/a/<id>`). The daemon log has the audit line naming the link.
- Copies turned off (`share <id> --no-copy`): the dialog says "Its owner does not allow copies of it." as an alert, the input has the keyboard again with the link in it, no file is read, nothing is added and the page stays on `/`. Escape closes the dialog, and the keyboard is back on the **New** button.
- A paste on the page with nothing focused: other text does nothing; the share page link (with spaces around it) opens the dialog with the link in it, Make a copy on. A click on the scrim closes it. The copy link dropped as `text/uri-list` (past a `#` comment line) opens it too, the page taking the drag and the drop; Cancel closes it.
- With the built Design type (skipped without it), a canvas on claude.ai whose artboard names an upload the fake does not have: its link (with the `#page-…` fragment) turns Make a copy on with no hint, and the copy is made, but the dialog stays: a `role=status` paragraph says "Made a copy of “Spring Menu Poster”, but not everything came over:" and the daemon's note naming `/_blob/gone_1`, the input is off with the link in it, Open has the keyboard in Make a copy's place and Close in Cancel's, and the page is still on `/`. The import's answer (`copied_from` the page without its fragment, the note), the list (one new design, owned by nobody, in the person's Open Artifacts folder, with `project/canvas.json`; its card on the page) and the daemon log's audit line say what was copied. Enter on Open opens the copy (`/a/<id>`).
- A whiteboard on claude.ai (its share holds only Claude's editor, its `SKILL.md` named `whiteboard`): the dialog says "Only design canvases, slide decks, design systems and pages can be copied from claude.ai, and this is another kind of artifact. A Claude doc, sheet, whiteboard or dashboard keeps its content on claude.ai, so bring it over another way: export a doc's tabs as Word or Markdown from its Export menu and import them into a doc here; export a sheet as CSV and import it into a sheet here; download a whiteboard as a PNG and drop it on a whiteboard here; ask an agent to rebuild a dashboard here." as an alert and gives the input back; a canvas whose content origin answers 403: "Nothing is shared publicly at this claude.ai link: its owner shares it only with people they chose, it is gone, or the link is wrong." Nothing is added to the list or to the Open Artifacts folder.
- A claude.ai link pasted on the page opens the dialog with it, Make a copy on; Escape closes it and nothing was read from the fake claude.ai.
- With the built Slides type (skipped without it), a slide deck on claude.ai (`project/deck.json` and two slides in Claude's own format, the second naming an upload the fake has): its link makes a copy that leaves nothing out, so the dialog closes and the copy opens in the page's place (`/a/<id>`). The import's answer (`copied_from` the page without its fragment, no notes), the list (one new slides artifact, owned by nobody, in the person's Open Artifacts folder, with `deck.json` byte for byte and both slides) and the daemon log's audit line say what was copied, and the slides editor shows the deck: two slides in the rail, the cover's heading on the stage.
- A page of one file on claude.ai (its `_files.json` refuses; `/_f/<ver>/` serves the document, claude.ai's runtime block right after its `<head>`, no capability asked for): its link makes a copy that leaves nothing out, so the dialog closes and the copy opens in the page's place (`/a/<id>`). The list has one new page, owned by nobody, in the person's Open Artifacts folder, named from its `<title>` ("Reading list"), whose `index.html` is the document without the runtime block; the daemon log has the audit line; the page shows its heading, and nothing of claude.ai's runtime is set or asked for.

**Library folders on the home page, and on a site's library** (`library-folders.test.mjs`, Chrome only)

- Share on a card opens the panel once. Closing the artifact returns to its folder. Delete from its title leaves the files in place and offers Undo in that folder.
- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port; a host connects with `createHarness` and makes three pages. The person files them with the mouse and keyboard on the daemon's `/`, and every step is read back from the daemon (`folders`, `artifact`).
- **Folder**, the first item of the **New** menu (+), opens a dialog whose input has the keyboard; Enter makes the folder, and its card is on the home page. The card opens the folder's page (`#folder/<id>`, the name as the heading, "empty" said); there **New folder** comes after the types (before Import from link) and makes a folder inside it.
- An artifact's **Move to** submenu lists No folder (ticked) and the folders as a tree; one moves it: off the home page, onto the folder's, and said in a `role=status` line. A folder's **Move to…** dialog has the folder itself, a folder inside it and the top level off (a click on one says why, as an alert); another folder takes it.
- Chrome's own drag and drop (`page.dragDrop`): an artifact dropped on the heading stays where it was, and the link import dialog does not open; dragged onto a folder's card, the card shows it takes the drop (`data-drop=over`, the dragged card faded, no card's hover buttons showing) and the artifact is filed there. On a folder's page, an artifact dragged onto **Artifacts** in the path leaves the folder.
- **Rename** from the path's menu changes the heading and the daemon's name; **Pin** from the card's menu pins it and the card shows it. A search is flat: folders and artifacts from inside folders, each saying the folder it is in.
- `#folder/<id>` opened directly shows that folder with its path (`Artifacts / … / name`); a folder card, then Back, returns to it; Artifacts in the path is the home page, and Back the folder again. **Delete** of a folder that holds things says where they go and moves its folder and artifact up to its parent; the page shows the parent.
- Each page gets a thumbnail (a 1200×630 JPEG, posted to `artifacts.thumbnail`) before the cases run. A folder's card that shows one is as tall as an artifact's card, picture and all (the cards themselves, not their grid cells, which the grid stretches to the row), in the light theme and the dark; in the list view a folder's row is as tall as an artifact's. In both, the folder's mark (the drawing itself, not only its box) is as big as an artifact's glyph.
- `OA_E2E_SHOTS=<folder>` saves the home page, a folder's page, the Move to submenu, a drag, the list view and the dark theme.
- **As a site's library hands it to a person** (no daemon): `fixtures/library-site/main.tsx`, bundled with esbuild and served on a free port, mounts the real page and store over routes kept in memory and shaped as a site answers (roles, folders shared with the person, a shared folder that answers a move with `move_preview_required` until it carries the preview's digest, a host with `shareFolder` and `folderLink`); `window.site` keeps what the page asked.
  - A viewer's artifact has Pin, Copy address and Share… only (the owner's has Rename, Move to and Delete too); a viewer's and an editor's folder have Pin, Share… and Copy address only (the owner's: Rename, Edit description…, Move to…, Delete too). Neither the viewer's artifact nor folder can be dragged; the person's own artifact dragged onto the viewer's folder makes it `data-drop=shut` and asks nothing.
  - Someone else's folders say "Shared with you" on the home page; the person's shared folder has the Shared icon, the private one "Only you" for a screen reader. Move to lists Mine (Only you), Team (Shared), a rule, the "Shared with you" heading, then each shared folder with "By {name}", the viewer's one off.
  - Move to into the shared folder: "Change who can open My notes?" with what it gains, Cancel focused; Cancel moves nothing (one move asked, no `confirm`). A drag onto it asks again; **Move artifact** sends the move with the digest and the artifact is on the folder's page.
  - **Share…** in a folder's menu and **Share** on its page call the host; its page has "Only you" or "Shared" beside the title. The viewer's folder's page has no New button and an empty page that says only that it is empty.
  - `OA_E2E_SHOTS=<folder>` also saves `shared-home.png`, `shared-move-to.png` and `shared-confirm.png`.

**Library folders on a site's home page** (`site-folders.test.mjs`, Chrome only)

- A ZIP goes to the folder where the upload started. Check the move preview, cancellation and retry, and the title menu of owners, viewers and people who can see only one artifact.
- The real Node host from source behind the test sign-in proxy (`lib/proxy.mjs`, the `header-auth` example), a temporary data folder and free ports. Three people, each in a Chrome of their own: Ann (the owner of everything), Bob (a folder is shared with him) and Cat (she only gets a link), and a fourth Chrome signed in to nothing. Ann's three whiteboards are uploaded through the import route. Every step is read back from the site's Library API as the person concerned.
- Ann's home page: the library page's **New** menu holds **New folder** only (a site makes no artifact there; Upload does); Enter in its dialog makes the folder, and its card is on the home page. An artifact's **Move to** files it there. The folder's menu says **Delete** (what is in it moves up), an artifact's **Move to trash**. The folder's card opens its page at `/f/<id>`; Back goes to `/`, Forward to `/f/<id>` again, and the address loaded afresh opens on the folder.
- On the folder's page, **Share** opens the folder's Share dialog (the Shell's Share panel parts): Ann adds Bob as a viewer, the site has him, the dialog lists him, Escape closes it. Bob's home page shows the folder as "Shared with you"; on its page his artifact's menu has Copy link but no Rename, Move to or Move to trash, his Share dialog only says who has access, and the artifact opens in its Shell (200, role viewer).
- Moving another artifact into the shared folder asks first ("Change who can open …?"); Cancel moves nothing and Bob does not get it; confirming files it and Bob lists it. Moving it out asks again; then the site answers Bob 403 at its address and his browser shows "No access". The site's first answer to such a move is a 409 with its preview, which the page sends again confirmed.
- In the dialog, general access set to **Anyone with the link** shows the role links (the viewer link turned on if it was off). Cat opens the viewer link (`/s/<token>`) and lands on `/f/<id>` with the folder's artifact (through the page that asks first when the browser's visit is not a plain one). Ann turns that link off in its menu; the site then answers Cat 403 at `/f/<id>` and at the artifact, and her list has it no more.
- A folder made inside the shared one (New folder on the folder's page): its Share dialog lists Bob under "From folders above", through the folder above by name, read only.
- The Chrome signed in to nothing at `/f/<id>` goes to `/auth/sign-in` with `return_to=/f/<id>`.
- Ann gives the folder a description from its menu (**Edit description…**) and makes an artifact its home page from the artifact's menu (**Set as folder home page**): the description is under the folder's name, the artifact has the Home page mark, and the site keeps both (`folders`). Her menus have no entry about sharing from a computer (no left-out entry), and the page has no strips. Bob, a viewer, at `/f/<id>?list` (with a home page, `/f/<id>` opens it to read) sees the description and the mark, and has neither entry in the artifact's menu nor Edit description in the folder's.
- `OA_E2E_SHOTS=<folder>` saves `site-home-folders.png`, `site-folder-page.png`, `site-share-owner.png`, `site-member-home.png`, `site-move-confirm.png`, `site-share-inherited.png` and `site-folder-home-page.png`.

**A library folder's own pages on a site** (`site-folder-pages.test.mjs`, Chrome only)

- Guests stay in the shared reader. A signed-in owner can open Share from the list, reload and return to that same list, including for a folder with a home page.
- The real Node host from source behind the test sign-in proxy (`lib/proxy.mjs`, the `header-auth` example), twice: a site that lets guests in and one with `OA_GUESTS=false`. Ann's four whiteboards come through the import route; through the Library API she makes "Team" (with a description) holding Alpha and Beta, "Drafts" inside it holding Gamma, leaves Delta outside, and turns on the folder's viewer link.
- The reading view, `/f/<id>/<artifact>` (Chrome 1280 wide): the served page's title is "Folder" with no Open Graph tags; the rail has the folder's name (a link to `/f/<id>`), its description, All contents (`/f/<id>?list`), the way to Ann's library, and the tree: Drafts first, then the artifacts by title, the one shown marked and Drafts closed. The Shell starts beside the rail, not under it. Opening Drafts and clicking Gamma goes to it with Drafts open on the way; Alpha back again. Delta (not in the folder) goes back to `/f/<id>`, which for Ann is the library page in the folder, as `?list` is.
- In a window 420 wide: no rail; a bar with the folder's name and "2 / 3"; it opens the drawer (a popover) with the artifact shown marked; its close button closes it; Next goes to Beta ("3 / 3"), and Next is off there.
- A Chrome signed in to nothing opens the folder's link, gives the name "Kim" and lands on `/f/<id>`: the listing the site writes (the name, the description, every artifact of the tree as a link, no way to a library); an artifact in it opens in the reading view. The site lists Kim as a viewer guest.
- Ann's Share dialog for the folder (also in Chinese): Kim under "People who joined", the role as words with no role menu, general access "Anyone with the link"; Remove asks first, the site and the dialog drop Kim, the dialog stays open, and Kim's next visit to `/f/<id>` goes to sign in.
- A home page set with the site's `folders.update` (as its library page sends it): `/f/<id>` opens it in the reading view, first at the top level of the rail; `/f/<id>?list` is still the library page.
- On the site with `OA_GUESTS=false`: the folder's dialog says "Anyone signed in with the link" (its share view says `signIn: true`); the folder's link answers someone not signed in with a redirect to sign in that comes back to the link, in the browser too.
- `OA_E2E_SHOTS=<folder>` saves `site-reading-wide.png`, `site-reading-narrow-drawer.png`, `site-guest-listing.png`, `site-folder-dialog-guest.png`, `site-folder-dialog-guest-zh.png` and `site-folder-dialog-signed-in-only.png`.

**Copying a design canvas, a slide deck, a design system or a page shared on claude.ai** (`claude-import.test.mjs`; the third, fifth, ninth, eleventh and thirteenth cases in Chrome)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port, with the built Design, Slides and Design System types and the Page type (the deck's, the design system's and the page's cases are skipped without theirs) and an Open Artifacts folder of its own (`OPEN_ARTIFACTS_HOME_WORKSPACE`); a host connects with `createHarness` (an app that shows pages itself). The fake claude.ai (`lib/fake-claude-server.mjs`) serves a canvas with Claude's editor files beside its `project/`: two artboards (one in `flows/`), an image note, and three uploads named in its files, one under claude.ai's id (`upl_Photo-1`), one under an id of 32 hex digits, and one the content origin no longer has. Its listing gives each file's size and sha256, and each artboard is served with claude.ai's runtime block after its `<head>`, which the copy leaves out before checking it.
- `open-artifacts import <link with a #page-… fragment>`: a design artifact named from the canvas's title, with `copied_from` the page without its fragment, five files and one note naming the missing upload. Its folder holds the three `project/` files, `_blobs/<id>.svg` under its own id and `_blobs/<sha256's first 32>.png` for the other, byte for byte, and a marker; no `artifact-type/`, `SKILL.md` or `index.html`. The renamed upload's references (in the artboard and in `canvas.json`'s note) point at its new id; the others are kept. The page was read once, then `/_f/current/`, `_files.json`, the `project/` files and the uploads, all GETs with no token and no cookie, and nothing of Claude's editor. The daemon log has the audit line, and the copy's page answers.
- `Artifact {action: "import", source}` over `/mcp` in the host's session: a design (`type_url` `open-artifacts://type/design`) in a folder of its own, with `open: "now"`, the note in `notes`, the host asked to show it at its `view_url`, and the session listing it. An artifact whose content origin answers 403 at `/_f/current/` (not shared publicly): `not_found` with a fix, nothing read past `/_f/current/`, and no folder written.
- In Chrome, the copy's page in the Shell: the design editor shows both artboards with the titles `canvas.json` gives them, each drawn in its frame from the copy's files; the upload renamed loads at its new `/_blob/<id>` (48 px wide), the other at its own (24 px), and the missing one does not; nothing is asked for under claude.ai's id or from the fake, and the page has no other problem.
- A slide deck on claude.ai, with Claude's editor files beside its `project/`: `deck.json` (v4, with `title`, `cover` and `order`), two slides in Claude's own format (one `<section id>` a file, its style inline), the second naming an upload under claude.ai's id (`upl_Chart-1`), and a design system's copy (`project/ds/acme/tokens.json`). `open-artifacts import <link>` and then `Artifact {action: "import", source}` each make a slides artifact (`type_url` `open-artifacts://type/slides`, the tool's open in the host and listed by the session) named from the deck's title (`quarterly-review`), with `copied_from` the page without its fragment, five files and no note about an upload. Each folder holds the four `project/` files (`deck.json`, the cover and `tokens.json` byte for byte), `_blobs/<sha256's first 32>.png` byte for byte and a marker naming `slides`; no `artifact-type/`, `SKILL.md` or `index.html`. The slide's reference points at the upload's new id. Each time the page was read once, then `/_f/current/`, `_files.json`, the `project/` files and the upload, all GETs with no token and no cookie, and nothing of Claude's editor. The daemon log has an audit line for each copy, and the first copy's page answers.
- In Chrome, the deck's copy in the Shell: the slides editor's rail holds its two slides in `order`, and the stage shows the cover's heading; on the second slide (`#slide-~numbers`) the chart loads at its new `/_blob/<id>` (64 px wide); nothing is asked for under claude.ai's id or from the fake, and the page has no problem.
- A whiteboard and a spreadsheet on claude.ai (each share holds only Claude's editor: `SKILL.md`, `index.html`, `artifact-type/`; the whiteboard's `SKILL.md` named `whiteboard`, the spreadsheet's with no front matter and Sheets' `# Claude Sheets` heading): `unsupported` from the tool for the whiteboard ("… is a Claude whiteboard: what is on it stays in claude.ai's live store, and what claude.ai shares of it is only the editor, so it cannot be copied from its link.", its fix saying to download it as a PNG from its Export menu and drop the picture on a whiteboard here, or to ask an agent to redraw it), and from the command line for the spreadsheet ("is a Claude spreadsheet (Sheets): its cells stay in Claude Docs", its fix saying to export it as Excel (.xlsx) or CSV and bring each CSV in with Import CSV in the add-sheet menu), exit 1; each time only the page, `/_f/current/`, `_files.json` and `SKILL.md` read; nothing is written.
- A Claude doc (the share holds only the Claude Docs viewer: `SKILL.md` named `pages`, `index.html`, `artifact-type/`): `unsupported` from the tool ("is a Claude doc: its text stays in Claude Docs"), its fix saying to export each tab from the Export menu as Word (.docx) or Markdown (.md) and import each file into a doc; only the page, `/_f/current/`, `_files.json` and `SKILL.md` read; the command line says the same and exits 1; nothing is written.
- A design system on claude.ai, with Claude's editor files beside its `project/` (the suite's own small system from `fixtures/design-system/project/`, with tokens, a button and a cover): its `design-system.json` names two logos of its Logos group by `"blob"` fields, one under an id of 32 hex digits, one under claude.ai's id (`upl_Badge-1`), which its README shows by `/_blob/upl_Badge-1` too. `open-artifacts import <link>` makes a design-system artifact named from its title (`acme-design-system`), with `copied_from` the page, its `project/` files and both uploads, and no note. Its folder holds the `project/` files, `_blobs/<id>.svg` under its own id and `_blobs/<sha256's first 32>.png` for the badge, byte for byte, and a marker naming `design-system`; `design-system.json` is the same text with only the badge's `"blob"` field changed, and the README points at the badge's new id. The page was read once, then `/_f/current/`, `_files.json`, the `project/` files and both uploads, all GETs with no token and no cookie, and nothing of Claude's editor. The daemon log has the audit line, and the type's own `check` (`scripts/cli.mjs check <root> --json`) exits 0 with no error.
- In Chrome, the design system's copy in the Shell: the design-system editor shows its README, the badge drawn in it (40 px wide); on its Assets page both logos load, the badge at its new `/_blob/<id>` and the bell at its own; nothing is asked for under claude.ai's id or from the fake, and the page has no problem.
- A page of one file on claude.ai (its `_files.json` answers 403; `/_f/<ver>/` serves the document, claude.ai's runtime block between `<!-- frame-runtime -->` and `<!-- /frame-runtime -->` right after its `<head>`): its body shows an upload under claude.ai's id (`upl_Logo-1`) and asks `window.claude.use("db")`. `Artifact {action: "import", source}` makes a page (`type_url` `open-artifacts://type/page`) of the session's, opened in the host, titled from its `<title>` (`Team Q&A`, in `team-q-a`), with two files and a note that the page asks for capabilities whose declaration and data did not come over, naming `Artifact {action: "publish", url, capabilities: {"db": true, …}}`. Its folder holds `index.html`, exactly the document without the runtime block and with the logo's new id, the logo as `_blobs/<id>` with its media type in `_blobs/<id>.json` (as the page type keeps an upload), and a marker naming `page` with no capabilities. The page was read once, then `/_f/current/`, `_files.json` (refused), `/_f/<ver>/` and the upload, all GETs with no token and no cookie. The daemon log has the audit line.
- In Chrome, the page's copy in the Shell: its heading shows, the logo loads at its new `/_blob/<id>` (30 px wide), `window.claude` is this computer's runtime (`window.openArtifacts`), whose `use("db")` gives null because nothing is declared (the page writes "no database"), and nothing of claude.ai's runtime is set; nothing asks for `/_runtime/`, for the logo under claude.ai's id or for the fake, and the page has no problem.
- A page Claude built with its script beside it (`index.html` loading `app.js`, no editor files), whose listing gives each file's size and sha256 and whose `index.html` is served with claude.ai's runtime block in it: `open-artifacts import <link>` makes a page artifact titled from its `<title>` (`Pop-Up Team Card`, in `pop-up-team-card`), with two files, their bytes summed, and no note. Its folder holds `index.html` and `app.js`, byte for byte as written (the runtime block left out, exactly), and a marker naming `page`. The page, `/_f/current/`, `_files.json`, `index.html` and `app.js` were each read once, all GETs with no token and no cookie. The daemon log has the audit line.
- In Chrome, that copy in the Shell: `app.js` fills in its heading, `window.claude` is this computer's runtime and nothing of claude.ai's is set; nothing asks for `/_runtime/` or for the fake, and the page has no problem.

**Importing a Motion film's source ZIP** (`motion-source-import.test.mjs`; the last two cases in Chrome)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` and `HOME` on a free port, with the built Motion type and an Open Artifacts folder of its own (`OPEN_ARTIFACTS_HOME_WORKSPACE`). The ZIP is made in the test the way Motion on claude.ai exports one: one folder with `README.md`, `film/meta.json`, `film/script.js`, `modules/` (`scenes.json`, `base.css`, two scenes, the score) and a PNG in `assets/` the first scene shows.
- `open-artifacts import <film.zip>`: a motion artifact named from `film/meta.json`'s title, in a folder named from the zip's, with ten files: the film's documents as the Motion type stores them (`db/film/meta.json`, `db/film/script.json`, `db/modules/<name>.json`, `db/assets/dot.png.json`), byte for byte, the picture as `_blobs/<sha256's first 32>.png` and the marker; no readme. The daemon log has the audit line, and the type's `check` finds no error.
- A malformed one (no title in `film/meta.json`): the command fails naming the zip and the file, and no folder is written.
- In Chrome: the Shell frames the Motion page, which shows the first scene's title and the picture from the upload, plays on to the second scene, and reports no problems.
- The round trip: the page's Export (Code) saves the film's source ZIP (`README.txt`, `index.html`, `cut.js`, `film.json`, `score.mid`, `modules/`, `assets/`) to the Downloads folder; importing it makes a second motion artifact with no notes and the same documents and upload, byte for byte (the meta's time is the export's), which opens on its first scene.

**Saving while a person edits** (`shell-save.test.mjs`, Chrome only)

- A real daemon from source in a temporary `OPEN_ARTIFACTS_HOME` on a free port, once with `OPEN_ARTIFACTS_NODE_CHILDREN=threads` and once with `process`; a host connects with `createHarness` and opens the artifacts in the Shell.
- Slides: the title of a slide is retyped at a person's pace. The Shell's save state (`header [data-shell-save-state]`), sampled all the while, is never `unsaved` ("Couldn't save — retry"), and the slide's file holds the new title.
- Whiteboard: an element is dragged with the real mouse and a note is added from the canvas menu ("Add a note here"). The save state is never `unsaved`, and the store on disk changes.
- Whiteboard through a Shell older than `db.listing` (one left open while the daemon was upgraded): a script added before the Shell's own refuses every `db.listing` call from the page as `invalid` ("unknown method"), as the 0.14.2 broker did. The board still shows (the page asked for `listing` and fell back to `list`), a dragged element reaches the store on disk, and the save state settles.
- The type servers' logs (`<home>/logs/servers/`) hold no error, no refused request and no 4xx or 5xx.

**Whiteboard: an Ask over the limit** (`whiteboard.test.mjs`, one case, Chrome only, with `wait` running)

- "Ask …" in the toolbar opens the Ask panel. 2,667 CJK characters (8,001 bytes of UTF-8, the Shell's `MAX_ASK_BYTES` and one more) sent with Enter are not sent: the page says "That’s too long to send.", the panel stays open with the draft, and nothing is queued. Before, the panel took 20,000 characters, cut longer ones without a word, and closed with the draft gone before the send's answer came.

**The whiteboard in a narrow pane** (`whiteboard.test.mjs`, one case, Chrome only)

- In a 660 px wide view the board opens fitted whole, below 60%, with every element in view. "Zoom out" in the zoom menu is enabled and zooms out, ctrl + wheel zooms out and back in, and "Fit the board" fits it whole again.

**Whiteboard: links to copied arrows, and the menu beside the selection bar** (`whiteboard.test.mjs`, two cases, Chrome only)

- Two boxes, an arrow between them, and a text whose link points at the arrow (`#element=…`), all copied and pasted: the pasted text points at the pasted arrow. Before, it kept pointing at the original arrow, because arrows were copied after the links were moved over.
- A right-click on a shape that is not selected selects it and opens its menu: the selection bar's **More actions** is not shown as open, and the bar, which fits, shows no **More tools** while the menu is open or after Escape closes it. Before, the bar took the right-click menu for its own, put off measuring itself while it was "open", and showed **More tools** on a bar with nothing folded.

**Whiteboard: a resize handle under the pointer** (`whiteboard.test.mjs`, one case, Chrome only)

- A selected shape's `se`, `e`, `s` and `nw` handles are dragged with the real mouse in steps out and back. With ⌘ held (no snapping) each handle stays within 1.5 px of the pointer; without it, within the 8 px a guide may pull it. Before, the resize added the snapped drag onto the pointer's drag, so a handle ran about twice as far as the mouse.

**A whiteboard that missed events** (`whiteboard.test.mjs`, one case, Chrome only)

- A board of its own. The page's event stream (a WebSocket, wrapped before the page's scripts run) is closed, and its reconnects are sent to a port nobody listens on. Meanwhile the agent edits one element's file and deletes another's, and the page still shows the old board.
- Once reconnects are let through, the page shows the edit and drops the deleted element with no reload: the stream's first event says where the store stands, and the page reads the board again because it missed something.

**Flowing arrows on a whiteboard** (`whiteboard.test.mjs`, four cases, Chrome only)

- An arrow set to **Flowing** in the selection bar's Line menu saves `dash` and `flow`, its line runs the `wb-arrow-flow` animation (an arrow whose only head is at its start flows back), "Animate lines" off in the zoom menu stills every line and is kept over a reload, so does reduced motion, and **Dashed** drops `flow` for a still dashed line.
- The PNG of a board with a flowing arrow is the same file as the PNG of that board with a still dashed one.
- Share → Export lists "Animated GIF" only on a board with a flowing arrow; the downloaded `<title>.gif` has ten frames of 5/100 s that loop for ever, each one different from the next.
- Share → Export lists "MP4 video" after the GIF only on a board with a flowing arrow; the downloaded `<title>.mp4` starts with an `ftyp` box, has a `moov` box, one video track and no sound, and lasts about six seconds. In a browser with no video encoder the case is skipped.

**Moving the view with the right button** (`slides.test.mjs` and `whiteboard.test.mjs`, Chrome only)

- Slides: on the shared deck, ctrl + wheel over the slide zooms the stage once the slide has loaded. Before, the stage's wheel listener was set up while the slide was still loading, so it never was.
- Slides: zoomed in until the slide is wider than the stage, a right-button drag that starts on another element scrolls the stage by the distance dragged, keeps the selection, and opens no menu; a right-click without travel still opens the element's menu. In the Canvas view, a right-button drag moves the camera with the pointer and opens no menu.
- Whiteboard: with one shape selected, a right-button drag that starts on another shape moves the camera with the pointer, keeps the selection, and opens no menu; a right-click without travel then selects the shape under the pointer and opens its menu.

**The Chrome harness itself** (`browser-lib.test.mjs`, Chrome only)

- A page of its own on a local server starts a module worker; the server sends the start of the worker's script and holds the rest. While it is held, the suites' usual question (`location.hostname…`) is asked forty times: only the page answers, no renderer crashes and no problem is recorded. Once the script arrives the worker runs, and is still not asked.
- A page on `127.0.0.1` with its frame on `localhost` (an out-of-process frame) under it: forty times, an overlay is added over the frame and pressed at once with the real mouse, and the press reaches the overlay, not the frame. Forty times, a small overlay that slides down as it shows is measured as it is put in and pressed there, and the press reaches the overlay where it went. Forty times, a second tab comes to the front and then the first, which is pressed at once inside its frame, and the press reaches the frame. Without the harness's wait for the tab to draw, a few presses in forty went astray, and every press on the sliding overlay did.

**Motion history** (`motion-history.test.mjs`, Chrome only)

- Preview an earlier film while the current film stays open. Restore it and check both tabs, the files on disk
  and the new version's source. The standalone editor also offers history when the host provides it.

**Hosted comments** (`host-comments.test.mjs`, Chrome only)

- Open each dedicated editor as an editor by link. Toggle whether editors can send a comment to the agent
  while the page stays open and check the host's queue.

**Exports on a cloud host** (`host-exports.test.mjs`, Chrome only)

- The same host, with one sample of each of the 8 types imported. The owner signs in and opens each.
- Every export the page offers is started with the real mouse (the Export tab, Motion's Export dialog, the design system's Download button) and must arrive as a browser download (`Browser.setDownloadBehavior`) with the right name, size and first bytes: `%PDF`, PNG, `PK` with the Office parts for .pptx/.docx/.xlsx, `ftyp` for MP4, `GIF8`, HTML, JSON. The host never renders.
- A Docs PDF opens the print view and calls its `print()` (stubbed before the click), with a toast that says to choose "Save as PDF"; no file is downloaded. Data's Print… prints the dashboard the same way, while its PDF is a file the page makes and downloads like the others. A viewer the owner does not let export gets neither.
- MP4 is skipped, and said so, where this Chrome has no H.264 encoder.
- With "Viewers can download and export" off, a viewer who joined by link has no Export tab and gets no file. Turn it back on and the same viewer can download. Motion's toolbar follows the switch without a reload.
- A to-do case: a Docs file keeps the doc's name (it needs the type server to expose `content-disposition` to the Shell).

**The page type** (`page.test.mjs`, Chrome only)

- A daemon in the test's process creates a `page` declaring `db` and `network`: it shows its empty state until the agent writes `index.html` (`fixtures/page/`), then renders it, votes into `db/votes/` on disk, and the artifact takes the page's `<title>`.
- Snapshots and their documents are frozen; `network.origins()` is `[]` for the built-in page; a module import of the database subscribes and writes.
- `snapshot` draws a PNG at the size and scheme asked, by a read-only viewer: the page's write on load is refused, `db/` is unchanged and the open view does not reload. `_agent/` is not among the artifact's files.
- `room` declared later: the open view reloads and says `connected()` true with itself as the one peer, without waiting for a change; a second view sees both, and the first view sees the second. (The shell opened its event stream before the page connected, and only the stream's hello carried this, so a view alone said `false` and `[]` for as long as it stayed open.)
- With the declaration cleared (`{}`), the page reloads and `use('db')` is `null`.

**Kinds of page** (`page-kinds.test.mjs`, Chrome only)

- A daemon in the test's process makes six pages the way an agent does (`Artifact` publish with the capabilities each declares, then the files from `fixtures/page-kinds/`), each opened in the Shell.
- Multi-file: a stylesheet, a module that imports another module, an SVG image and a JSON file fetched beside the page all load, with no problems in the page.
- Checklist (`db`): two items typed and added and the first ticked with the real mouse and keyboard reach `db`, and `ArtifactData` `list` reads them as the person left them. An item the agent `set`s and an edit it `update`s show in the open page; an `update` with a stale `if_match` is refused as `conflict`.
- Files (`assets`, `downloads`): an uploaded SVG is stored under `_blobs/` with its bytes and drawn from its `url`; `list()` gives it with `usage`, the same bytes again are the same asset, the page's Export button downloads a JSON file the browser saves, and `delete` takes it off the list, the page and the disk.
- Feedback (`comments`): a thread the page places and sends reaches `ArtifactComments` `read` with its anchor and the agent's status, in `comments.json`; the agent's reply reaches the page as the agent's.
- Self-edit (nothing declared): `artifact.publish` of a file beside the page writes it and keeps the view running; `ifMatch` with an old sha256 is refused as `conflict`. Then the page publishes itself (`outerHTML` with a new heading): it is not refused as stale after its own file writes, its answer is not an error, both open views reload with the new heading, and `index.html` is the page as written, without the runtime served in its `<head>`. (Before the fix, the view kept the version it loaded with, so its own file writes made its next publish a `conflict`; the reload that a page publish starts rejected that publish's own pending call; and the boot script and runtime tag were written into the file and ran twice on every later load.)
- Capabilities: `mcp` declared as `true` (no servers named, so not served; see `page-mcp.test.mjs`), `tts` and `paste` give a namespace whose calls reject with their codes (`server_not_connected`, `capability_disabled`); `sample`, which is served (see `page-sample.test.mjs`), refuses a malformed call as `invalid_request` before it leaves the page, with no dialog; an unknown name and an undeclared `db` give `null`; `artifact` and `self` are the same; `user.me()` is the owner, with no email. In two views, a message on the `team` sub-room reaches only that sub-room, and one on the room itself only the room.

**A page asks a model** (`page-sample.test.mjs`, Chrome only)

- A daemon in the test's process (its consent cooldown shortened to 2.5 s through the `sampleConsentCooldownMs` option; 30 s otherwise) and the model gateway's fake model server (`@openartifactsai/model-gateway/testing`), which speaks the OpenAI, Anthropic and Gemini streaming protocols and records every request. Each page is made the way an agent makes one (`Artifact` publish declaring `sample`, then `fixtures/page-sample/index.html`: a text box, Summarize, Cancel, JSON and With tool, and every run recorded in `window.runs`). Each run asks about a text of its own, since the gateway answers a repeated question from its cache.
- First click: the Shell's consent dialog opens with no source and Allow off. "Add a model source…" opens the form in the dialog; with the fake's OpenAI-compatible address and a key typed in, Fetch models lists its three models, Test connection succeeds and Save selects the new source, shown by the last four characters of its key. Allow this page: the text streams in (several `onText` calls, each the last one plus its delta) and ends as the fake's answer, asked of the default model with the key in `Authorization`.
- Reload: the page is allowed, and a click asks nothing. A second artifact: the saved source is preselected, and "Don't allow" has the focus (not the checked source, so a stray Enter allows nothing; the page's frame may hold it a moment first, from the press that started the run, until the Shell takes it back); "Don't allow" rejects `not_granted`, a second click in the same view is refused with no dialog, and so is a click after a reload (the refusal holds for the artifact); once the permission is taken back (`grants.revoke`, as the AI models panel does), the next click asks again.
- Escape closes the dialog without an answer (`dismissed`): the call is refused, a click within the cooldown opens no dialog, and one after it does.
- Cancel mid-stream: the call rejects `cancelled`, the fake sees its request aborted, and no `onText` comes after. `sample.json`: a JSON reply resolves parsed; a reply without JSON rejects `invalid_json` with the raw text. With tool: the fake asks for `word_count`, the page runs it once, and the second round, sent the tool's result, answers.
- A 401 from the source rejects `session_expired`, a 429 `rate_limited`, and the source answers again afterwards. Sources of the other two protocols (added with `models.set` from the Shell, the page switched to each with `grants.revoke` and `provider`) answer through the fake's Anthropic and Gemini endpoints with their own auth headers.
- "Allow all Page artifacts" and "Always allow" (the split button's menu): a new artifact's first call opens no dialog. `grants.revoke`: the next call asks again; a second Shell of the artifact opened while the question waits shows the dialog too (it reads the open questions with `grants.list`), and answering there closes the first one's.
- The inner shell opened alone, with no Shell listening: the call waits, the page shows the "Allow in Open Artifacts" link to the artifact's Shell, and once that Shell's dialog is answered the call goes on and the link goes.
- The key never comes back out: not in what the page's origin and the inner shell's can fetch (their own routes and the daemon's Library reads), not in the Shell's reads, not in an event sent to the Shells, not in a log line or `daemon.log`; the fake saw each key only in its protocol's auth header. `models.set`, `models.test`, `grants.revoke` and `grants.answer` with `X-Open-Artifacts-Agent` are refused (403), and `models.test` then sends nothing.
- `OA_E2E_SHOTS=<folder>` saves screenshots of the steps a person sees, in a 1280×800 viewport in the light theme: `01-page-before.png` … `11-inner-shell-ask-link.png` (the empty dialog, the form, the fetched models, the selected source, mid-stream, done, refused, the tool round, the Allow menu, the inner shell's link). Unset, none is taken. `page.screenshot(file)` and `screenshots()` in `lib/browser.mjs` do it.

The daemon is started with `harnessCli: async () => []`, so no agent app's command line on the machine running the
suite becomes a source and the first dialog has none.

**A person sees and steers a page's model use** (`page-sample-usage.test.mjs`, Chrome only)

- A daemon in the test's process (`harnessCli: async () => []`, consent cooldown 2.5 s), the fake model server, and
  page artifacts made the way an agent makes one from `fixtures/page-sample-usage/index.html` (Caption, Caption a
  picture, Permission state, Ask permission, Manage; each call recorded in `window.runs`, each permissions answer in
  `window.perms`). One OpenAI-compatible source is saved with `models.set` from the home page before the cases run.
- The home page at `/#models` (where the AI models panel's link goes) opens on Settings → Models, the address then
  `#settings/models`; "Always allow" is in Settings → Access, reached from the list of sections (`#settings/access`).
- "Always allow" switched on in Settings → Access: a new artifact's first call opens no dialog, and the notice under
  the bar ("This page started using an AI model…") and the AI mark, naming the source, show; the notice takes no focus.
  "Not this page" on the notice confirms in place, the next call is `not_granted` without a question, `grants.list`
  says `denied`, and the AI models panel says not allowed and offers to ask again. Two refused calls in one minute are
  listed in its recent calls as one row, "not allowed ×2", with no tokens, and count neither today nor in the hour.
- "Always allow" switched off: the next new artifact asks again. The panel's numbers (today, this month, all time, and
  "x / limit this hour") each move by one after a call, and both calls are listed. Another source picked in the panel's
  "Change source" answers the next call (over the Anthropic protocol, with its own key) with no new question, and the
  mark names it.
- In a window 520 px tall the panel does not scroll as a whole: its numbers scroll inside it under the wheel, and the
  title, the close button and the footer's buttons stay in view.
- `permissions.state("sample")` is `granted` for an allowed page and `prompt` for a new one, without a dialog;
  `permissions.request("sample")` on a new page opens the consent dialog with no model call, Allow resolves
  `{sample: "granted"}` and records the permission, and a call then asks nothing; `permissions.manage()` opens the
  panel.
- A page that declares images draws a 2400×1800 noisy PNG (over the 2 MB cap) and sends it: the dialog says images go
  too, and the fake receives one JPEG within the cap and much smaller than the picture as drawn.
- Settings → Models → Edit on the saved source opens the form in place, with the key not shown; a new name saved
  changes that source (not a new one), and the kept key still answers.
- "More ways to allow" opens with one click (the page behind the dialog is inert and the dialog has the focus); the
  first Escape shuts the menu and leaves the dialog, the second closes it and the call is `not_granted`.
- The last case runs Chrome with `--lang=zh-CN` in the dark theme and checks the Chinese words of the Settings switch,
  the notice, the panel, the edit form and the dialog's menu.
- `OA_E2E_SHOTS=<folder>` saves `en-01-settings-always-on.png` … `en-13-more-ways-menu.png` (English, light theme) and
  `zh-01-settings.png` … `zh-05-consent-menu.png` (Simplified Chinese, dark theme), all 1280×800 except
  `en-07b-panel-short-window.png` (1280×520).

**An agent app answers a page's model call** (`page-sample-harness.test.mjs`, Chrome only)

- A daemon in the test's process, a page made the way an agent makes one (`fixtures/page-sample/index.html`), and
  four apps as model sources (one per way, and the command line twice: read-only and with its tools off). Each app gets an artifact of its own, owned by a session of that app; the
  person clicks the page's button, the dialog lists the app by its name and has it selected (the owner's app comes
  first), and the person allows it with the mouse. No real agent app and no real model runs.
- The adapter: a `harness-kit` harness `e2e-kit` (profile title "Kit Agent") declaring `caps.sample` with streaming.
  The text streams in from its `sample.delta`s and ends as its answer; the title bar's AI badge names "Kit Agent".
- The command line, read-only: a user profile `e2e-cli` ("Fake CLI App", `isolation: "read-only"`) whose `generate`
  runs `packages/daemon/test/fixtures/fake-cli.mjs` (`FAKE_LINES` scripts its output), handed to the daemon with
  `harnessCli`. It is listed first (its session owns the artifact) but not selected: another source is. The person
  clicks it; its row warns that it reads files, the dialog says it is for this page only, and there is no "More ways to
  allow". Its lines stream in and the badge names it, with estimated token numbers; `grants.json` has it for that
  artifact and for nothing wider.
- The command line with its tools off: a second profile `e2e-cli-safe` ("Fake Safe CLI", `isolation: "no-tools"`) is
  selected, and "More ways to allow" offers "Allow all Page artifacts" and "Always allow, don’t ask again"; the person
  picks the first, the answer streams in, and `grants.json` has it for the `page` type. Its profile also takes
  `["--model","${model}"]` and `["--effort","${effort}"]`, lists its models (`listModels` runs `fake-cli.mjs
  list-models`, which prints `FAKE_MODELS`), and leaves a helper running in its process group (`FAKE_WORKER`, as
  Cursor's `worker-server`): with nothing chosen it is given neither flag, and the helper ends with it.
- Choosing its model and effort: on the home page's Settings → Models, the person presses Change on "Fake Safe CLI",
  opens the default model's picker (the count says its 3 models), types "large think" and presses Enter (the closest
  match, `fake-large-thinking`, not the words typed), types `fake-next` for the quick model (no match: "Use
  “fake-next”"), picks Extra high in the effort list (a native select), and saves. The row says `Model fake-large-thinking · Effort Extra high`,
  `models.json` has the `harness` choice, and a new Page artifact's call runs the command line with `--model
  fake-large-thinking --effort xhigh`; its helper ends with it again.
- Choosing them in the consent dialog: the Page tier is taken back and a new Page artifact asks. Under the sources, the
  dialog shows "Fake Safe CLI"'s model `fake-large-thinking` and effort `xhigh`, and says the change is kept for the
  source. The person searches "small" and presses Enter (the model is picked, the dialog stays open and the page still
  waits), picks Low, and allows this page. Only then does `models.json` change (`default` `fake-small`, `quick`
  `fake-next` untouched, `effort` `low`), and the call runs with `--model fake-small --effort low`.
- Changing them in the AI models panel: on the same page the AI mark opens the panel, which shows `fake-small` and
  `low` under "Model and effort". Picking Medium says "Saved for Fake Safe CLI." and `models.json` has `medium` at
  once; searching "large" and pressing Enter keeps `fake-large` (the quick tier untouched), and the source line shows
  it. The panel is closed and the page's next call runs with `--model fake-large --effort medium` (not the cached
  answer of the old model).
- The AI mark after a change of source: the MCP client's artifact is switched to "Fake Safe CLI" and asks again. The
  mark names the source in use, and its note says "Fake MCP App reported no token numbers for 1 of 2 calls", never that
  "Fake Safe CLI" did (its numbers are estimated). These five cases run last, in this order.
- MCP sampling: a fake MCP client (`clientInfo` "Fake MCP App") initializes with `sampling`, opens `GET /mcp` with its
  session id and answers `sampling/createMessage` by POST. Its answer arrives in one piece and the badge names it,
  reporting no token numbers.
- `OA_E2E_SHOTS=<folder>` saves `kit-1-dialog.png`, `kit-2-streaming.png`, `kit-3-badge.png`, `cli-0-not-picked.png`,
  `cli-1-dialog.png`, `cli-2-streaming.png`, `cli-3-badge.png`, `mcp-1-dialog.png`, `mcp-2-answer.png`,
  `mcp-3-badge.png`, `safe-1-dialog.png`, `safe-1-tiers.png`, `safe-2-streaming.png`, `safe-3-badge.png`,
  `choice-1-picker.png`, `choice-2-form.png`, `choice-3-dialog.png` and `choice-4-panel.png` (1280×800, light
  theme).

**A page uses connectors** (`page-mcp.test.mjs`, Chrome only)

- A daemon in the test's process whose `connectors.json` names one stdio MCP server, `notes`
  (`fixtures/page-mcp/notes-mcp.mjs`: `list_notes`, `tick` and `broken` are read-only, `broken` always fails,
  `add_note` is not read-only, `secret` is never declared). The page is made the way an agent makes one (`Artifact`
  publish declaring `capabilities.mcp` with `notes` and `host:notes`, then `fixtures/page-mcp/index.html`: Load notes,
  Add note, and every call recorded in `window.calls`, every watch in `window.watches`). The person answers the
  Shell's questions with the real mouse.
- Publish refuses a server with no tools, and names a declared connector this computer does not have.
- Before consent, `listTools` gives the declared names only, with `authStatus: "unknown"`; an undeclared tool or server
  is `not_in_manifest`; a watch fails `consent_required`; nothing is asked.
- Load notes asks for the connector once, naming its declared tools, with "Don't allow" focused; after Allow the read-only call runs, and later
  ones run without a question. `server(name).tool()` resolves the payload, `callTool` the whole result with `payload`.
- Add note is confirmed with its arguments and three choices, "Don't allow" focused. Allow once lets that call only; Don't allow refuses the
  next one `not_granted` and keeps the connector allowed; right after it, another write is refused `not_granted`
  with no question (the cooldown, 2.5 s here through `sampleConsentCooldownMs`, 30 s otherwise); a write whose
  arguments are over 64 KB is `bad_request` with no question; a watch of the write fails `approval_required` with no
  question; once the cooldown is over, Always allow this tool lets later writes of it run.
- `broken` rejects `tool_error`, its whole result on the error. Cache: by default each read-only call runs;
  `staleTime` keeps an answer (with `cache.storedAt`), `cache: false` and `invalidate` skip or drop it, two identical
  calls under way run once, and writes are never kept.
- `watchTool` on `tick` (every 30 s): data at once, again on `invalidate`, and again after the interval.
- `host:notes` with no agent app lending it is `server_not_connected`, asked nothing. Then a `harness-kit` harness lends
  `notes` (`createHarness({ mcp })` with `examples/harness-node/mcp.mjs`): the question names the app that lends it,
  the call reaches the app with the artifact's id, and `grants.json` records the lender.
- Two writes to `host:notes` at once: one confirmation is open at a time (the second asks only after the first is
  answered). The first's text holds a bell and a right-to-left override: the dialog shows them as `\u0007` and
  `\u202e`, never the characters, under a line with the size and "1 top-level key"; the tool gets the text as sent.
- Three writes to `host:notes` at once, the first answered "Always allow this tool": the two waiting behind it run
  without a question of their own, all three within seconds (a waiting call that the answer settled used to leave the
  ones after it waiting for the page's 15-minute limit).
- The title menu's entry and the panel are then called "AI models and connectors"; the panel lists both connectors in its Connectors section with their calls and failures;
  Stop allowing `notes` makes the next call ask again.
- `OA_E2E_SHOTS=<folder>` saves `01-page.png` … `10-asked-again.png`, with `08b-confirm-escaped.png` (1280×800, light theme). The watch case waits
  about 30 s for its interval.

**A built-in editor asks a model** (`sheets-sample.test.mjs`, Chrome only)

- A daemon in the test's process with one OpenAI-compatible source pointing at the fake model server (written with `writeModels` before it starts; `harnessCli` finds no agent apps, so the computer's own never show), and a Sheets artifact made with `Artifact` publish, its cells written with the type's `update`. This is the editor runtime's `sample`: the Sheets editor, the Shell's broker, the type server's `_api/sample` stream, the Type API as `runtime: 'editor'`.
- The person selects a cell, opens its menu with a right click and types what they want; **Suggest tools** is offered (the host serves `sample`). Picking it opens the Shell's consent dialog for the artifact, with the fake's source, the only one, already picked; the person allows the sheet. The fake answers with the id of the Bold tool among the commands it is offered; the menu then offers Bold, with Enter on it. The request went to the quick model with the key in `Authorization` and carried the words typed; the Shell's badge shows the call.
- The person takes the suggestion. By Enter: the focus is back in the menu's field after the dialog, and once the answer has settled (540 ms, so an Enter already on its way does not take a row nobody has seen) Enter makes the cell bold and closes the menu. By a click, in a second cell: the same ask opens no dialog now; a row that lands under a resting mouse ignores it until it moves, so the mouse moves onto Bold the way a person's does and clicks it once the answer has settled; that cell turns bold too, and the badge counts two calls. `type.sample.state` says `granted`.
- `OA_E2E_SHOTS=<folder>` saves `01-menu-typed.png`, `02-consent.png`, `03-tools-suggested.png` and `04-applied.png` (both cells bold; 1280×800, light theme).

**A page artifact on a cloud host** (`host-page.test.mjs`, Chrome only)

- A daemon linked to a Node host publishes a synthetic poll `page` (database, comments, who is viewing) and a second page. The owner's page runs on a page host of its own (`<id>--<opaque>`), with no page token in its address; its logo loads; a vote, a comment and a note reach the computer's folder, and a database file written there shows on the page.
- With a `Host` header: the page host answers no API, a page host made up for the other artifact is refused, and the page cannot reach the shell's API.
- Shared by link as viewer, then commenter, then editor: each role can do what it may and no more, on the same page host while it keeps access. Once the guest is removed, their page host is refused and the owner's still answers.

**A content origin with a label suffix** (`host-content-suffix.test.mjs`, Chrome only)

- A Node host started from source with `OA_CONTENT_ORIGIN=http://{id}-oa.content.localhost:<port>` (no daemon): its start says pages are on, on `<id>--<opaque>-oa.content.localhost` hosts.
- The owner signs in with the printed link and uploads the synthetic poll `page` (`fixtures/page-site`, with a `.artifact.json`) from the home page: the inner shell runs on `art-<id>-oa.content.localhost`, the page on its page host `art-<id>--<opaque>-oa.content.localhost` and its logo loads, with no problem in the console. The inner shell's `frame-src` is `http://*.content.localhost:<port>`: a source with the suffix in it (`*-oa.…`) is invalid, and Chrome blocks the page.

**A page asks a model on a site, with the viewer's own key** (`host-sample.test.mjs`, Chrome only)

- A Node host started from source (`packages/host/src/node/main.ts serve`, no daemon) with a page declaring `sample` (`fixtures/page-sample/index.html`) and `test-artifacts/sheets/sales` imported into it, the owner signed in with the printed sign-in link, and the model gateway's fake model server, which answers CORS preflights. The start says `models: viewer key (any https endpoint)`.
- The owner clicks Summarize: the Shell's consent dialog lists no source. Adding one from it, the form says the key stays in this browser for this account and goes only to the endpoint, shows no `${ENV}` hint and offers "This tab only"; the connection test answers, Save picks the new source, Allow streams the answer. The fake got the call from the app origin (an `Origin` header, after a preflight) with the key in `Authorization`; the key is under `oa.models.v1:<account>` in this browser, and neither the host's log nor any file in its data folder holds it.
- A reload keeps the permission and the key: another call opens no dialog, and the AI models panel's Today goes from 1 to 2.
- Sheets on the same site: Suggest tools runs through the same key (the dialog has the saved source picked; the fake names Bold, the menu offers it; the request came from the browser).
- The owner's dialog offers the wider tiers ("More ways to allow"); the page made public, a second browser (anonymous) has no key: its dialog lists no source and offers "this page" only, as on any artifact the viewer does not own. The owner signs out from the home page: `oa.models.v1:<account>` is gone; the permissions and usage stay.
- `OA_SAMPLE_ENDPOINTS=https://api.example.com` (a second host): `/#models` opens the home page's Settings → Models (the address then `/#settings/models`), which says the keys stay in this browser, lists no agent apps, and offers **This tab only** in its form; saving the fake's endpoint is refused, naming the allowed one, and the app's `connect-src` is the list.
- A page declaring `mcp` (the `notes` connector) on the same site: `use("mcp")` gives the whole namespace, and `callTool`, `server("notes").list_notes()`, `listTools`, `describeTool` and `openArtifacts.mcp.callTool` reject `server_not_connected`, a `watchTool` handler hears that error, `invalidate` does nothing, and `permissions.state("mcp:notes")` is `unavailable`. No connector dialog opens, and the Shell asks the site nothing about grants, connectors or usage.
- `OA_SAMPLE=off` (a third host): the home page's Settings has no Models, Access & limits or Usage section (`/#models` opens its first section), Trash still there, no dialog, no AI mark; the page's call and `limits()` reject `tools_unavailable`, nothing reaches the fake, and `connect-src` has no `https:`.
- The Cloudflare host runs the same Shell and hand-off with the same settings; a Worker is not run here, so its unit tests cover it (`packages/host-cloudflare/test/config.test.ts`, `page-room.test.ts`).
- `OA_E2E_SHOTS=<folder>` saves `en-01-consent-empty.png` … `en-09-off.png` (English, light theme) and `zh-01-add-source.png`, `zh-02-settings.png` (Simplified Chinese, dark theme), 1280×800.

**A person's own type on a cloud host** (`host-types.test.mjs`, Chrome only)

- Two daemons on a Node host: the owner's (an admin, linked in Chrome) and a member's (a token from `open-artifacts-host link-token`). The type is synthetic (`fixtures/site-type/team-poll`).
- Publishing an artifact of a type the site lacks is refused, naming the type, `types publish` and `--with-type`; `types publish` inside an agent session is refused; `types publish` keeps the package under the site's data folder, then the artifact publishes.
- The artifact runs on a page host with no page token in its address, which answers no API; viewer, commenter and editor by share links can do what the type's db rules let them.
- A new version reaches the open page and the old version's files go; `types unpublish` delists it (the artifact still opens, a new one is refused); `publish --with-type` sends a fresh type first.
- `OA_TYPES_PUBLISH`, the host restarted each time: `admins` refuses the member, `members` lets them publish, `off` refuses the admin while what is published keeps opening.
- The type's page (`/t/<id>`) in the library page's look: one title, the site's name, a link to `/`; the account among its tools; a link back to Settings → Types; the tab's title is the type's name. Signed out (a second browser, the type `link`), the page shows **Sign in** and no Manage or link back. `/#types` opens the home page's Settings → Types (the address then `/#settings/types`), which lists the type with a link to its page; its publisher changes who sees it there, and the member's computer installs it from the page's address. Pictures of each.

**Type packages between two computers, and what an installed type's page reaches** (`type-packages.test.mjs`, Chrome only)

- Two daemons from source, each with its own home. A makes a type (`types new`), checks it for sharing and packs it; B installs the package, an artifact of it renders and saves, B's home page installs it again from its address under another id after showing its `SKILL.md`, B's artifact imported into A opens with A's own type of the same `uid`, and after the uninstall the archive is refused (`type_missing`).
- A third daemon with a frame type and a static type, each as a type of this computer and installed from its package, and a server on another origin that records what reaches it. Nine attempts, each in a page of its own with a click's activation: setting `location`, a meta refresh, `window.open`, a `_blank` link, `top.location`, a download link, a form post, `fetch`, an image. From an installed type's page none arrives, for either kind. That includes the links the page hands to the frame around it (the frame opens them for a type of the person's own): for an installed type the frame opens nothing and shows "This link can't be opened here."
- An installed frame type still uses `artifact`, `db`, `assets` and a download in its sandbox, with the clipboard and fullscreen as for a local type. The same types of this computer have no sandbox and no policy: their `fetch` arrives and their `_blank` link opens.

**A connected site's types on the local home page** (`host-site-types.test.mjs`, Chrome only)

- Three daemons on a Node host that holds the synthetic `team-poll`: its publisher's, a member's, and a third whose own type has the same id.
- The member's Settings → Types (the home page at `/#settings/types`) shows the site's section with the type, its publisher and a link to its page; Install opens the consent dialog on the page's address, nothing is installed before the confirm, and the row then says installed.
- After the publisher publishes 1.1.0 the member's row offers the update; the third home's row is a clash and installs under another id; the publisher's own home shows the type as published from this computer.

**Cloudflare: feedback as MCP events, the stream and webhook delivery in the site hub** (`cloudflare-mcp-events.test.mjs`, no browser; `wrangler dev` with `OA_MCP_EVENTS=poll,push,webhook`)

- The owner signs in with the owner key and uploads a whiteboard's zip; two MCP connections of theirs (A and B, each its own OAuth grant, a client from `OA_OAUTH_CLIENTS`) speak revision 2026-07-28. `events/list` offers `artifact.feedback` by `poll`, `push` and `webhook`.
- A reads the board; B never touches it. A opens `events/stream` through the Worker, which hands it to the site hub's Durable Object by its `Mcp-Method` header; both note their cursor with an `events/poll` of no cursor.
- The owner asks the agent about the board (`artifacts.ask`): the Worker's `outbox` event reaches the hub, and A's stream gets the `artifact.feedback` event (`reason` `request`, the words in `text`) with its subscription id. The suite prints the event.
- A's poll from its earlier cursor gets the same `eventId` again; B gets nothing; in D1 the wake is delivered, acknowledged and recorded as A's (`events_token`), so no Link can take it. A stream asked with an unknown token is refused with 401 and a `Bearer` challenge.
- By webhook, on a second board (A's closed stream is noticed by the hub only at its next heartbeat, so the board it read is left out): a third connection C reads it and subscribes a receiver on `127.0.0.1`; the Worker answers after the receiver echoed the `verification` challenge. The owner asks the agent about that board: the hub's alarm POSTs the event to the receiver, signed (checked with node:crypto), with the subscription id. The suite prints the POST. In D1 the wake is acknowledged, recorded as C's and confirmed (`events_pending` cleared, its `mcp_event_deliveries` row gone); C's poll from the subscribe's cursor gets it; after `events/unsubscribe` no subscription is left.

**Cloudflare: signing in through a provider on workerd** (`cloudflare-sign-in.test.mjs`, no browser; `wrangler dev` with `OA_AUTH` listing OIDC, Cloudflare Access and the owner key)

- The providers' requests go out through workerd's `fetch`, which refuses some options Node's accepts (`redirect: 'error'` before compatibility date 2026-12-22): the host's unit tests, on Node, cannot see that.
- OIDC against an issuer on 127.0.0.1: the start (a top-level visit) goes to its authorization address; the callback trades the code at its token endpoint, checks the ID token with its keys and sets a session; `auth.me` names the person. The issuer saw discovery, the token request and the keys request, nothing else.
- Cloudflare Access with a team domain that does not resolve (`.invalid`, nothing reaches Cloudflare): an assertion signs nobody in, and the Worker's log has one `cloudflare access: assertion refused (keys: …)` line for two requests.

**Cloudflare: an artifact's object goes quiet** (`cloudflare-idle.test.mjs`, no browser; `wrangler dev` with `OA_DEBUG_STATS=1`)

- One page left alone for 60 s: over an event stream the object stays the same instance, runs no SQL and only the two keep-alive timers. Over a WebSocket it must hibernate: the room's stats after the 60 s come from a new instance (`instance.id`) that took the socket over (`instance.resumedSockets` 1) and wrote no row, and no timer runs.
- After the last page leaves, the artifact closes within `OA_ROOM_IDLE_CLOSE_MS` and stops every timer; a request opens it again with the write made before. A page is closed in a `finally`, so one failed case does not leave a connection that the next case counts.

**Cloudflare: pages connected while the object hibernates** (`cloudflare-hibernation.test.mjs`, no browser; `wrangler dev` with `OA_DEBUG_STATS=1`)

- (i) A whiteboard shared by name; the owner's and the editor's WebSockets open; the object hibernates and a new instance takes both over. Removing the editor closes their socket (1000) at once, from that same instance; their write is refused; the owner's socket stays open and hears a write.
- (ii) Someone in only through a whiteboard's viewer link; the whiteboard is set to restricted while the object sleeps. The site hub's refresh queue and alarm wake the room, and that person's socket is closed (1000) within seconds; the owner's stays, and is the only one the new instance took over.
- (iii) Two pages say where they are; the object hibernates; a third page joins and hears both states as they were said.
- A case whose object did not hibernate in its tries skips and says so. When the room closes a hibernatable socket, the Close frame comes at once but `wrangler dev` ends the connection under it 10–13 s later, so the cases wait for the client to leave OPEN (the room acted), then for the close event's code.
