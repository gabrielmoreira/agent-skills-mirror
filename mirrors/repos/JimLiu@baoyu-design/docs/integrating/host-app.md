# Carry Open Artifacts as part of your app

[中文](host-app.zh-CN.md)

After this page your product can offer Open Artifacts as its own: only the types you want, your own templates there from
the first start, installs in your own pages, and an agent that asks the person through your app. The person never needs
our home page or a terminal.

Everything here is for an app with an Open Artifacts **home of its own** (a folder in your app's data). An app that joins
the person's shared library (`~/.agents/open-artifacts`) shares it with their other agent apps, and what that library
offers is the person's choice; `host` is refused there.

[`examples/host-app`](../../examples/host-app/README.md) is a small app that does all of it.

## Say what your product offers

```js
const oa = await createHarness({
  harness: 'my-app',
  home: join(app.getPath('userData'), 'open-artifacts'),   // your own, never the shared one
  runtime,
  host: {
    title: 'My App',
    types: { builtins: ['docs', 'slides'], thirdParty: 'templates', local: false },
    marketplaces: { default: [{ name: 'my-app', source: templatesFolder }], userAdded: false },
    preinstall: ['meeting-brief@my-app'],
    places: { templates: 'the Templates page of My App' },
    onInstallRequest: (request) => showInstallCard(request),
  },
  wake,
});
```

The kit writes this to `host.json` in the home before it starts the daemon. The daemon, its pages, its command line and
the agent tools all go by that file, and none of them can change it. When your app says something new, the kit replaces
the running daemon at the next `createHarness`. It does not where you keep the daemon yourself: with `autoStart: false`,
or with a daemon in your own process, it answers `unsupported` until you restart that one.

| Field | Left out | Means |
| --- | --- | --- |
| `title` | the harness name | What people and agents read as your app's name. |
| `types.builtins` | all of them | The built-in types you offer: `slides`, `design`, `design-system`, `whiteboard`, `sheets`, `data`, `docs`, `motion`, `page`. |
| `types.thirdParty` | `all` | Other people's work: `all`; `templates` (no type with a page of its own); `scriptless` (only templates whose [starter files bring no code](#templates-without-code)); `none`. This holds for your own marketplace too. |
| `types.local` | `true` | Types from folders on the computer: the home's `artifact-types`, a project's `.agents/artifact-types`, and `types new`. |
| `marketplaces.default` | the official one | The marketplaces that are there from the start, in this order. `[]`: none. |
| `marketplaces.userAdded` | `true` | Whether the person may add others, or install a template from a file or an address. |
| `marketplaces.sameSourceOnly` | `false` | Whether a marketplace gives only what is in its own folder ([below](#only-from-the-marketplace-itself)). |
| `preinstall` | nothing | Entries (`<template>@<marketplace>`) of the default marketplaces to install by themselves. |
| `places` | none | Where in your app the person does what our home page does elsewhere: `library`, `templates`, `marketplaces`, `settings`, `sharing`. |

A field you leave out changes nothing, so a later release that adds a type or a field does not surprise an app that never
named it. An app that wants to stay as it is lists its `builtins`.

**A mistake stops the start.** `createHarness` throws `invalid_host` for a misspelt field, an unknown type, the shared
home, or a home whose `host.json` names another app. A daemon does not start on a `host.json` it cannot read. A limit
that is not understood is never taken for "no limits". For the same reason the kit does not use a runtime too old to know
the file: it answers `unsupported`, and the fix is to carry a newer `@openartifactsai/cli`.

Two folders move into the home, so your app touches nothing of the person's: types come from `<home>/artifact-types`
(not `~/.agents/artifact-types`), and artifacts with no other place go to `<home>/workspace` (not `~/OpenArtifacts`).

### What a limit does

Listing, installing, creating, importing and opening all ask the same question, so there is no way around one of them.

- A type you do not offer is not in the agent's instructions, tools or catalog. The skill, its description, the
  always-on prompt, the tool definitions and `quickstart`'s steps are written for the built-in types you offer, from the
  daemon and from the kit while no daemon answers (`installSkill`, `tools()`), so there is nothing to cut out of them
  yourself. Naming the type anyway is refused, with the reason: "My App does not offer page artifacts."
- In a list for people it is marked, never hidden: `blocked` on the entry says why.
- `builtins` limits what is offered, not what your app carries. To leave types out of its package as well, make the
  runtime you ship with [`open-artifacts runtime pack`](runtime.md#only-the-types-you-offer). A type that is not in it is
  treated like one you do not offer, and the reason says so: "My App was packaged without motion artifacts."
- A template with several bases keeps those you offer, and is refused only when none is left. An artifact is made on one
  base, so the others are simply not a choice: lists, previews, forms and agents see neither them nor the start prompts
  that make them, and an update that adds one goes through. The template's files decide, not the marketplace's list: an
  install or an update reads them again.
- Artifacts made before you added the limit stay in the library. Opening one says why it does not open; its files are
  untouched, and lifting the limit opens it again.

### Templates without code

`thirdParty: 'scriptless'` looks at a template's starter files, the ones a new artifact begins with:

- A template without starter files brings no code, on `motion` and `page` too. Which kinds of artifact agents may make is
  what `builtins` says.
- Starter files for `motion` or `page` count as code whatever is in them, except pictures, fonts and other media. For
  the other types, a script file, a script or a frame in the markup, an event handler or a `javascript:` address counts,
  and so does a file of an unknown kind. The boards of a `design` starter hold a script, so such a template is refused.
- Only the starters for the types you offer are looked at. A template on `docs` and `page` whose page starter has a
  script is offered, for docs, by an app that leaves `page` out. An app that offers `page` too refuses the whole template.

A marketplace's list knows at most the names of a template's files. One whose code is inside a file is refused when it is
previewed or installed.

## Your marketplace

A marketplace is a folder or a GitHub repository with a `marketplace.json`
([format](../custom-types.md#marketplaces)). `source` is `owner/repo[/path][#ref]`, an `https://` address, or an absolute
folder.

- **A folder in your app works offline.** In a packaged Electron app put it outside the asar (`extraResources`): the
  daemon is another process and reads plain files.
- **It has your name.** The words **Official** and the mark beside them belong to the Open Artifacts marketplace alone.
  Yours shows its own title. The name `open-artifacts` is reserved.
- **Its installs are not in our public counts.**
- **You can list ours too**: `{ name: 'open-artifacts' }`, without a `source`. Only its templates are marked official.
- **It cannot be removed** by the person or an agent. The next version of your app can leave it out; what was installed
  from it stays.
- **`agentInstall: true`** lets an agent install its templates when the work asks for one, without asking the person.
  Default: false. Left out altogether, `marketplaces` keeps the official one with this on, as it is everywhere.

### Only from the marketplace itself

A marketplace's list may name templates kept somewhere else: a folder of another GitHub repository, or a package at an
address. Without a `marketplace.lock.json`, reading the list already asks those places. An app that promises its people
one source sets `sameSourceOnly: true`. Then, for every marketplace of the home:

- only entries with a relative path (`"source": "./types/brief"`) are offered. Others are refused with the reason, and
  nothing of theirs is fetched: not their manifest, not their pictures, not their package.
- an answer that redirects to another origin is not followed. GitHub's API, its raw files and, when the API
  refuses, the repository's list of branches on `github.com` are the source of a marketplace on GitHub.
- the public install counts of the official marketplace are not asked for, as they come from our website. Nor is our
  website's copy of its list, which is otherwise read the first time when GitHub does not give the list.

What is installed already stays. The limit is about marketplaces: to also stop a file or an address the person gives, set
`userAdded: false`.

### Preinstalled templates

`preinstall` installs each entry once, when the daemon starts. One the person uninstalls stays away. One that cannot be
fetched is tried again every five minutes while the daemon runs. A template from a folder marketplace follows that folder: when a new version of your app
brings newer files, the installed template becomes that version at the next start.

## Templates in your own pages

`oa.templates` does what the Templates page does, without any page of ours:

| Function | Does |
| --- | --- |
| `marketplaces()` | the marketplaces of this home, and whether more may be added (`mayAdd`) |
| `entries(marketplace, { refresh? })`, `search(query)` | what they have, with `blocked` where you do not offer it |
| `picture(address)` | one of an entry's pictures, as a `data:` address |
| `preview(entry)` | what a template is and may do, its files and its checksum; installs nothing |
| `install(entry, { sha256?, as? })` | installs `<template>@<marketplace>`; with `sha256`, exactly the previewed package |
| `installed()`, `previewUpdate(id)`, `update(id)`, `uninstall(id)` | what is here, and its updates |
| `form(template, { language? })` | the start form: its words, fields and first state |
| `create({ template, state, title?, folder? })` | makes the artifact from the filled-in form, and gives the prompt that starts an agent on it |
| `previewMarketplace(source)`, `addMarketplace(source)`, `refreshMarketplaces(name?)`, `removeMarketplace(name)` | the marketplaces themselves |
| `requests()`, `answer(id, 'install' \| 'decline')` | what agents wait for ([below](#when-an-agent-needs-a-template)) |

```js
const { state, view } = await oa.templates.form('meeting-brief');      // view.fields, view.prompts, view.bases
state.values.topic = 'Thursday: the budget';                           // what the person filled in, by field id
const made = await oa.templates.create({ template: 'meeting-brief', state });
startChat(made.prompt);                                                // the session adopts the artifact and works on it
showArtifact(made.viewUrl);
```

- **These functions are a contract.** Fields and functions are only ever added. The daemon's HTTP routes behind them are
  not, so call these and not the routes.
- **They are the person's acts.** `install` asks nobody. Call it from a click in your app or as your product's own
  decision, and never give it to an agent as a tool.
- **The words are the publisher's.** Show names, summaries and labels as text, never as HTML.
- A form of your own can use the logic of ours, from `@openartifactsai/protocol`: `startFormLayout(view)` says what goes
  first and what goes under more options, `selectStartPrompt` and `startFormProblems` keep the state right while the
  person fills it in.

### Our Templates view in a frame

To write no page of your own, frame ours, without the rest of the home page:

```js
import { embedLibrary } from '@openartifactsai/harness-kit/embed';

embedLibrary(iframe, { url, view: 'templates', harness: 'my-app', onOpenArtifact, onMessage });
```

`template: '<slug>@<marketplace>'` opens it on one template. It shows your marketplaces under their own titles, leaves
out what your app does not offer (adding a marketplace, making a template), and otherwise behaves as
[the library page](embedding.md#the-library-page) does: pass `language` to show it in your app's. `embedLibrary`'s options, like `oa.templates`, are only ever
added to.

## When an agent needs a template

An agent may come to a template that is not installed: the person named it, or it fits the work best.

1. **Its marketplace has `agentInstall: true`**: it is installed and the agent goes on.
2. **You gave `onInstallRequest`**: the agent is told that your app asks the person, and ends its turn. Your callback gets
   the request:

   ```js
   { id: 'ins_…', entry: 'status-report@my-app', name: 'Status report', summary: '…', base: ['docs'],
     marketplace: 'my-app', official: false, at: '2026-12-26T09:00:00.000Z', sessions: [{ session: 'chat-1', workspace: '…' }] }
   ```

   Return `'install'` or `'decline'`, or nothing and call `oa.templates.answer(request.id, …)` when the person clicks.
   Then every session that waited gets a message through `wake`, and the agent goes on: with the template, or without.
3. **Neither**: the agent tells the person where in your app they install templates (`places.templates`), or that your app
   has no place for it.

A request is one per template, however many sessions wait. It is kept on disk until it is answered and comes again, with
the same `id`, after a restart, so an answer the next day still works. It ends without one when its marketplace is gone or
has the template no more. A template the person installs some other way answers it with yes. After a
no, the same session is not asked again for two minutes. The answer comes from your app's own connection. Agents have no
tool for it, and `open-artifacts harness --stdio` leaves it out inside an agent's session. One thing is the person's to
change: with `agentAccess: full` in the settings of this home, an agent may install a template on the command line as they
could. What your app does not offer stays refused.

The message about the answer has the reason `task`, not `owner`: give it to the agent as a notice
([wake](wake.md)). `wake` should be able to start a turn in an idle session, or the agent goes on only when the person
writes.

## What agents say to the person

Elsewhere our texts send people to the home page or a terminal. In your home they never do. Give a place as words that
follow "in": `places: { templates: 'the Templates page of My App' }` becomes "The person can install it in the Templates
page of My App." For a place you do not name, the agent is told that your app does not offer it.

## When you run another agent app

Your app may start Claude Code, Codex, Pi or another agent app as its agent, and the person may have that app's own Open
Artifacts plugin installed. Its tools would stand beside yours and put artifacts in the person's library instead of your
home. Start the agent with **`OPEN_ARTIFACTS_PLUGIN=off`** in its environment: the plugin then stays out of that session.
Nothing is written down, and the person's own sessions have the plugin as before.

```js
import { PLUGIN_SWITCH } from '@openartifactsai/harness-kit';

spawn('pi', args, { env: { ...process.env, [PLUGIN_SWITCH]: 'off' } });
```

With it off, the plugin's MCP server answers with no tools, its hooks and watcher say nothing, a plugin that runs inside
its app registers nothing, and none of them starts a daemon. The plugin's skill can still be in the agent's list; the
commands it gives are refused with `plugin_off` and a sentence that says to use your tools.

| Agent app | The switch |
| --- | --- |
| Claude Code, Copilot CLI, Cursor, Grok Build | Reaches the plugin's MCP server from the environment you start the app with |
| Pi, Oh My Pi, OpenCode, Hermes, ZCode, DeepSeek Harness | The plugin runs inside the app and reads the app's own environment. A gateway or server of that app that was already running keeps what it was started with |
| MiniMax Code | Its tools go; its hooks do not get the variable, so a waiting comment can still be shown |
| Codex | **Does not reach its MCP server**, which Codex starts with a short list of variables. Turn the plugin off with Codex's own settings for that run (`-c`) |
| Antigravity, Devin, Kimi Work, Trae, WorkBuddy | Whether the app passes its environment on is not documented, and was not tried |

- An agent the agent starts inherits the switch, as it should: it is still your session.
- It leaves alone your own connection (`createHarness`, `open-artifacts harness --stdio`) and a runtime you carry. If you
  give the agent our MCP server yourself (`open-artifacts mcp`), set `OPEN_ARTIFACTS_PLUGIN=on` in that server's own `env`.
- A skill the person installed by itself, without a plugin, and an `open-artifacts` on the `PATH` still work.
- Plugins older than the switch do not know it. Say in your agent's instructions which tools are yours as well.

## Not in JavaScript

Write `<home>/host.json` yourself before you start the daemon, with the same fields and two more:

```json
{
  "schema": 1,
  "harness": "my-app",
  "title": "My App",
  "types": { "builtins": ["docs", "slides"], "thirdParty": "templates", "local": false },
  "marketplaces": { "default": [{ "name": "my-app", "source": "/Applications/My App.app/Contents/Resources/templates" }], "userAdded": false },
  "preinstall": ["meeting-brief@my-app"],
  "places": { "templates": "the Templates page of My App" }
}
```

- Set `OPEN_ARTIFACTS_HOME` to the home for `open-artifacts daemon start` and `open-artifacts harness --stdio`.
- `daemon.json` has `host`, the SHA-256 of the file the daemon started with. When it differs from your file's, restart the
  daemon. When it is missing, the runtime is too old: do not use it.
- For requests, declare `caps.installs` and take [`install.request`](../spec/harness-api.md#installrequest).
- Your program can install without a page of ours: `open-artifacts types install <template>@<marketplace> --yes`. Without
  `--yes` it asks in a terminal.

## What it does not do

- It does not work in the person's shared home, and two apps cannot share a home of this kind.
- Marketplaces that need a sign-in are not supported.
- It has no field that removes the line in an artifact that names its template and Open Artifacts.
- It is what your product offers, not a wall against the person: they own the computer, and could change the file or run
  another copy. What protects them from a template's code is in [security](security.md#type-packages).

## See also

- [Runtime and updates](runtime.md): carrying the runtime, with only the types you offer, and stopping it with your app
- [Embedding](embedding.md): showing an artifact's page
- [Testing](testing.md): the fake daemon and `doctor`
