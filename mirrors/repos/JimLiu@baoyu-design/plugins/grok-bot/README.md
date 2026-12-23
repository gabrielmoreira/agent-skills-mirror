# Open Artifacts for Grok Bot

[中文](README.zh-CN.md)

For Grok Bot, xAI's app whose Bots work on a cloud computer. (Grok Build, the `grok` command line, is another app with
[its own plugin](../grok/README.md).) Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs,
animated films and design systems as folders of files that open in one local page where you view, edit, comment and
export.

The plugin is one skill. It has the Bot run Open Artifacts **on your own computer**, through Grok Bot's access to it, so
artifacts stay in your folders and pages open in your browser. `open-artifacts-grok-bot.zip` (about 35 KB) holds the
skill; the runtime comes from npm the first time a Bot uses it (about 40 MB).

Tried in Grok Bot 1.10.0 on macOS: see [What was checked](#what-was-checked).

## What you need

- The Grok Bot desktop app on the computer that will keep the artifacts, signed in and running.
- Node.js 22.18 or newer on that computer, on the `PATH` of your login shell.
- An Open Artifacts release newer than 0.34.0: the skill's command line uses options that release does not have.

## Install

Grok Bot has no page where you upload a skill, so a Bot takes the plugin's ZIP and saves the skill in it as a private
skill. All your Bots share your private skills.

### With Open Artifacts Desktop

1. Open **Agent plugins** in the sidebar and press **Install or Update** on Grok Bot's row. Desktop writes the ZIP it
   carries (nothing is downloaded) and opens Grok Bot with a message for your primary Bot.
2. In Grok Bot, press **Confirm** when it asks about the message from a link, then send the message.
3. Approve the copy: the Bot copies the ZIP from your computer, saves the `skills/open-artifacts` folder word for word as
   a private skill named `open-artifacts`, reads it back and tells you its version.
4. Allow commands on your computer: when the Bot asks, or in **Settings → Computer → Your computer → Execution on this
   computer**. With **Ask every time** you approve each command and each file the Bot copies, several for one artifact;
   **Always allow** lets your Bots run any command on this computer, not only Open Artifacts'.

Desktop hands the message over and cannot see what comes of it. When Grok Bot shows no message, you have no primary Bot,
or there is a draft in its message box: press **Copy the Message** under the row and send it to any of your Bots.

### With the command line

```bash
open-artifacts agents prepare grok-bot
open-artifacts agents guide grok-bot
```

The first writes the ZIP to `<home>/agent-plugins/grok-bot/open-artifacts-grok-bot.zip`; the second prints the same message,
with that path in it. Send it to one of your Bots, and go on from step 3.

### With the ZIP attached

A Bot copies files from your home folder only, links followed. When your Open Artifacts home is elsewhere, or the copy does
not work, give it the ZIP yourself:

1. Get `open-artifacts-grok-bot.zip`: from the **Assets** of a
   [GitHub Release](https://github.com/openartifactsai/open-artifacts/releases), with `open-artifacts agents prepare
   grok-bot`, or in Desktop with **Steps** in the row's ⋯ menu, then **Download the ZIP**.
2. In Grok Bot, open a chat with one of your Bots and attach the ZIP to a message, without extracting it.
3. Send it with the message for an attached ZIP that `open-artifacts agents guide grok-bot` prints (Desktop: **Copy the
   Prompt**), and go on from step 4 above.

### After installing

If a Bot does not know the skill, turn it on for that Bot: **Connect apps**, the connected count next to the title,
**Private skills**.

`open-artifacts agents list` shows whether Grok Bot is on this computer. Private skills are kept with your account, not
in a file here, so it cannot show whether a Bot has the skill or at which version. `agents install` and
`agents update --all` do nothing for Grok Bot.

## Use it

Ask any of your Bots: "Make a 6-slide pitch deck with Open Artifacts." The Bot writes the files on its own computer,
copies them to yours, checks the artifact and gives you the link. The link (`http://127.0.0.1:…`) opens on your computer
only, not on your phone.

If the Bot says a command was interrupted or not approved and you saw no question, answer "continue": Grok Bot does not ask
about the same command twice in one turn.

After you comment on a page and press Send, go back to the chat and say "check the comments". Nothing on the page can
start a Bot's turn, so what you sent waits until then, or until the Bot's next Open Artifacts command in that chat.

## Upgrade

After you update Open Artifacts, do the same again: **Install or Update** in Desktop, or `agents prepare grok-bot` and the
message. The Bot replaces the skill it has. The skill names one exact version of the
command line, so a skill you have not replaced keeps running the version it was made for.

## Uninstall

In Grok Bot, open **Connect apps**, the connected count next to the title, then `open-artifacts` under **Private skills**,
and choose **Delete skill**. That removes it for all your Bots. (In Desktop, **How to Uninstall** in the row's ⋯ menu shows
these steps: Desktop cannot delete the skill for you.) Your artifacts and Open Artifacts itself stay on your
computer.

## What it adds

| Part | File | Does |
|---|---|---|
| Manifest | `plugin.json` | the name `open-artifacts` and the version |
| Skill `open-artifacts` | `skills/open-artifacts/SKILL.md` | how to pick the type, create, fill, check and show an artifact, rendered for Grok Bot (the command line only), with where to run it and what to do when a command does not run |
| | `skills/open-artifacts/reference/new-template.md` | the guide to making a template from a sentence |
| | `skills/open-artifacts/reference/new-type.md` | the guide to making an artifact type of your own |

Plus `LICENSE` and `NOTICE`: six files. There is no launcher, hook, MCP server or runtime in it.

## How it runs

The Bot runs one command line in the shell of your computer:

```bash
npx -y @openartifactsai/cli@<version> --harness grok-bot --session-env CURSOR_CONVERSATION_ID artifact '{"action":"list","scope":"types"}'
```

- `<version>` is the version the skill was made by. npx downloads it once into npm's cache and runs it from there.
- `--harness grok-bot` says which app the command comes from. `--session-env` names the variable that holds the chat's
  id, so an artifact belongs to the chat that made it. Without that variable the artifact is still made, with no owner.
- Because the command line names an app, it counts as an agent's: what only you may do (linking a site, installing
  plugins, trusting a project) is refused unless you allow it in
  [Agent permissions](../../docs/settings.md#agent-permissions).
- Long JSON goes in a file (`--file <path>`), since Grok Bot does not run a command too long to show you for approval.

## Where artifacts go

Grok Bot starts commands on your computer in your home folder, so new artifacts go to a folder with that one's name in
your Open Artifacts folder: `~/OpenArtifacts/<your home folder's name>/<slug>`. Ask the Bot to work in a project folder,
and they go to `~/OpenArtifacts/<project>/<slug>`. See [Settings](../../docs/settings.md).

## With no computer of your own

A Bot can reach a site you host instead of your computer: add `https://<your site>/mcp` as a custom connector of the kind
**Remote HTTPS**. The artifacts are then on the site, and its links open on any device. See
[Remote MCP](../../docs/connecting-agents.md#remote-mcp). This was not tried with Grok Bot.

## The profile

`packages/daemon/harnesses/grok-bot.json`: level L1, `entry: "cli"`, `cli` (the command line above, which the skill and
`quickstart` give), `markers: ["SAND_LOCAL_EXEC_GENERATION"]`, `wake: ["inbox"]` with `wakesIdle: false`,
`open: "browser"` and `caps.tools: "cli"`. It has no `sessionEnv`: Cursor sets `CURSOR_CONVERSATION_ID` too, so the
variable cannot say which app a command comes from, and it is named on the command line instead. It has no
`policy.artifacts` either. Its `rules` tell the Bot to run every command on your computer, to keep the commands few, to
copy files across, and to ask you to come back and say "check the comments".

## What was checked

In Grok Bot 1.10.0 on macOS, with a Bot of its own and commands set to be asked each time. The command line ran this
repository's build from a local npm registry, since no release had its options yet:

- **Saving the skill.** From an attached ZIP, and from a ZIP the Bot copied from this computer by its path. Grok Bot's own
  save changes the front matter; the Bot saw that when it read the skill back, wrote the original files over it, and found
  them the same as the ZIP's.
- **The link.** `grokbot://app/v1/prompt?text=…`, with the message Desktop makes in Chinese, opened a question, "Add message
  for Grok Bot?", with **Cancel** and **Confirm**. **Confirm** put the whole message in the primary Bot's message box, and
  nothing was sent until **Send**. The link was opened from the command line, not with Desktop's button.
- **Replacing the skill from that message.** The Bot asked once, naming only the ZIP, which was in a hidden folder of the
  home folder (`~/.agents/open-artifacts/`), then replaced the `open-artifacts` skill there was and answered with its
  version, in about two minutes. It said that the three files it read back were the ZIP's, byte for byte. Another task of
  the same Bot was waiting for an approval all the while. Just after, Grok Bot's own page of the skill still showed the old text.
- **Making a deck.** Commands start in the home folder with `node` on the `PATH`, `CURSOR_CONVERSATION_ID` and
  `SAND_LOCAL_EXEC_GENERATION` reach them, the chat keeps one id from one message to the next, the daemon goes on after
  the command that started it, and the page opens in the browser.
- **A request from the page.** Sent with **Ask Grok Bot** and read after "check the comments"; the open page showed the
  change without a reload.
- **Copying files.** The Bot's copy tools reached the home folder, and not a folder under `/private/tmp`.
- **Approvals.** Twice, the second command of a task came back as not approved with no question seen. After "continue" the
  Bot was asked again and went on. The cause is not known.

Tested without Grok Bot: the ZIP and its checks, the skill's text and the profile
(`packages/daemon/test/grok-bot-package.test.ts`), the options before the command
(`packages/daemon/test/leading-harness.test.ts`), and, in the `grok-bot` end-to-end suite, the skill's own command line
run by a shell in a home folder, through the real npx with a fake npm registry: the download, the daemon that stays
after the command, the artifact's folder and owner, and the refusals.

Read in the app's code, not tried: a Bot cannot copy a file a link leads out of the home folder to; with no primary Bot, or with a
draft in the message box, the link shows no message; a link of more than 2,048 characters, or a message of more than 1,000
or with a line break, is dropped, so Desktop makes none.

Not checked: Desktop's **Install or Update** button with the real app, the skill with a published release, a site as a connector, and Windows, whose shells drop the quotes in the
skill's JSON.
