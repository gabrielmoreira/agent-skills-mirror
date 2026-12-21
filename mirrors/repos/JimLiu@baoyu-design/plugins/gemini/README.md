# Open Artifacts for the Gemini app

[简体中文](README.zh-CN.md)

The Gemini app for macOS connects to MCP servers but has no plugins, hooks or file tools. Add Open Artifacts there as
a local MCP server. Gemini then makes decks, designs, boards, spreadsheets, dashboards, docs, pages and animations as
artifacts, and writes their files through the `Artifact` tool. (Antigravity is another app, with a
[plugin](../antigravity/README.md) of its own.)

## Set it up

There are two ways. With [Open Artifacts Desktop](../../README.md), or the command line installed, let Open Artifacts
install it, and it keeps it up to date. Otherwise give Gemini an `npx` command, which needs nothing else installed
besides Node.js 22.18 or later.

### With Open Artifacts Desktop or the command line

1. In Open Artifacts Desktop, open **Agent plugins** and click **Install** on **Gemini**. Or run:

   ```bash
   open-artifacts agents install gemini
   ```

   This puts a small folder in the Open Artifacts home (`~/.agents/open-artifacts/gemini/open-artifacts/`). Its `mcp.sh`
   runs the newest Open Artifacts runtime on this computer, with Node.js 22.18 or later when there is one, else with
   Open Artifacts Desktop's own executable, so a computer with only Desktop needs no Node.js.
2. Add it in Gemini as [step 2 below](#2-add-it-in-gemini) describes. For **Command**, copy the line under the page's
   **Steps** button (or the one `open-artifacts agents guide gemini` prints). For a person named alex it is:

   ```text
   /bin/sh /Users/alex/.agents/open-artifacts/gemini/open-artifacts/mcp.sh
   ```

The page then shows whether Gemini runs it, with which command, and whether it has full file access. **Update**, or
**Update all**, replaces the folder; the command in Gemini stays the same. The page never changes Gemini's own
settings: adding the connector, and removing it, is done in Gemini.

### With npx

#### 1. Get the command for Gemini

Gemini starts the server without your terminal's `PATH`, so it finds neither `npx` nor `node` by name: a plain
`npx @openartifactsai/cli …` fails with `env: node: No such file or directory`. The command below starts with
`/usr/bin/env PATH=…`, which tells it where Node is. If you installed Node with Homebrew or with the installer from
nodejs.org, use it as it is:

```text
/usr/bin/env PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin npx -y @openartifactsai/cli@latest mcp --harness gemini
```

With nvm or another version manager, Node is in another folder. This prints the line for your setup:

```bash
echo "/usr/bin/env PATH=$(dirname "$(node -p process.execPath)"):/usr/bin:/bin npx -y @openartifactsai/cli@latest mcp --harness gemini"
```

That folder belongs to one Node version. After you remove that version, print the line again and update the connector.

To check a line, paste it into Terminal and press Return. If it is right, it prints nothing and waits; press Control-C
to stop it. The first start downloads the package, so it needs a network connection and takes a little longer.

#### 2. Add it in Gemini

1. In Gemini's sidebar, click **Customize**, then open **Connectors**.
2. Click **+ Custom**. The **Connect to an MCP server** dialog opens.
3. Leave **Local MCP** selected. **Cloud MCP** takes a public URL and is not for a server on your Mac.
4. Fill in the dialog:

   | Field | What to enter |
   | --- | --- |
   | Name | `Open Artifacts` |
   | Description | Any text, for example `Make slide decks, docs, dashboards, whiteboards and pages as live local artifacts` |
   | Command | The whole line from step 1, or the `mcp.sh` line above |
   | Allow full file access | Ticked |

   **Allow full file access** is needed. Without it, Gemini runs the server in its sandbox, where it cannot read or
   write the files it needs, nor write artifacts.
5. Click **Next**. Gemini starts the server once to check it.
6. On the next page, tick **I understand and accept the security and privacy risks of connecting this custom app.**,
   then click **Connect**.

Open Artifacts is now listed under **Custom apps** in Connectors. Gemini starts the server only when a chat uses it.

### If it does not connect

- **Couldn't start server** after **Next**: make sure **Allow full file access** is ticked, then click **Next** again.
  Without it, **View logs** shows errors such as `Cannot find module …`.
- `env: node: No such file or directory` in **View logs**: the `PATH=` part does not include Node's folder. Print the
  line as step 1 describes.
- Any other error: check the line in Terminal as step 1 describes.

### Install it yourself instead

To keep one fixed version, install the command line and give Gemini the full paths of `node` and `open-artifacts`:

```bash
npm install -g @openartifactsai/cli
echo "$(which node) $(which open-artifacts) mcp --harness gemini"
```

Use the line the second command prints as **Command**, for example
`/opt/homebrew/bin/node /opt/homebrew/bin/open-artifacts mcp --harness gemini`. If it contains `not found`, the install
did not finish.

With the [Antigravity plugin](../antigravity/README.md) installed, you can use its copy instead, which
`open-artifacts agents update antigravity` keeps current. This prints that command:

```bash
echo "$(which node) $HOME/.gemini/config/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness gemini"
```

## Use it

In a chat, @-mention **Open Artifacts** (the chat switches to Task mode) and ask for what you want: "make a 5-slide
deck on …", "a pomodoro timer page". Gemini asks before each tool call. **Allow once** asks again next time;
**Always allow** stops asking for that tool. The page opens in your browser once Gemini writes it, and its link is in
the reply.

New artifacts go to your Open Artifacts folder, `~/OpenArtifacts/artifacts/<slug>`. Gemini starts the server in the
temporary folder, which is not a project folder ([Settings](../../docs/settings.md)).

## Comments and "Send to agent"

Gemini has no hooks, and nothing from outside can start a Gemini turn. After you comment on the page and press
**Send**, go back to a Gemini chat and say **"check the comments"**. Open Artifacts counts all of the app's chats as
one session, so any chat finds the artifact (`Artifact {action: "list"}`) and reads what you sent. Pending messages
also come back in the result of Gemini's next Open Artifacts call. The `gemini` profile's rules tell Gemini to remind
you of this whenever it gives you a page.

## Upgrade

Installed with Open Artifacts: Open Artifacts Desktop's **Update** (or `open-artifacts agents update gemini`) replaces
the folder, and the launcher in it always runs the newest runtime on this computer, so updating Desktop is enough.
Then quit and reopen Gemini. With the npx line, `@latest` makes npx look up the newest release each time Gemini starts the server, so quitting and
reopening Gemini is enough. If you installed it yourself, run `npm install -g @openartifactsai/cli@latest` (or
`open-artifacts agents update antigravity` for the Antigravity copy), then quit and reopen Gemini.

## What was checked

Gemini 1.159.4 (macOS, 2026-12-20), with a 0.32.1 runtime and no `--harness`. The connector started with full file
access in `/private/tmp`, and listed the three tools. In Task mode, Gemini made a page artifact (a pomodoro timer)
by writing `index.html` through `Artifact {action: "publish", url, files}`, and the page worked. Without full file
access the server did not start. The `gemini` profile and the shared chat-app session came after this run. They were
replayed against the source the way Gemini starts the server (in `/private/tmp`, with the GUI's `PATH`, no session
variable, two chats as two processes): the rules arrive in `initialize`, the artifact goes to the Open Artifacts
folder owned by `gemini:app`, the second chat lists it as its own, and a request sent from the page arrives in the
result of the second chat's first call. That has not yet been run in the app itself. The npx line was replayed the same
way, split on spaces with no shell: `initialize` answered in 0.5 s with the package in npm's cache and 1.5 s with an
empty cache, while a plain `npx …` failed with `env: node: No such file or directory`. It has not been run in the app
either. The folder `open-artifacts agents install gemini` puts in place was replayed the same way: its `mcp.sh` ran the
launcher with Homebrew's Node.js, and with an Open Artifacts Desktop build's executable as Node (Electron 45), and
both answered `initialize`. `agents list` read this Mac's Gemini store and named the command its connector runs.
