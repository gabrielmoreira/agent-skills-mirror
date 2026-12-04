---
name: kortix-teams
description: "Load to connect Microsoft Teams, handle Teams-triggered turns, or read, post, ask questions, and share files in Teams."
---

<skill name="teams">

<connecting>
**Everything below assumes Teams is already connected.** If the user is ASKING to
connect it — or a `teams` command fails with no installation — that is one
command, not a workspace:

```sh
kortix channels status --platform teams     # is this project connected?
kortix channels connect --platform teams    # prints the Microsoft admin-consent URL
```

`connect` prints an **admin-consent URL**. The user opens it and grants
tenant-wide consent; the app is then published to their Teams catalog
automatically. There is no app to create by hand and no token to paste — a
Microsoft **tenant admin** has to be the one who approves it, so if the user
isn't an admin, they need to forward that link to someone who is.

`kortix channels disconnect --platform teams` removes an installation;
`kortix channels manifest --platform teams` prints the app manifest and is
**only** for manual/self-host setup (the consent flow never needs it).

**Channels vs personal chats.** In a personal chat every message reaches you.
In a team channel or group chat, Teams only delivers a message when the bot is
`@`-mentioned — UNLESS the tenant admin has consented to the "receive all
channel messages" permission, after which a reply in a thread the bot already
owns continues the session without a mention. Either way, a new channel post
needs the mention.
</connecting>

<overview>
Mentions or replies in owned conversations open Teams turns here. `teams` is on `$PATH`; Kortix renders replies and resolves Microsoft Graph credentials server-side through the connector gateway. No sandbox token, app password, MCP or HTTP workaround.

- `teams step "..."`: live Adaptive Card checkpoints.
- `teams send "..."`: final answer; Markdown headings, code fences, tables and lists become card elements.
- `teams send --card-file <path>`: full JSON reply, top-level `type: "AdaptiveCard"`.

Other commands below are task-driven.

Every message the bot admits is also a workspace event, `teams.message.received` (subject: the conversation). Any trigger can react to it beside the conversation's own session: `kortix-events`.
</overview>

<live-stream>
Before major/slow work, post ~3–6 short, present-tense checkpoints per turn, not one per shell command:

```sh
teams step "Reading logs" --detail "Last 24h, severity >= warn"
teams step "Checking deploys" --output "47 errors at 14:32 UTC" \
  --source $'https://git.example.com/api/commit/a3f1|api@a3f1
https://metrics.example.com/errors|Errors'
```

`--detail` describes the NEW step; `--output` and `--source` attach to the PREVIOUS, closing step. Detail/output truncate at 500 characters; set once per step. Sources: up to 8 `URL|TITLE` lines in ONE flag; repeated flags retain only the last. Titles trim at 80 characters.

The server edits the live card in place while the run lives. Silent slow work has no timeout/error, but post before clones, installs, tests, builds or research. Teams throttles edits: rapid checkpoints coalesce and intermediate updates disappear. Use real phase boundaries.

After `teams send` the card is closed; `teams step` fails exit 1, `STEP_NOT_RELAYED`.
</live-stream>

<final-answer>
`teams send "<text>"` finalizes the live card, removes "Working on it…", renders the answer and appends the session link. Send LAST, once per turn; a second send fails exit 1, `SEND_NOT_RELAYED`.

Standalone Markdown links render as buttons:

```sh
teams send "Gmail needs connecting.

[Connect Gmail](https://…)

This link expires in 30 minutes."
```

Use short action labels, max 40 characters. Up to three link lines in one paragraph form a button row; extras stay a list. `kortix connectors connect` links always become buttons, even within sentences. Other inline links stay ordinary links.
</final-answer>

<asking-the-user>
For choices call `question`, then END. It returns immediately, not the answer; answers arrive NEXT turn, labeled by question (one line each). Users can always type a chat reply.

- One question, ≤6 options, single answer: option buttons.
- Multiple questions, multi-select or >6 options: a form with options, custom-answer boxes and Submit.
- No options: a text box.

```jsonc
{"questions":[{"question":"Which environment?","header":"Environment","options":[
 {"label":"Production","description":"Live traffic; needs rollback"},
 {"label":"Dev","description":"Sandbox; no real users"}
],"multiple":true}]}
```

Header max 30 characters; descriptions carry visible tradeoffs. Never write choices in `teams send`; reserve it for genuinely open-ended prose questions.

For inputs `question` cannot express (date/time/number/toggle), write a JSON spec:

```sh
cat > /tmp/form.json <<'JSON'
{"title":"Deploy details","subtitle":"Before I start","submitLabel":"Deploy","fields":[
 {"id":"env","label":"Environment","type":"choice","choices":["prod","staging"],"required":true},
 {"id":"notes","label":"Notes","type":"textarea"},
 {"id":"dry","label":"Dry run first","type":"toggle"}
]}
JSON
teams ask --form-file /tmp/form.json --text "Before I deploy:"
```

Types: `text`, `textarea`, `number`, `date`, `time`, `choice`, `multichoice`, `toggle`. Optional `placeholder`, prefilled `value`, `required`. Maximum 12 fields, 24 choices each. `ask` finalizes like `send`; Submit arrives NEXT turn. End after posting; do not also send an answer.
</asking-the-user>

<files-and-artifacts>
Load `kortix-artifacts` for creation/durable delivery/sharing and `kortix-drives` for placement/privacy. Default readable deliverables get artifact links. Requested downloads use `teams send --file`; scope comes from env, no IDs:

```sh
teams send --file /workspace/output/chart.png --text "Sign-ups by source"
teams send --file /workspace/output/report.pdf --text "Accept to download."
teams send "Report offered above."
```

`--text` is an optional caption/consent description. Files post separately and DO NOT finalize; follow with regular `teams send`.

| File/scope | Delivery |
|---|---|
| PNG/JPEG/GIF/WebP, any scope | Inline image |
| Other file, personal chat | Asynchronous consent card; upload only after Accept |
| Other file, channel | Team SharePoint upload + link card; requires `Files.ReadWrite.All`, otherwise relay the error |
| Other file, group chat | Unsupported by Teams bots; send a link instead |

Oversized inline images fall back to non-image delivery; group chats error and request a smaller image. Upload limit ~4 MB; larger files need links.

Attachments appear in the prompt with name/download URL:

```sh
teams download --url "<downloadUrl from the prompt>" --out /workspace/incoming/data.csv
teams download --url "<downloadUrl from the prompt>" --out /workspace/attachment.png
```

Downloads proxy through Kortix with server-side credentials. For `(image)` attachments in any scope, download then use `read`. Kortix routes image turns to a vision-capable model even when the usual model is text-only. Do not use OCR, ImageMagick, tesseract, PIL or captioning APIs. If `read` genuinely cannot show it, say so with `teams send`; never end silently.
</files-and-artifacts>

<reading-the-conversation>
### `teams history` / `teams thread` — what was said before you were mentioned

In a **channel** the bot acts only on messages that @mention it. The
discussion you were asked about is NOT in your session. Read it:

```sh
teams thread              # the thread you were mentioned in: the root post + every reply
teams history --limit 20  # recent posts in this channel
```

Both print JSON: `messages[]` with `from`, `text` (HTML stripped), `at`, and
`id`, oldest first. Deleted and system messages are dropped. The channel,
thread, and team come from the env — pass `--team`, `--channel`, or
`--message` only to read somewhere else.

- **In a personal chat you need neither.** Every message there already
  reaches this session. Both commands return `NOT_A_CHANNEL`.
- **`NO_TEAM`**: Teams did not send the team id with this message. Pass
  `--team <team-id>` if the user gave you one; otherwise say in `teams send`
  that you cannot read the channel. Do not guess an id.
- **A `403` from Microsoft Graph** means the Kortix app is not installed in
  that team, or the tenant has not granted it permission to read messages.
  Say so in `teams send`; do not retry.
- **`conversation_not_in_project`**: every Kortix workspace in a tenant shares
  one app, so reads reach only this workspace's conversations. The channel or
  thread belongs to another workspace, or this workspace has no conversation in
  that channel while the tenant has several workspaces. Do not retry with
  another id. Say so in `teams send`, using the error's message.
- **`teams history` prints the help instead of JSON**: this sandbox was built
  before the command existed. Say you cannot read the channel from here.
</reading-the-conversation>

<posting-somewhere-else>
### Proactive posting — `teams post`

`teams send` answers the message you are handling. To post somewhere **else**
— a nightly summary into a team channel, an alert, a hand-off note — use
`teams post`. It does not touch the current turn.

```sh
teams conversations                                    # what you may post into
teams post --conversation "19:...@thread.tacv2" "Nightly build is green."
teams post --conversation "19:..." --card-file /tmp/report.json
```

`teams post` prints the posted message's `messageId`. Keep it to change the
message later instead of posting a correction under it:

```sh
teams edit   --conversation "19:..." --message "<messageId>" "Nightly build is green (re-run)."
teams edit   --conversation "19:..." --message "<messageId>" --card-file /tmp/report.json
teams delete --conversation "19:..." --message "<messageId>"
```

Only a message the bot posted can be edited or deleted. Teams gives a bot no
way to add a reaction.

You can only post into a chat or channel the bot is **already in for this
workspace**. Anything else returns 404 — list the targets first rather than
guessing an id.
</posting-somewhere-else>

<other-surfaces>
Reach for these only when the task explicitly asks. They run through the connector gateway against Microsoft Graph (read-only).

### Look up teams, channels, members, users

```sh
teams team     --team "<team-id>"
teams channels --team "<team-id>"
teams channel  --team "<team-id>" --channel "<channel-id>"
teams members  --team "<team-id>"
teams user     --id "<user-id-or-upn>"
```

`$MS_TEAMS_TENANT_ID`, `$MS_TEAMS_CONVERSATION_ID`, `$MS_TEAMS_SERVICE_URL`, and `$MS_TEAMS_USER_ID` are pre-injected on Teams-triggered turns. Use them — don't hard-code IDs. Full help: `teams help`.
</other-surfaces>

<tone>
Reply like a colleague messaging on Teams:

- **No preamble.** Don't open with "Sure!" / "I've taken a look and…". Get to the answer.
- **Standard Markdown.** Teams Adaptive Cards render normal Markdown — `**bold**`, `_italic_`, `` `code` ``, `[label](url)` links, `- ` bullet lists. This is the **opposite of Slack** — do NOT use Slack's `*single-asterisk*` bold or `<url|label>` links here; they render as literal text.
- **Short.** A few sentences beat a wall of text. Use bullet lists for ≥3 items.
- **No XML, no "Here's a summary:" headers.** This is a chat message, not a report.
</tone>

<gotchas>
- After a `question` card, end the turn without `teams send`: the card is the reply.
- Use injected `$MS_TEAMS_*` identifiers, never guessed conversation or tenant IDs.

The sections above own finalization, question/form turns, Markdown, throttling,
file consent and scope limits. Follow them rather than inventing a transport.
</gotchas>

</skill>
