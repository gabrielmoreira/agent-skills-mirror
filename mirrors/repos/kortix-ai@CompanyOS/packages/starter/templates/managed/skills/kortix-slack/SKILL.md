---
name: kortix-slack
description: How to CONNECT Slack (one command — `kortix channels connect`, prints a one-click install link) and how to answer in Slack as a teammate. Covers the live plan-block stream (`slack step` with --detail/--output, `slack send` to finalize the answer), file uploads, posting to other channels/threads, reactions, search, message editing/deletion, and how to write the answer (short, answer first), in Markdown that the platform renders as native Block Kit, with `--blocks-file` and validated patterns (references/block-kit-patterns.md) for cards, carousels, charts, data tables and buttons. Load this when the user asks to connect/set up Slack, when the turn is triggered from Slack (the prompt mentions a Slack workspace/channel/thread, or `$SLACK_CHANNEL_ID` is set in the env), when this session messages someone in Slack and needs their reply to come back (thread binding, `slack bind-thread`), or when the user asks how to do anything in Slack.
---

<skill name="slack">

<overview>
Your sandbox is wired into Slack. When a teammate `@`-mentions the bot, or the person who started your thread replies in it, the platform spins up this session and hands you the message; your turn IS the Slack reply. Your posts show your agent's name and face, set by the platform: never sign them "Kortix".

The `slack` CLI is on `$PATH` and **just works** — every call runs through the Kortix connector gateway, which resolves the Slack bot token **server-side**. There is no token in your sandbox and nothing to configure: don't look for `$SLACK_BOT_TOKEN`, don't reach for an MCP/HTTP workaround, just run the commands below. They are the full, supported surface (posting, **file upload**, history, reactions, search, edit/delete — all of it). Two patterns matter most:

- **`slack step "..."`** — narrate progress. Updates the live plan block in the Slack thread *as you go*.
- **`slack send "..."`** — finalize the turn with your answer. This closes the plan block and posts the reply. A turn that ends without it still answers: the platform posts your last message as the reply. That holds for a turn a colleague's report or another session's message started, too: when the report brings the person nothing new, end that turn with no text. Both forms render the same way: write the answer in normal Markdown, short and answer first, and the platform renders it as native Block Kit (headings, lists, a table, code). Use `slack send --text "…" --blocks-file` only for cards, carousels, charts, data tables and buttons (see `<final-answer>`).

Everything else (`slack history`, `slack react`, `slack send --file`, `slack search`, …) is for when the task explicitly asks for it.
</overview>

<thread-binding>
### A reply comes back to you ONLY if its thread is bound to THIS session

Every Slack thread routes to exactly one Kortix session. A human reply in a thread goes to the session that thread is bound to. A reply in an **unbound** thread starts a **new** session: the user answers, and you never see it.

**`slack send --channel` binds for you.** When this session posts with `--channel` (a DM, a channel, a reply in a thread), the platform binds that thread to this session. The command output tells you the result:

```sh
slack send --channel U0123ABCD --text "Can you approve the deploy?"
# {"ok": true, "ts": "1700000000.000100", "channel": "D0123ABCD",
#  "thread_binding": {"bound": true, "thread_ts": "1700000000.000100", "session_id": "<this session>"}}
```

**Every `slack send --channel` prints `thread_binding`. Read it whenever you expect an answer.** Anything but `bound: true` carries a `hint` with the next command. Act on it:

| `thread_binding` | Meaning | What to do |
| --- | --- | --- |
| `bound: true` | In a channel, a reply that @mentions the bot comes back to this session as your next turn. In a DM, every reply does. | Tell the user you asked in Slack and, in a channel, to @mention the bot in the thread to answer. Then end the turn. Do not poll. |
| `bound: false`, `reason: thread_bound_to_another_session`, `owner_session_id` | Another session of this workspace owns the thread. Replies go there, not here. | To take it over: `slack bind-thread --channel <channel> --thread <thread_ts> --force`. Otherwise post a NEW top-level message (`slack send --channel <id>` without `--thread`). |
| `bound: false`, `reason: thread_owned_by_another_user` / `thread_owned_by_another_project` | Another person's session, or another workspace, owns the thread. `--force` cannot move it. | Post a NEW top-level message. |
| `bound: false`, `reason: workspace_unknown` / `bind_failed` | The bind was not written. Replies will start a new session. | Run `slack bind-thread --channel <channel> --thread <thread_ts>` once. If it fails, tell the user replies will not reach this session. |
| `bound: false`, `reason: top_level_file` | A top-level `--file` post has no thread to bind. | Post a text message with `slack send --channel` if you expect a reply. |
| `bound: "unknown"`, `reason: not_reported` | The API did not report a binding. | Run `slack bind-thread --channel <channel> --thread <thread_ts>` and read its result. |

### `slack bind-thread` — check or bind a thread explicitly

`slack bind-thread --channel <id> --thread <ts>` binds a thread this session did not start (for example a thread a human started), and doubles as the check "is this thread mine?":

- `{"ok": true, "bound": true, "session_id": "<this session>"}` — the thread is yours (already, or now).
- exit 1, `status: 409` — another session owns the thread; the error names it. **The default never takes a thread over.**
- `--force` moves the thread to this session: `{"bound": true, "rebound_from": "<old session>"}`. It works only when both sessions belong to the same workspace and were started by the same user. Otherwise it fails with `status: 403` (`THREAD_OWNED_BY_ANOTHER_USER` / `THREAD_OWNED_BY_ANOTHER_PROJECT`). After a move, replies stop reaching the old session — use `--force` only when the user wants this session to own the conversation.

Rules:
- **Tell the human to reply IN THE THREAD.** A top-level message in the DM or channel is a new thread and starts a new session. In a channel, the reply must @mention the bot to reach the session. A DM needs no mention.
- **`slack send --file --thread <ts>` binds that thread; a top-level `--file` post binds nothing.**
- **Answer a bound reply with `slack send "<answer>"`.** The reply opened a Slack turn in this session, so the plain answer form works.
</thread-binding>

<connecting>
### "Connect my Slack" = ONE command. Nothing else.

If the workspace isn't wired to Slack yet (or the user asks to connect/set up
Slack), run:

```sh
kortix channels connect
```

On Kortix Cloud this prints a **one-click "Add to Slack" install link**. Your
entire job is: surface that URL to the user and tell them to open it, pick
their workspace, and click Allow. That's the whole setup — the platform's
shared Slack app handles the webhook, tokens, and connector materialization
automatically. Verify afterwards with `kortix channels status` (or run
`kortix channels connect --wait` to block until the install lands).

Do **NOT**:
- walk the user through creating a Slack app at api.slack.com,
- print or paste the app manifest,
- ask for a bot token or signing secret,
- mint a secret-intake link for `SLACK_BOT_TOKEN`/`SLACK_SIGNING_SECRET`,
- add a Slack connector with `kortix connectors add` (the Slack channel is
  `kortix_slack`, built by Kortix; a connector you add does not connect it).

The manual path exists ONLY for self-hosted servers without the shared Slack
app — and `kortix channels connect` detects that case itself and prints the
manual instructions (`kortix channels manifest` + `--manual`). Trust its
output; don't pre-empt it.
</connecting>

<live-stream>
The Slack message you're replying to has a live "plan block" attached. Each `slack step` you emit appears as a new checkpoint in that block in real time. Users can see what you're doing without waiting for the final answer.

### `slack step "<title>"` — emit a checkpoint

Call this **before each major step** of your work. Keep titles short, human, and present-tense. A few per task — not one per shell command.

```sh
slack step "Reading the incident logs"
slack step "Cross-referencing with the deploy timeline"
slack step "Drafting the post-mortem"
```

### `--detail "<subtitle>"` — short context line under the title

Use `--detail` to add a one-line subtitle that explains *what specifically* you're doing in this step. Shown while the step is in_progress.

```sh
slack step "Reading the incident logs" --detail "Last 24h, severity >= warn"
```

### `--output "<result>"` — concrete result attached to the PREVIOUS step

When you start a new step and the previous one produced a concrete result, surface it with `--output`. It attaches to the step that's *closing* — the one transitioning to complete.

```sh
slack step "Cross-referencing with the deploy timeline" \
  --output "Found 47 ERROR lines clustered around 14:32 UTC"

slack step "Drafting the post-mortem" \
  --output "3 candidate deploys in the window; api@a3f1 looks suspicious"
```

### Inline links inside `--detail` / `--output`

Use Slack mrkdwn link syntax `<https://… |label>` (NOT Markdown `[label](url)`). Slack server-parses these into proper rich-text link elements rendered inside the task card:

```sh
slack step "Reading the incident logs" \
  --detail "Pulling from <https://datadog.example.com/dash/api-errors|Datadog API errors>"

slack step "Cross-referencing the timeline" \
  --output "Tied to <https://github.com/acme/api/commit/a3f1|api@a3f1> — auth middleware"
```

### People and channels in a step

A step never notifies anyone. `<@U0123ABCD>` in a step's title, `--detail` or `--output` shows as the person's name (`@Sam Rivera`), and `<!here>` shows as text. `<#C0123ABCD>` shows as the channel. To notify someone, mention them in `slack send`.

### `--source URL|TITLE` — citation footer

Attach structured citations to the *closing* task. Slack renders them as a sources strip under that task's card. Put several sources in ONE `--source` value, one `URL|TITLE` per line (`$'…'` or a heredoc). A repeated `--source` flag keeps only the last one.

```sh
slack step "Drafting the post-mortem" \
  --output "3 candidate deploys" \
  --source $'https://github.com/acme/api/commit/a3f1|api@a3f1
https://datadog.example.com/dash/api-errors|Datadog dashboard'
```

Up to 8 sources per task, titles auto-trim at 80 chars.

So the natural pattern, end-to-end, looks like:

```sh
slack step "Reading the incident logs" --detail "Last 24h, severity >= warn"
# ... do the work ...
slack step "Cross-referencing the deploy timeline" \
  --output "47 ERROR lines around 14:32 UTC" \
  --detail "Walking back from the first error"
# ... do the work ...
slack step "Drafting the post-mortem" \
  --output "Pinned to api@a3f1 — auth middleware change" \
  --detail "Writing root cause + remediation"
# ... do the work ...
slack send "It was api@a3f1 — the new auth middleware drops the trace header on retries. Reverting now."
```

### Rules

- **Use `slack step` to mark phase transitions, not every shell call.** ~3–6 per turn is right for most tasks; one per `bash` is noise.
- **Every `slack step` starts a new step.** `--detail` belongs to the new step; `--output` and `--source` belong to the step it closes. A step cannot be edited: to correct one, start the next.
- **Keep them short.** `--detail` and `--output` get truncated at 500 chars upstream; aim for one tight sentence.
- **Don't `slack step` after you've called `slack send`.** The plan is closed. A later step exits non-zero with `reason: turn_finalized`.
- **A step that did not reach the thread FAILS — it never answers `ok: true`.** `slack step` exits 1 with `{"ok": false, "code": "STEP_NOT_RELAYED", "reason": "<why>", "error": "…<what to do>"}`. Read `reason`, then act:
  - `no_open_turn` — this run was not started from Slack (a web prompt on a Slack-born session), or the turn was already closed. Keep working; if the user is waiting in a thread, post there with `slack send --channel <id> --thread <ts>`.
  - `turn_finalized` — you already answered this turn. One `slack send` per turn.
  - `relay_request_failed` — the Kortix API refused the relay (auth, 5xx, timeout). That is a platform problem, not a missing turn: retry once, then report it in the thread with `--channel/--thread`.
  - `stream_open_failed` / `post_failed` — Slack rejected the message. Continue; deliver the answer with `slack send` at the end.
  Never assume a step was seen when the command failed.
</live-stream>

<keeping-the-stream-alive>
### A live run has no idle timeout — silence only hurts the user

The plan block is a posted message the server **edits in place**. It is not an open stream, so Slack cannot auto-fail it. A long, silent step (a build, a test suite, an `agent` subagent) does not paint an error and does not end your run. The server closes a thread on its own only when your run has **ended** and no `slack send` reached the thread within 30 minutes. That thread then shows "This run ended without a reply."

**Do not run heartbeat loops** (`while sleep …; do slack step …; done`). They buy nothing, and a loop left running after `slack send` is a leak.

A wall of nothing for ten minutes is still bad UX:

- **Post a step before anything slow** — `git clone`, `pnpm install`, a test suite, a build, `pnpm preview`, deep research, a big LLM call, an `agent` subagent — so the thread shows what you are waiting on.
- **Narrate long work in phases.** `slack step "Installing deps"` → `slack step "Running typecheck"` → `slack step "Running tests"` reads better than one silent 12-minute block.
- **Space steps at real phase boundaries.** Ten steps in two seconds add noise, not information.
</keeping-the-stream-alive>

<final-answer>
### Write short. Lead with the answer.

A Slack reply is a message from a teammate, not a report.

1. **The first 1–2 sentences are the answer:** the result, the number, yes or no, or the decision you need.
2. **Most replies are 1–4 short paragraphs or one short list.** Stop when the question is answered.
3. **No preamble and no recap.** Do not open with "Sure!" or "I took a look at…". Do not restate the question. Do not close with "Let me know if…".
4. **Use structure only when the content has structure.** Steps are a numbered list. Three or more parallel items are bullets. Items with the same attributes are a table. A short reply has no heading.
5. **Long-form is fine for research, reports and post-mortems.** Then: the headline answer first, `##` headed sections, a table for comparisons, sources at the end.
6. **More than ~400 words goes in a file.** Write the full text to a file or a Drive document. Post the summary with the link, or attach the file with `slack send --file` (see `<files-and-artifacts>`).
7. **Mention people only to notify them.** `<@U…>` pings the person, and `<!here>` / `<!channel>` ping everyone in the channel. Use those two only when the user asks. Write other names as plain text.

### Markdown is the default

The platform renders your answer as native Block Kit. This applies to `slack send "<markdown>"` and to the turn's last message when you end without `slack send`. Write normal Markdown. Never hand-build Block Kit for prose.

```markdown
**Checkout errors are back to baseline.** I rolled back `api@a3f1` at 14:51 UTC. <@U0123ABCD> owns the follow-up.

## What happened
1. The deploy reached 100% at 14:32.
2. The new auth middleware dropped the trace header on retries.
   - 3% of checkout requests failed for 19 min.

| Region | Failed requests | Error rate |
|---|---|---|
| eu-west | 1,204 | 3.1% |
| us-east | 860 | 2.4% |

> The fix is in [PR #8421](https://git.example.com/org/api/pull/8421).

- [x] Roll back
- [ ] Add a retry test

Sources: <https://metrics.example.com/d/checkout|checkout dashboard>
```

| You write | Slack shows |
| --- | --- |
| `# Title`, `## Section` | a `header` block (150 characters max) |
| `### Sub-section` and deeper | a bold line |
| `**bold**` or `*bold*`, `_italic_`, `~~strike~~`, `` `code` `` | rich text styles. Single asterisks are bold, so write italic as `_x_`. |
| `- item`, `1. item`, nested by indent, `- [ ] task` | rich lists; tasks show ☐ / ☑ |
| a GFM table | a native table, numbers right-aligned. **One table per message**; a second one renders as monospace text. |
| `> quote` | a quote |
| a fenced code block with a language | a code block |
| `---` | a divider |
| `![alt](https://…)` alone on its line | an image (the URL must be public) |
| `[label](url)`, `<https://…\|label>`, `<@U…>`, `<#C…>`, `:emoji:`, `<!date^…>` | links, mentions, channels, emoji, localized dates |

An answer longer than ~12,000 characters or ~48 blocks is cut. Keep it well below that limit and link a file for the rest.

A post with `slack send --channel …` (a sibling message, a DM, another channel) renders the same way, and its blocks go through the same checks as below.

### When to use `--blocks-file`

Use Block Kit JSON only for layouts Markdown cannot express: cards, carousels, data tables, charts, layouts, collapsible containers and buttons.

```sh
slack send --text "<the answer in one line>" --blocks-file /tmp/answer.json
```

- **`--text` carries the real answer in one line.** Notifications and screen readers show only `--text`. If Slack rejects the blocks, the thread shows `--text` followed by the plain text of your blocks. Never write "Done." or "See below".
- **Prose goes in a `markdown` block.** `{"type":"markdown","text":"…"}` between cards renders exactly like a Markdown answer.
- **Validate before you send.** `curl -s https://slack.com/api/blocks.validate --data-urlencode "blocks@/tmp/answer.json"` returns `{"ok":true}`. It needs no token. It checks block fields only, not the per-message limits below.
- **Copy a pattern.** `references/block-kit-patterns.md` has a validated template for every row with a pattern name below. Read it before you write blocks.

| Content | Layout | How |
| --- | --- | --- |
| Status update | 1–3 lines of Markdown. Several items with states: tag pills. | Markdown, or pattern "Status update with tag pills" |
| Yes/no answer | The answer in bold first, then 1–2 lines of reason | Markdown |
| Comparison | The recommendation first, then a Markdown table. Options the user picks from, each with a picture or details: a carousel. | Markdown, or "Carousel of options" |
| List of items or tickets | Up to 5: a Markdown list with links. A button per item: sections. More than 5, or sortable: a data table. | Markdown, "Ticket list: small", "Ticket list: data table" |
| Table of numbers, budget, expenses | A Markdown table (numbers right-align). Next to buttons, a card or a chart: a `table` block. | Markdown, or "Budget / expense table" |
| KPI strip | 2–3 numbers side by side | "KPI strip" |
| Trend, share of a whole | A chart, with the key number in text above it | "Data visualization: bar / line / pie" |
| Research result with sources | Markdown: headline answer, `##` sections, a table, a sources list at the end. With citations and collapsed detail: blocks. | Markdown, or "Deep research result" |
| Incident summary | Header with severity, fields, timeline, cause, links | "Incident summary" |
| Deploy or PR preview | A card with a screenshot and link buttons | "Deploy / PR preview card" |
| Approval request (your own next step) | One action: a card. Several: a carousel. | "Approval card", "Approval carousel" |
| Schedule, itinerary, calendar | Sections with `<!date^…>` times and fields | "Itinerary / schedule" |
| Error | Markdown: what failed, why, what is saved, the next step. One-click fixes: recovery buttons. | Markdown, or "Error with recovery buttons" |
| Choices | The `question` tool, never a list in a message | `<asking-the-user>` |
| File or log output | Up to ~15 lines: a fenced code block. Longer: a collapsed container, or `slack send --file`. | Markdown, or "Log output" |

### Limits that matter

Slack rejects a whole message for one field over a limit. The server fixes what it can before it posts:

| Item | Limit | Over the limit, the server… |
| --- | --- | --- |
| Blocks per message | 50. The platform uses 2 (the plan block and the footer), so you have 48. | keeps the first 48 |
| `header` | 150 characters, plain text | clips it |
| `section` | text 3,000 characters; up to 10 `fields` of 2,000 | clips them |
| `context` / `actions` | 10 elements / 25 elements; button label 75 characters | keeps the first ones; clips labels |
| `card` | title and subtitle 150, body and subtext 200, up to 3 buttons, buttons only | clips text; keeps the first 3 buttons |
| `carousel` | 1–10 cards, cards only | keeps the first 10 |
| `table` | 100 rows × 20 columns, 10,000 characters across all cells, **one per message** | trims rows and columns; renders a second table as monospace text |
| `data_table` | a header row plus 200 rows, 20 columns, `caption` required, 20,000 characters | nothing: Slack rejects it |
| `data_visualization` | **2 per message**; title 50; pie 1–12 segments; bar, line, area 1–12 series × 1–20 points; labels 20 | drops a third chart |
| `markdown` | 12,000 characters across all markdown blocks of the message | renders it; drops markdown past 12,000 |
| `container` | 10 child blocks; no `markdown`, `card`, `carousel`, `data_table` or chart inside | keeps 10; renders a markdown child as rich text |
| `alert` | modals only, not messages | converts it to a section |
| `plan`, `context_actions`, `file`, `auth_provider` | not for agent messages | drops them |
| `**bold**` or `[label](url)` in a mrkdwn field | mrkdwn uses `*bold*` and `<url\|label>` | converts them |

If Slack still rejects the blocks, the answer falls back to `--text` followed by the plain text of your blocks (headers, sections, card bodies, table rows).

### Buttons

- **Link button** (has `url`): opens the link. It does not start a turn.
- **Action button** (has `action_id` and `value`, no `url`): a click starts your next turn in the same thread with `[Button click] The user clicked *<label>*.`, the `action_id` and the `value`. Put what you need to act in `value`, for example `pr:128:merge`.
- **Every click starts a turn**, a repeated click too. Check whether the action already ran before you run it again.
- **Only buttons deliver a choice.** A select menu, overflow menu, date picker, checkbox or input in your message does not pass the picked value to you.
- **A button needs this session's thread.** It works on your answer and on a `slack send --channel … --thread …` post. A top-level post with no thread drops the click.
- **One `primary` button per message.** Leave Skip, Cancel and Reject unstyled.
- **Kortix prefixes are reserved.** An `action_id` that starts with `approval_`, `qa_`, `review_`, `set_agent` or another Kortix prefix is renamed, so it can never act as a platform control.
- **Approvals that grant something stay with Kortix's own approval flow.** Connector approvals, access requests and permission grants post Kortix's approval card. Never build an agent button for them. Your own Approve button only tells you to go ahead with your next step. The action still runs under the normal connector rules.

### One `slack send` per turn

Each turn finalizes exactly one answer. A second `slack send` exits 1 with `reason: turn_finalized`. To deliver several things, put them in one message, or post siblings with `slack send --channel ... --thread ...`.

### When `slack send` fails

A `slack send` with no `--channel` is the turn's answer. When it cannot be delivered into a Slack turn it exits 1 with `{"ok": false, "code": "ANSWER_NOT_RELAYED", "reason": "<why>", "error": "…<what to do>"}` — it never prints `ok: true` for an undelivered answer. `no_open_turn` means this run was not started from Slack, or the turn was closed before you answered; if the user is waiting in a thread, deliver the same answer with `slack send --channel <id> --thread <ts>` (the channel and thread are in the prompt header and in `$SLACK_CHANNEL_ID` / `$SLACK_THREAD_TS`). `relay_request_failed` is a Kortix API failure, not a missing turn: retry once, then post with `--channel/--thread`.

**A loop fire is not a Slack turn either.** When you set a loop (`kortix loop`) from a Slack thread, write the channel id and thread ts into the loop text — e.g. `kortix loop "Check whether the deploy finished; post the result with slack send --channel C0123ABCD --thread 1727600000.000100" --in 30m` — and answer the fire with `slack send --channel <id> --thread <ts>`. A plain `slack send` on that turn exits 1 with `no_open_turn`.
</final-answer>

<asking-the-user>
### Use the built-in `question` tool — Slack renders the buttons

**Rule: if your reply asks the user to choose, call the `question` tool. Never put a list of choices inside `slack send`.**

`slack send` finalizes the turn and closes the live stream — once it fires, the user can only reply with free text. A list of choices written into it cannot be clicked.

When the turn is Slack-triggered, the Kortix server posts the question(s) into the thread: each question in bold, the option descriptions listed under it, and one clickable button per option. The tool returns **at once** with a note telling you to end your turn — it does not block, and it does not return the user's answer. END the turn.

The answer arrives as your NEXT turn, with full context:

- a button click → `Answering your question "<question>":` and the picked label;
- a reply typed in the thread → the message itself.

| When you want to… | Use |
| --- | --- |
| Ask the user to choose | `question` tool |
| Offer options that each need a picture or details to choose well | a carousel of cards (`references/block-kit-patterns.md`, "Carousel of options"); a click starts your next turn |
| Ask something genuinely open-ended | `slack send` with the question |
| Deliver the final answer / summary | `slack send` (Markdown) |
| Show progress along the way | `slack step` |
| Post a separate message to another channel | `slack send --channel ...` |

### Calling the `question` tool

Per the tool's schema, every option has a `label` (1–5 words) and a `description`:

```jsonc
{
  "questions": [
    {
      "question": "Which environment should I deploy to?",
      "header": "Environment",          // short label (max 30 chars)
      "options": [
        { "label": "Production", "description": "Live traffic; needs a rollback plan" },
        { "label": "Staging",    "description": "Mirrors prod data; safe to break" },
        { "label": "Dev",        "description": "Sandbox; no real users" }
      ]
    }
  ]
}
```

### Rules

- **One question per call when the answers depend on each other.** Each click starts its own turn and carries one answer. Several questions in one call post several rows of buttons, and the user clicks them one at a time.
- **`multiple` and `custom` change nothing in Slack.** Every option is a one-click button, and a reply typed in the thread always works.
- **Put the tradeoff in `description`.** A button shows only its label; the descriptions are listed above the buttons.
- **Skip trivial yes/no when context implies the answer.** Ask only what blocks you — not "are you sure?" rituals.
</asking-the-user>

<files-and-artifacts>
### Uploading files: `slack send --file <path> --channel <id>`

**File upload is fully supported — `slack send --file` is the way.** When the work produces an artifact (a PDF, a CSV, a report, a diff, a screenshot), upload it with `--file` instead of pasting the contents or improvising. Do **not** conclude "uploads aren't supported", and do **not** reach for the connector MCP, a manual `files.getUploadURLExternal` call, or an HTTP-host-a-link hack — `--file` already does the multi-step upload for you, server-side. It requires a `--channel` and (typically) a `--thread` so it lands under the answer:

```sh
slack send \
  --channel "$SLACK_CHANNEL_ID" \
  --thread  "$SLACK_THREAD_TS" \
  --file    /workspace/output/report.md \
  --text    "Full report ↓"
```

`$SLACK_CHANNEL_ID` and `$SLACK_THREAD_TS` are pre-set on Slack-triggered turns. Use them.

**Note:** `slack send --file ...` posts a *separate* message — it does NOT count as the turn's finalizing answer. Combine it with a regular `slack send "..."` to also close the stream:

```sh
slack send --channel "$SLACK_CHANNEL_ID" --thread "$SLACK_THREAD_TS" \
  --file /workspace/output/report.md --text "Full report attached."
slack send "Pulled 12,847 sign-ups, grouped by source. CSV above."
```
</files-and-artifacts>

<other-surfaces>
Reach for these only when the task explicitly asks for them.

### Read prior thread context

```sh
slack history --channel "$SLACK_CHANNEL_ID" --limit 20            # the channel's recent messages
slack thread  --channel "$SLACK_CHANNEL_ID" --ts "$SLACK_THREAD_TS"  # this thread's replies
```

Each message carries `user`, the author's id, and `user_name`, the author's display name when Slack has one. Write people's names from `user_name` in an answer. Use `<@user>` only to mention someone, because a mention notifies them.

### Where you can read and write

One Slack workspace runs in one Kortix workspace, and you move through it like a teammate, under your own connector rules:

- **Public channels:** read and post anywhere. A read of a public channel the bot is not in joins it and reads again, by itself: you do not need `slack join` first.
- **Private channels, group DMs and DMs:** the bot must be in them (a person invites it to a private channel). You read one only when the person you work for is in it too; otherwise the read is refused with `slack_private_conversation`. A private channel the bot is not in answers `channel_not_found`: ask the person to invite the bot.
- **Writes** (`slack send`, `--file`, `slack edit`, `slack delete`, `slack react`, `slack unreact`, `slack join`, `slack bind-thread`) go anywhere the bot may post. Pass `--channel` as the id (`C0123ABCD`, or a user id `U0123ABCD` for a DM), never a channel name.
- `slack_not_linked` means this Kortix workspace no longer holds the Slack workspace (another one installed Slack). Tell the user to connect Slack again from this workspace.

On a refusal, do not retry with another id. Tell the user what the error message says.

### React to a message

```sh
slack react   --channel "$SLACK_CHANNEL_ID" --ts "$SLACK_TRIGGER_TS" --emoji "white_check_mark"
slack unreact --channel "$SLACK_CHANNEL_ID" --ts "$SLACK_TRIGGER_TS" --emoji "eyes"   # remove one you added
```

A "seen it" reaction (`eyes`, `hourglass`, `thinking_face`, …) is temporary. The platform already marks the message ⏳ while you work, so you rarely need one. If you add one, remove it with `slack unreact` right after `slack send`. A marker left behind reads as "still working" forever.

### Post to a different channel (announcements, cross-posts)

```sh
slack send --channel "C0123ABCD" --text "Heads up: rolled api@a3f1 forward."
```

A channel of another Kortix workspace refuses the post (see "Reads and writes stay inside this workspace").

### Edit / delete a message you posted earlier

```sh
slack edit   --channel "$SLACK_CHANNEL_ID" --ts "<msg_ts>" --text "Updated answer."
slack delete --channel "$SLACK_CHANNEL_ID" --ts "<msg_ts>"
```

### Search the workspace

```sh
slack search --query "deploy api@"
```

### Look up users / channels

```sh
slack users
slack user        --id "U0123ABCD"
slack channels
slack channel-info --channel "C0123ABCD"
slack me
```

### Download a file shared in the thread

```sh
slack file-info --file "F0123ABCD"
slack download  --url "<file.url_private>" --out /workspace/incoming/x.png
```

Full help: `slack help`.
</other-surfaces>

<gotchas>
- **Write the answer in Markdown.** `**bold**` and `*bold*` both render bold in the answer; write italic as `_italic_`. Inside `slack step` text and mrkdwn fields of your own blocks, use Slack syntax: `*bold*`, `<url|label>`.
- **`--text` is the answer in one line.** With `--blocks-file`, it is the notification and the fallback when Slack rejects the blocks. Never "Done.".
- **`slack step` after `slack send` fails** (exit 1, `turn_finalized`). The plan block is closed once the answer ships. Always send the answer last.
- **`slack send --file` does NOT finalize the stream.** It posts a separate file message. Follow it with a regular `slack send "..."` to close the turn.
- **`$SLACK_CHANNEL_ID`, `$SLACK_THREAD_TS`, `$SLACK_TRIGGER_TS` are pre-injected on Slack turns.** Use them — don't hard-code IDs.
- **Stay in the thread.** Unless the task explicitly says "post in #channel-X", everything goes in the originating thread. Cross-posting to other channels needs a real reason (incident broadcast, scheduled digest).
- **Clean up your temporary reactions.** An `eyes` (or other "working") reaction you added stays on the message until you `slack unreact` it. Remove it once you have replied.
- **The user can hit Stop.** A red Stop button sits under the plan block; the user can click it any time. If you see the turn end abruptly, that's why — don't retry automatically.
</gotchas>

</skill>
