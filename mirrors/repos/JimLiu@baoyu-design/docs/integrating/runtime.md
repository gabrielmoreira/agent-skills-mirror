# Runtime and updates

[中文](runtime.zh-CN.md)

After reading this you can ship Open Artifacts inside your app, know which copy starts the daemon when several apps carry
one, and choose how it updates.

## What the runtime is

The runtime is the content of the npm package `@openartifactsai/cli`: `scripts/open-artifacts.mjs` (the command line and
the daemon), and `vendor/` with the Shell, the type server and the built-in types. One daemon runs per Open Artifacts
home (`~/.agents/open-artifacts`, or `OPEN_ARTIFACTS_HOME`), shared by every app on the computer.

## Carrying one

Ship the runtime folder with your app and name it when you connect:

```js
const oa = await createHarness({
  harness: 'my-agent',
  runtime: { dir: '/Applications/MyAgent.app/Contents/Resources/open-artifacts', version: '0.16.1', update: 'prompt' },
});
```

`hello` registers it with the daemon (kept in `<home>/runtimes.json`), and the daemon copies the newest runtime a host
brought into the shared folder `<home>/runtime/<version>/`, so uninstalling your app does not take the computer back to
an older daemon. A registered folder that is gone is skipped.

The whole package is about 114 MB on disk, 39 MB compressed (December 2026). An app with a home of its own can carry
[only the types it offers](#only-the-types-you-offer).

The examples find the runtime they carry with `hostRuntime()` in
[`examples/harness-node/harness.mjs`](../../examples/harness-node/harness.mjs): the installed `@openartifactsai/cli`
package, or in this repository the built skill, read for its version. It returns nothing when
`OPEN_ARTIFACTS_DAEMON_BIN` is set, and throws when it finds no runtime.

With no `runtime`, the kit chooses among the runtimes other apps registered and the shared ones.
`OPEN_ARTIFACTS_DAEMON_BIN` (an `open-artifacts` entry file) skips the choice. When there is nothing to start it throws `no_daemon`, fix line: `Set OPEN_ARTIFACTS_DAEMON_BIN to the open-artifacts entry, or pass bin (createHarness:
runtime.dir).`

## Only the types you offer

An app that [carries Open Artifacts as its own](host-app.md) and offers some of the built-in types can leave the others
out of its package. Make the folder to ship from the npm package, in your app's build:

```bash
npx @openartifactsai/cli runtime pack resources/open-artifacts --types docs,slides
```

You list what goes in, so a type a later release adds stays out until you name it. The command says what it made:
the types, those that went in because a listed one uses them (`slides`, `design`, `data` and `motion` use
`design-system`), what was left out, and the size.

| Types | On disk | Compressed |
| --- | --- | --- |
| all nine | 114 MB | 39 MB |
| all but `motion` | 97 MB | 32 MB |
| `docs`, `slides` (with `design-system`) | 52 MB | 17 MB |
| `docs` | 34 MB | 12 MB |

(December 2026, measured with `tar` and gzip.) To add types later, name only the new ones. The folder keeps those it has:

```bash
npx @openartifactsai/cli runtime pack resources/open-artifacts --add sheets
```

`--from <folder>` takes the runtime from another folder than the command's own. `--json` prints
`{ dir, version, types, added, left, files, bytes, sourceBytes }`. The folder must be new, empty, or one this command
made; that one is replaced as a whole. From a build script in JavaScript, the kit does the same:

```js
import { packRuntime } from '@openartifactsai/harness-kit';

packRuntime({ from: 'node_modules/@openartifactsai/cli', to: 'resources/open-artifacts', types: ['docs', 'slides'] });
```

**What the app's users see.** The folder is a runtime like any other: pass it as `runtime.dir`. Its
`vendor/runtime.json` says which types it has.

- Agents and the template lists have those types only. `types.builtins` can offer fewer; it cannot offer one that is not
  in the folder, and `<home>/logs/daemon.log` names those it lists and the folder lacks.
- An artifact of another type stays in the library. Opening it says "My App was packaged without motion artifacts.", and
  its files are untouched. Nothing is downloaded at that moment.
- When the next version of your app carries more types, the kit replaces the daemon that runs, also when the version of
  Open Artifacts is the same, and those artifacts open. A daemon that already has all your types is left running, so a
  version with fewer types counts from the daemon's next start.

**It is for a home of your own.** A folder with some of the types does not start in the home the person's agent apps
share, where it would take the other types away from them: its daemon stops with a message that says so. It is never
registered or copied there. In your home, its copy is `<home>/runtime/<version>+types.<hash>/`, so two lists of types
never share a folder.

**Updates bring the whole package.** An update from npm installs all types. To keep only yours, declare the runtime
`update: 'bundled'` and update it with your app.

## Which one starts

When no daemon runs, the kit starts the **newest** runtime among your own, the registered ones and the shared ones, whose
Harness API versions meet yours, within the person's pin (`open-artifacts runtime pin ^0.14`) when one is set. A tie goes
to your own. A running daemon older than your own runtime is replaced.

A runtime you declare `update: 'bundled'` is one your app's package manager replaces in place (a plugin under
`node_modules`), so it never runs where it is: the kit starts its copy in `<home>/runtime/<version>/`, and makes that
copy first when there is none (the folder without the `node_modules` inside it, written aside and renamed into place).
A daemon running from your folder, or a type server it started there, would keep that folder from being replaced: on
Windows a folder a running process works in cannot be renamed, so the package manager's next update would fail
halfway. When the copy cannot be made, the kit starts your runtime where it is and writes why to
`<home>/logs/daemon.out`. With `daemon.own` instead of `runtime`, set `own.copy: true` for the same; a `daemon.bin`
override is always started as it is.

The kit starts it as `<your Node or Electron> <runtime>/scripts/open-artifacts.mjs daemon run`, detached, with
`ELECTRON_RUN_AS_NODE=1`, so an Electron app needs no separate Node. Its output goes to `<home>/logs/daemon.out`; a
start that fails throws `daemon_failed` naming that file. An Electron app with its `RunAsNode` fuse off starts it itself
([below](#electron-apps-with-the-runasnode-fuse-off)).

A home with a `host.json` ([your app carries Open Artifacts as its own](host-app.md)) also needs a daemon that started
with that file: one of an earlier file is replaced, and a runtime too old to know the file is not used.

## When your app quits

A daemon the kit starts outlives your app: other apps and open pages may be using it, and it exits by itself after 30
minutes with nothing connected. It runs on your executable, though, and so do its type servers. On Windows a file a
process runs on cannot be replaced, so an updater that replaces your app in place fails while they run. Set
`daemon.endWithApp` there:

```js
const oa = await createHarness({
  harness: 'my-agent',
  runtime: { dir: runtimeDir, version: '0.40.5' },
  daemon: { endWithApp: process.platform === 'win32' },
});
```

The daemon then watches the process that called the kit. Once it is gone (it quit, crashed or was killed; nothing has to
run on the way out), the daemon stops its type servers and exits, within about a second, and writes
`daemon <version> stopped (the app that started it, pid <pid>, has quit)` to `<home>/logs/daemon.log`. It does not wait
for work in progress. A newer runtime the daemon switches to keeps watching the same process.

Other apps connected at that moment reconnect, and one with `autoStart` (the default) starts a daemon on its own
executable; with none, open pages stop working until an app starts the daemon again. Only a daemon your app starts is
tied to it: one that already ran is used as it is. The default is `false`. A runtime older than this option ignores it.

The kit passes the process id as `OPEN_ARTIFACTS_APP_PID` in the daemon's environment, also in the `env` your own
`daemon.spawn` gets. Installers that put each version in a folder of its own (Squirrel.Windows) do not need the option.

## Electron apps with the RunAsNode fuse off

An Electron app whose `RunAsNode` fuse is off cannot run a script with `ELECTRON_RUN_AS_NODE=1`, so the kit's own start
fails. Give the kit `daemon.spawn` and start the daemon with
[`utilityProcess.fork`](https://www.electronjs.org/docs/latest/api/utility-process) instead:

```js
const { utilityProcess } = require('electron');
const { createWriteStream } = require('node:fs');

const oa = await createHarness({
  harness: 'my-agent',
  runtime: { dir: runtimeDir, version: '0.16.1' },
  daemon: {
    spawn: ({ bin, args, env, logFile }) => {
      const child = utilityProcess.fork(bin, args, {
        env: { ...env, OPEN_ARTIFACTS_NODE_CHILDREN: 'threads' },
        stdio: 'pipe',
        serviceName: 'Open Artifacts',
      });
      const log = createWriteStream(logFile, { flags: 'a' });
      child.stdout?.pipe(log);
      child.stderr?.pipe(log);
      return child; // optional: lets the kit try the next runtime as soon as this one ends
    },
  },
});
```

The kit hands `spawn` the entry (`bin`), `['daemon', 'run']`, the environment with `OPEN_ARTIFACTS_HOME` and without
`ELECTRON_RUN_AS_NODE`, and the log file (`<home>/logs/daemon.out`, whose folder exists). It still chooses the runtime,
waits for the daemon, checks its version, and tries the next runtime when one does not start; a start that throws is
named in the `daemon_failed` message. Return the process (anything with `once('exit')`) to move on as soon as it ends;
otherwise the kit waits until its timeout. With no `spawn` nothing changes.

Inside a utility process `process.argv` is `[<Electron Helper>, <bin>, ...args]`, the same shape as Node's, so the
daemon reads its arguments without a wrapper (checked with Electron 42, 44 and 45).

**Stop the daemon when your app quits.** Electron ends a utility process with the app, without a signal the daemon
could act on: `daemon.json` and `daemon.lock` stay in the home, the type servers are cut off wherever they were, and
`daemon.log` says nothing. Ask the daemon to stop first and wait a bounded time for it to end:

```js
let daemon = null; // in `spawn`: daemon = child; child.once('exit', () => { daemon = null; });
let leaving = false;

app.on('before-quit', (event) => {
  if (leaving || !daemon) return; // this app forked no daemon: another app's was already running
  leaving = true;
  event.preventDefault();
  const timer = setTimeout(() => app.quit(), 8000); // the daemon waits up to 6 s for its type servers
  daemon.once('exit', () => {
    clearTimeout(timer);
    app.quit();
  });
  daemon.kill(); // SIGTERM on macOS and Linux
});
```

On `SIGTERM` the daemon stops its type servers through their own handlers, waits for them, removes `daemon.json` and
`daemon.lock`, and writes `daemon <version> stopped (SIGTERM)` to `<home>/logs/daemon.log`; it usually ends within
milliseconds, and takes up to 6 s when a type server is slow to finish. Stop only a daemon your app forked: when
another app's daemon already ran, `spawn` was never called and there is nothing to stop. On Windows `kill()` ends the
process at once, as quitting does. Files left behind are replaced by the next daemon that starts, also when the
process id written in `daemon.lock` now belongs to another program: the lock counts as held only while that process
listens where `daemon.json` says (another home's daemon that answers there does not count), or, with no `daemon.json`
of its own yet, for a minute while it starts. When several apps start a daemon at the same
moment, as they do once the one they shared is gone, one gets the lock. The other processes exit, and `ensureDaemon`
waits for the daemon that runs and answers with it. [`examples/harness-electron`](../../examples/harness-electron/src/daemon-spawn.mjs) does this
(`stopDaemonUtilityProcess`; checked with Electron 42 on macOS, with and without the stop).

**Type servers.** The daemon starts the built-in types' servers as child processes of its own executable. When the
daemon runs inside an Electron process, that executable is an Electron helper or your app and must not be started as
Node, so the daemon runs them in worker threads of its own process instead. It decides from how it runs itself, without
starting anything:

- `OPEN_ARTIFACTS_NODE_CHILDREN=process|threads` in the daemon's environment wins (the snippet above sets `threads` in
  the `env` it passes to `fork`, to say so explicitly);
- under plain Node it uses child processes;
- under Electron running as Node (`ELECTRON_RUN_AS_NODE` honoured, no `process.type`) it uses child processes;
- inside an Electron process (`process.type` is set, as in a utility process) it uses threads. An app whose fuse is on
  that forks the daemon in a utility process and wants child processes sets `OPEN_ARTIFACTS_NODE_CHILDREN=process`.

`ELECTRON_RUN_AS_NODE` in the environment does not decide it: an app with the fuse off may have it set and ignore it.

`open-artifacts doctor` shows the choice ("Type server processes"), `GET /__open-artifacts/health` returns it as `nodeChildren`, and
the daemon log says it once. A third-party type whose server command is not `node` still runs as a child process.

Limits of threads mode:

- A type server shares the daemon's memory: no memory isolation, and a server that runs out of memory takes the daemon
  with it. Each thread loads its own WebAssembly, so the daemon uses more memory than one process would.
- The daemon ends with your app, since a utility process does not outlive it; ask it to stop before you quit (above),
  or its state files stay behind. The next app that connects starts it again.
- When a newer runtime should replace the running daemon, the daemon stops and leaves the start to your app's kit,
  which does it on the next connection; it does not start a copy of your app.
- A stop asks a server to end (its `SIGTERM` handler runs); one that does not end in time is terminated, and its
  `exit` handlers do not run.
- Processes a threaded server started itself, such as a connector's stdio MCP server, are stopped by that server's
  `exit` handler. When the server is terminated or the daemon process dies abruptly, that handler does not run: those
  processes are not signalled and end when their stdin closes, as a stdio MCP server does.
- `process.cwd()` in a server returns its type folder, but the operating system's working directory is still the
  daemon's, so relative file paths passed straight to native code resolve against the daemon's folder.

## Updates

| Policy | What the daemon does |
| --- | --- |
| `prompt` (default) | checks the registry once on first entry to the home page and at most once a day in the background, and tells subscribed adapters (`runtime/update` event); downloads nothing until someone says yes |
| `auto` | also downloads in the background (starting right away when a check finds a newer version or when switched to `auto`) |
| `bundled` | never checks; uses the runtimes on this computer |

Which policy is in effect, first match wins:

1. **The machine.** `OPEN_ARTIFACTS_RUNTIME_UPDATE=off`, or a machine policy file with `{"runtimeUpdate": "off"}`
   (`$OPEN_ARTIFACTS_MACHINE_POLICY`, else `/Library/Application Support/Open Artifacts/policy.json`,
   `/etc/open-artifacts/policy.json`, `%ProgramData%\Open Artifacts\policy.json`; when that file is missing, the one
   placed before 0.23 under `Open Artifact` or `/etc/open-artifact/`) switches checks and updates off.
2. **The person.** `settings.json` `runtime.update`, set from the home page version dialog / **Settings → About**, or with `open-artifacts runtime policy auto|prompt|bundled`
   (`default` removes it).
3. **The adapters.** The most conservative `update` of the registered runtimes; an adapter that says `bundled` abstains
   unless every one says `bundled`.
4. `prompt`.

`open-artifacts runtime policy` with no word prints the policy and where it comes from.

### Saying yes from your app

```js
oa.on('event', (event) => {
  if (event.type === 'runtime/update' && event.available) offerUpdate(event.available);
});
// when the person agrees:
const { installed, pending, message } = await oa.runtime.update();   // or update('0.16.1')
const status = await oa.runtime.status();
```

`oa.runtime.status()` answers what `open-artifacts runtime status --json` prints: the running version, the one that
would start, every runtime here, the policy and its source, the pin, the registry, the last check and a pending switch.
`oa.runtime.update(version?)` installs the newest compatible runtime, or that version; it is refused with `not_granted`
when the person chose `bundled` or the machine switched updates off. Both throw `unsupported` (fix line: `Update the
Open Artifacts runtime this computer runs.`) when the daemon does not list the feature `runtime.update`.

To say what the person agrees to, read these in the status. Each is left out when it does not apply or is not known, and
a daemon from before them sends none:

| Field | |
| --- | --- |
| `check.size` | about how many bytes the update to `check.available` downloads on this computer |
| `check.important` | `true`: the runtimes here are older than a version nobody should stay below, for a security fix or lost data |
| `check.requires.desktop` | the oldest Open Artifacts Desktop that works with `check.available` |
| `download` | while the daemon downloads an update, whoever asked for it: `version`, `received` and `total` bytes (`total` is `null` until the registry says it). Gone when the update is done or has failed |

Ask for `status()` again, about once a second, to show the progress. `received` starts again from 0 when the small
download below gives way to the whole package. Two updates asked for at once share one install and get the same answer.

### What an update downloads

- **What changed**, about 1 MB, when a runtime here is one of the five releases before the new one: the version
  `<new>-from.<old>` of `@openartifactsai/cli-delta`. The new runtime is put together from it and that older folder,
  which stays as it is. Any folder of that version serves, also the one your app carries, unless it was
  [packaged with only some types](#only-the-types-you-offer).
- **The whole package**, about 40 MB, otherwise: when there is no such delta, when Node cannot read it (before 22.19 and
  24.6), and whenever anything about it is not right. That happens in the same update; `<home>/logs/daemon.log` says why.
- **The media providers** of the new version, beside it, when this computer has used them or a runtime here carries them
  ([media sources](media.md)). When that fails the update goes on, and they are downloaded at their first use.

### How an update is checked

- The source is `@openartifactsai/cli` on the npm registry: `$OPEN_ARTIFACTS_REGISTRY`, else `settings.json`
  `runtime.registry`, else the usual npm configuration (`$npm_config_registry`, the user `.npmrc`, then the global
  npmrc `$NPM_CONFIG_GLOBALCONFIG` names, where an app that runs npm for its agent may set a mirror), else
  `registry.npmjs.org`. Plain `http` only for a loopback registry.
- The check sends no credentials, no cookies and nothing about the person or their artifacts. It picks the newest
  version that is not a pre-release, not deprecated, within the pin, runs on this Node, and speaks the Harness API of
  every adapter seen lately.
- The tarball is refused unless its sha512 matches the registry's `dist.integrity`. The registry's provenance
  attestation is recorded and shown by `runtime status`, **not verified**.
- A runtime put together from a delta has to be the published one, file by file. The registry's metadata of the new
  version names a digest over every path, executable bit and sha256 of the package (`openArtifacts.content`). What the
  delta lists is held against that before anything is written, and each file against the list. So the delta itself need
  not be trusted, nor the older folder.
- A tarball may be 256 MiB, unpacked 1 GiB.
- Old versions in `<home>/runtime` are removed a minute after the daemon starts, then looked for once an hour, whether
  they were installed or copied from an app. A home that several apps use keeps the three newest. A home of your own
  (with a [`host.json`](host-app.md)) keeps the version its daemon runs. The running version, newer ones and the one the
  person pinned always stay. A folder still in use on Windows goes the next time, so your app has nothing to clean up.
- The daemon switches to the new runtime once it is idle (no open page, no tool call or long action running), when the person clicks **Restart now** (`POST /api/open-artifacts.runtime.restart`, person-only), or at the
  next start. Updates are logged to `<home>/logs/daemon.log`.

## Anonymous statistics

The daemon counts installs of official templates and, once a day, a few numbers about its use, after telling the person
and until they turn it off: [Anonymous statistics](../statistics.md) says exactly what. To keep them off for your users,
start the daemon with `OPEN_ARTIFACTS_STATISTICS=off` in its environment (the kit and the stdio bridge pass yours on).
Then nothing is counted, sent or asked for, the notice is not shown, and Settings → Statistics says that the environment
turned them off.

The daemon keeps the environment it was started with, and every app on the computer shares it. So this covers a daemon
your app starts, or one of its own (`OPEN_ARTIFACTS_HOME`); one that another app started goes by the person's own choice.
Do not change the person's `statistics` setting for them, and do not call `statistics.notice` unless your interface
showed them the notice itself. A [site](../hosting.md) never counts or sends anything.

## A launcher that downloads its runtime

A plugin that cannot carry the runtime (Doubao Work's: its plugins hold only skills, at most 16 MB; MiniMax Code's: it
loads no plugin of more than 1024 files or with names beyond plain ASCII) carries a launcher instead,
`scripts/open-artifacts.mjs` in its skill: `packages/daemon/src/light-launcher.ts` bundled with the plugin's own
settings (`plugins/doubao/src/`, `plugins/minimax/src/`), which MiniMax Code's MCP server and hooks run too. On each call it runs the highest runtime
here, registered or shared, whose version is at least the plugin's (its SKILL.md was rendered by that version) and
whose Harness API versions meet its own, within the pin. When there is none, it downloads exactly the plugin's version,
never the latest and always the whole package, with the same code as an update (`packages/daemon/src/runtime-download.ts`: the npm configuration,
the sha512 check, the tarball reader, a staging folder renamed into `<home>/runtime/<version>/`). It asks the npm
configuration's registry first and `registry.npmjs.org` when that one lacks the version; `$OPEN_ARTIFACTS_REGISTRY` or
`runtime.registry` names the only one.

That download is allowed in protected mode. It is the runtime the person chose by
installing the plugin, fetched late. It never changes the pin or the policy. It does not happen when the machine
switches updates off, or when the pin keeps out the plugin's version and every newer one; the command then says how to
install a runtime by hand. `node "<skill>/scripts/open-artifacts.mjs" runtime-path` prints the choice as JSON without
downloading or starting anything.

A `hook` never downloads: an app gives a hook seconds (MiniMax Code stops one after 10), so with no runtime here the
launcher exits 0 at once, saying nothing. The session is registered by its next hook, once something else (the MCP
server's first start, which has 10 minutes in MiniMax Code) has downloaded the runtime.

## Commands

| Command | Does |
| --- | --- |
| `open-artifacts runtime status [--json] [--check]` | the runtimes here, which one starts, and what the last check found: the version, about how much it downloads, and whether it is important or needs a newer Desktop; `--check` asks the registry now |
| `open-artifacts runtime update [--version <x.y.z>]` | installs the newest compatible runtime, or that version |
| `open-artifacts runtime pin <range> \| --clear` | keeps the runtime within a range |
| `open-artifacts runtime policy [auto\|prompt\|bundled\|default] [--json]` | prints or sets the person's policy |
| `open-artifacts runtime pack <folder> --types <type,…> [--from <folder>] [--json]` | makes a runtime folder with [only those built-in types](#only-the-types-you-offer), for an app's package; `--add <type,…>` instead of `--types` adds to the one that is there |
| `open-artifacts daemon restart` | stops the running daemon, waits for its process to exit, and starts another (a start when none runs) |

`update`, `pin`, changing `policy` and `daemon restart` require [full access](../settings.md#agent-permissions) in an agent session.

From your app, `harness.daemon.restart()` does the same for the person (a "Restart" button) and connects to the new
daemon; the kit's `restartDaemon(options)` is the call without a connection. Only a daemon that answers its health
check is stopped, and the answer names its process, so a process that merely reuses an old pid is never signalled. A
daemon that runs but does not answer in time (it is busy, or held) is left alone too: the call fails with
`daemon_failed`, whose message names its pid; `findDaemon(home)` tells such a daemon (`answers: false`) from none
(`null`). Every open page and connected app reconnects, and the kit takes your top-level views back; open one again
(`oa.view(url)`) only when `onViewEnded` says it ended.

`harness.daemon.stop()` is the person's "Stop": it stops the daemon the same way and waits for its process to exit,
and from then on your harness does not start it again by itself: it does not reconnect, and calls that would connect
fail with `disconnected` instead of starting a daemon. `on('state')` gets `stopped` (a drop is `disconnected`, and the
kit reconnects from it), `harness.connected` is false and `harness.daemon.stopped` is true, so a services panel can say
"Stopped" rather than "Reconnecting". `harness.daemon.start()` starts one (also under `autoStart: false`) and
connects, attaching your sessions again; `harness.daemon.restart()` and `harness.ready()` also end the stop. The kit's
`stopDaemon(options)` is the call without a connection.

The daemon is shared, and a stop holds only while nothing else wants it: another app's kit reconnects by itself and,
with `autoStart` (the default), starts the daemon again within its reconnect delay (measured: under half a second with
a 200 ms delay); so does any `open-artifacts` command line, MCP bridge or hook that runs. `stop()` answers
`{ stopped, others }`: `others` lists the other apps' connections the daemon had (`connection`, `harness`, `title`,
`polling`, `sessions`; your own left out), or is `null` when that could not be read, so you can tell the person that
those apps may start it again. Your harness stays stopped even when another app has started a daemon; `readDaemon(home)`
says whether one runs, and `start()` connects to it without starting another.

## Artifacts from a newer release

Two apps may carry different runtimes, and a person may open on an older one an artifact a newer type release wrote.
The tools then treat it as read-only ([tools](tools.md#artifacts-written-by-a-newer-release)).

## A single executable

For an app with neither Node nor Electron, `open-artifacts-<platform>-<arch>` (`.exe` on Windows) is Node with the
runtime inside. It has the same command line as `open-artifacts`, so your app ships it and runs
`open-artifacts-darwin-arm64 harness --stdio --harness my-agent` ([other languages](non-node.md)).

On first use it unpacks the runtime into the shared folder `<home>/runtime/<version>/`, checked by sha512 as an update
is, and runs it from there. That folder is an ordinary shared runtime: a newer one on the computer may still start
instead, run by the executable's Node. The daemon and the type servers it starts run on the executable too, so the
computer needs no `node`.

The commands the daemon gives an agent (in the skill text and in tool answers) start with the executable's path instead
of `node`, quoted when it has spaces or shell characters (on Windows that is always, because of the backslashes), and `open-artifacts doctor` says `Node.js <version> (inside the single-file
executable <path>)`. Two limits:

- In PowerShell a quoted program path must be called with `&` (`& "C:\Program Files\My Agent\open-artifacts-win32-x64.exe" …`).
  The daemon's text does not add the `&`, so an agent running such a command in PowerShell has to.
- The executable has been built and tested on macOS arm64 only. Other platforms build with the same script but are
  untested.

It is not published yet: build it yourself for each platform you ship, on that platform.

```text
npm run build
node scripts/build-skill.mjs
node scripts/build.mjs --only sea      # dist/sea/open-artifacts-<platform>-<arch>
```

The Node that builds it is the one inside it: an official nodejs.org build of Node 25.5 or later (`--node <path>` or
`OPEN_ARTIFACTS_SEA_NODE` to choose one). A Node built without single executable support, such as Homebrew's, cannot
be used. On macOS the result is signed ad hoc; sign it with your own identity before you ship it.
