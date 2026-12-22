# Open Artifacts for the Gemini app

[简体中文](README.zh-CN.md)

The Gemini app for macOS connects to MCP servers but has no plugins, hooks or file tools. Add Open Artifacts there as
a local MCP server. Gemini then makes decks, designs, boards, spreadsheets, dashboards, docs, pages and animations as
artifacts, and writes their files through the `Artifact` tool. (Antigravity is another app, with a
[plugin](../antigravity/README.md) of its own.)

## Set it up

[Open Artifacts Desktop](../../README.md) and the command line can install, update and remove the connector.
To add it yourself in Gemini, follow [With npx](#with-npx). That method requires Node.js 22.18 or later.

### With Open Artifacts Desktop or the command line

1. Open Gemini at least once so it creates its local connector store.
2. In Desktop, open **Agent plugins** and click **Install** on the **Gemini** row. If an earlier install copied the
   launcher but the connector is missing, click **Repair**. The local MCP server needs access to load its files and
   write artifacts. Review the request and click **Allow Full Access** only if you trust Open Artifacts to read, write
   and execute files across this Mac and access the network.
3. Quit and reopen Gemini. In **Customize → Connectors → Custom apps**, look for **Open Artifacts**.

From a terminal, run `open-artifacts agents install gemini` (or `open-artifacts agents repair gemini` for an
incomplete install). When the command stops with `needs_approval`, review the requested access. To approve it,
repeat the same command with `--approve` followed by the fingerprint it printed. Then reopen Gemini as in step 3.

Open Artifacts puts the launcher in `gemini/open-artifacts/` under the Open Artifacts home and registers
`/bin/sh …/mcp.sh` in Gemini. The script runs the newest Open Artifacts runtime on this Mac using Node.js 22.18
or later, or Desktop’s own executable if Node.js is unavailable. Desktop checks the launcher, the connector’s
command and permissions, and its three registered tools.

If installation fails, check the message on the Gemini row. The codes below also appear in the CLI’s `--json` output.

- **Missing store** (`gemini_store_missing`). Open **Customize → Connectors** in Gemini and try again.
- **Unavailable store** (`gemini_store_unavailable`). Quit Gemini and retry. Open Artifacts won’t replace an
  unreadable or incompatible store.
- **Spaces in the path** (`gemini_path_spaces`). Gemini splits the command at spaces. If the Open Artifacts home
  path contains whitespace, you can use the manual npx setup below without moving your library.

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
   | Command | The whole line from step 1 |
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

## Update or uninstall

- **Desktop or the command line.** **Update** (`open-artifacts agents update gemini`) replaces the launcher
  folder and keeps the connector’s command and existing full file access. To remove both the connector and
  its folder, choose **⋯ → Uninstall** on the Gemini row and confirm, or run `open-artifacts agents uninstall gemini`.
  Open Artifacts only removes the connector that runs this exact launcher command. Connectors using `npx` or another
  path stay in place.
- **Manual setup.** With `@latest`, npx checks for the newest release when Gemini starts the server. For a global
  install, run `npm install -g @openartifactsai/cli@latest`. For the Antigravity copy, run
  `open-artifacts agents update antigravity`. Remove a manual connector in Gemini’s **Customize → Connectors**.

Quit and reopen Gemini after a change. Your artifacts stay in your library.

## What was checked

Gemini 1.159.4 (macOS, 2026-12-20), with a 0.32.1 runtime and no `--harness`. The connector started with full file
access in `/private/tmp`, and listed the three tools. In Task mode, Gemini made a page artifact (a pomodoro timer)
by writing `index.html` through `Artifact {action: "publish", url, files}`, and the page worked. Without full file
access the server did not start. The `gemini` profile and the shared chat-app session came after this run. They were
replayed against the source the way Gemini starts the server (in `/private/tmp`, with the GUI's `PATH`, no session
variable, two chats as two processes): the rules arrive in `initialize`, the artifact goes to the Open Artifacts
folder owned by `gemini:app`, the second chat lists it as its own, and a request sent from the page arrives in the
result of the second chat's first call.

We tested the npx line in the same environment, split on spaces with no shell. The `initialize` call took 0.5 s with
the package in npm’s cache and 1.5 s with an empty cache. A plain `npx …` failed with `env: node: No such file or directory`.
The npx line has yet to be tested in the app. We also tested the installed `mcp.sh` with Homebrew’s Node.js and with
a Desktop build’s executable as Node (Electron 45). Both answered `initialize`.

We also tested Desktop’s **Uninstall** and **Install** with Gemini 1.159.4 on macOS. After each change we quit
and reopened Gemini and searched for `open` in **Customize → Connectors**. Uninstall removed the entry.
After approval and installation, **Open Artifacts** appeared under **Custom apps**. Its details listed
`Artifact`, `ArtifactData` and `ArtifactComments`, each set to **Always ask**. The registered command answered
`initialize` and `tools/list` with runtime 0.33.1.
