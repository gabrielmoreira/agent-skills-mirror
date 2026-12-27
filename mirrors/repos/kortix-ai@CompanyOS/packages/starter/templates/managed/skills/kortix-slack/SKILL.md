---
name: kortix-slack
description: "Load to connect Slack, handle Slack-triggered turns, bind reply threads, or read, post, search, and share files in Slack."
---

<skill name="slack">

<overview>
Slack mentions and replies from the thread starter open turns here. Posts use your agent's name and face; never sign "Kortix". The `slack` CLI uses server-side connector credentials. No sandbox token or MCP/HTTP workaround is needed.

- `slack step "..."`: update the live plan. Progress goes here, never into messages.
- `slack send "..."`: explicitly deliver the answer. Final session text is never posted to Slack, including after another session's report or a subagent finishes. If a report adds nothing for the person, don't send. Use `--channel <id> --thread <ts>` when you need to name the destination explicitly.

Write like a busy senior teammate. Every message costs the reader a notification: post a result, a failure or a decision you need, never "still working", "checking X", "nothing new" or a repeat of an earlier message. Keep sessions, workers, subagents, pauses, ownership and tool calls out of the thread unless the person asked. Ask a question once. Only the newest post carries the "Switch agent" and "Open in Kortix" buttons: never add your own link to the session.

Both answer forms render normal Markdown as Block Kit. Reserve `slack send --text "…" --blocks-file` for rich layouts. Other commands below are task-driven.

Every message the bot admits is also a workspace event, `slack.message.received` (subject: the thread; `event.data.where`: the channel id). Any trigger can react to it beside the thread's own session: `kortix-events`.
</overview>

<thread-binding>
### Thread ownership

Each thread routes to exactly one session. Unbound replies start NEW sessions. `slack send --channel` binds DM/channel/thread posts automatically:

```sh
slack send --channel U0123ABCD --text "Can you approve the deploy?"
# {"ok":true,"ts":"1700000000.000100","channel":"D0123ABCD",
#  "thread_binding":{"bound":true,"thread_ts":"1700000000.000100","session_id":"<this session>"}}
```

Read `thread_binding` whenever expecting answers; non-success includes a `hint` to follow:

| Result/reason | Action |
|---|---|
| `bound: true` | Tell them to reply IN THREAD, @mentioning bot in channels (DM needs none). End; never poll. |
| `bound: false`, `thread_bound_to_another_session`, `owner_session_id` | Replies go to that workspace session. If user wants takeover, `slack bind-thread --channel <channel> --thread <thread_ts> --force`; otherwise new top-level `slack send --channel <id>` without `--thread`. |
| `thread_owned_by_another_user` / `thread_owned_by_another_project` | Force cannot move it; post new top-level message. |
| `workspace_unknown` / `bind_failed` | Binding unwritten, replies start new session. Run `slack bind-thread --channel <channel> --thread <thread_ts>` once; if it fails, disclose replies cannot reach here. |
| `top_level_file` | Top-level file binds nothing; post text if expecting replies. |
| `bound: "unknown"`, `not_reported` | API omitted binding; run explicit bind and read result. |



### Explicit bind/check

`slack bind-thread --channel <id> --thread <ts>` binds/checks existing threads:
- Success: `{"ok":true,"bound":true,"session_id":"<this session>"}`.
- Exit 1, `status: 409`: named session owns it; default NEVER takes over.
- `--force`: `{"bound":true,"rebound_from":"<old session>"}`. Only same workspace AND same initiating user; otherwise `status: 403`, `THREAD_OWNED_BY_ANOTHER_USER` / `THREAD_OWNED_BY_ANOTHER_PROJECT`. Use only when user wants takeover; old session stops receiving replies.

Top-level DM/channel replies start new threads/sessions. Channel replies must @mention; DMs need none. `slack send --file --thread <ts>` binds; top-level files do not. Bound replies open Slack turns here: answer with plain `slack send "<answer>"`.


</thread-binding>

<connecting>
To connect Slack, run `kortix channels connect`. Deliver its one-click Add to Slack URL: open it, choose the workspace, Allow. Verify with `kortix channels status`, or use `kortix channels connect --wait`.

Kortix Cloud handles webhooks, tokens and the `kortix_slack` connector. Never create a Slack app, print its manifest, request bot/signing secrets (including secret-intake links), or use `kortix connectors add` for this channel.

Only self-hosted servers without the shared app need manual setup. `connect` detects this and prints `kortix channels manifest` + `--manual` instructions; follow its output, never pre-empt it.
</connecting>

<live-stream>
Use ~3–6 short, present-tense checkpoints at meaningful phase boundaries, including before slow work. Each call starts a new, uneditable step:

```sh
slack step "Reading logs" --detail "Last 24h, severity >= warn"
slack step "Checking deploys" --output "47 errors at 14:32 UTC" \
  --source $'https://git.example.com/api/commit/a3f1|api@a3f1
https://metrics.example.com/errors|Errors'
```

`--detail` describes the NEW step; `--output` and `--source` close the PREVIOUS step. Correct a step by starting another. Detail/output truncate at 500 characters. Sources: up to 8 `URL|TITLE` lines in ONE flag; repeated flags retain only the last. Titles trim at 80 characters.

Detail/output links use `<https://…|label>`, not Markdown. `<@U0123ABCD>` shows a name, `<#C0123ABCD>` a channel, `<!here>` literal text. Steps never notify; use `slack send` to mention someone.

A failed relay exits 1 with `{"ok":false,"code":"STEP_NOT_RELAYED","reason":"<why>","error":"…<what to do>"}`, never success. Handle reasons:
- `no_open_turn`: non-Slack prompt or closed turn. Continue work; deliver to the waiting thread with `slack send --channel <id> --thread <ts>`.
- `turn_finalized`: already answered; only one final answer per turn.
- `relay_request_failed`: API/auth/5xx/timeout, not a missing turn. Retry once, then report with `--channel/--thread`.
- `stream_open_failed` / `post_failed`: Slack rejected the step. Continue and send the final answer.

Never assume failed steps were seen. After `slack send`, steps fail nonzero with `reason: turn_finalized`.

The plan is edited in place, with no live-run idle timeout. A normal end closes an existing plan and clears the working reaction without posting a reply. If the end never reaches Slack, the stale-turn sweep can show "This run ended without a reply." Never run heartbeat loops.
</live-stream>

<final-answer>
### Answer first

Lead with the result, number, decision or question in 1–2 sentences. Usually use 1–3 short sentences or one list. No preamble, recap, sign-off or heading on short replies. Number steps, bullet ≥3 parallel items, table shared attributes. Research/reports may be longer: answer, `##` sections, comparisons, sources.

Load `kortix-artifacts` for durable deliverables; send summary/link. Explicit downloads use the attachment protocol below. Mention people only to notify; `<!here>` / `<!channel>` only when requested.

### Markdown default

Plain answers and sibling `slack send --channel …` posts use the same native Block Kit renderer/limits. Never hand-build prose blocks.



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

### Rich layouts

Use JSON only for cards/carousels/data tables/charts/layouts/collapsible containers/buttons:

```sh
slack send --text "<real answer in one line>" --blocks-file /tmp/answer.json
curl -s https://slack.com/api/blocks.validate --data-urlencode "blocks@/tmp/answer.json"
```

`--text` is notification/screen-reader text and fallback; never "Done"/"See below". Rejected blocks fall back to text plus their plain contents. Prose inside rich layouts uses `{"type":"markdown","text":"…"}`. Validator needs no token, returns `{"ok":true}`, checks fields NOT message-wide limits. Load `references/block-kit-patterns.md` before writing blocks; copy its concrete schemas.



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

A `slack send` with no `--channel` is the turn's answer. When it cannot be delivered into a Slack turn it exits 1 with `{"ok": false, "code": "ANSWER_NOT_RELAYED", "reason": "<why>", "error": "…<what to do>"}` — it never prints `ok: true` for an undelivered answer. `no_open_turn` means this run was not started from Slack, or the turn was closed before you answered; if the user is waiting in a thread, deliver the same answer with `slack send --channel <id> --thread <ts>` (the channel and thread are in the prompt header and in `$SLACK_CHANNEL_ID` / `$SLACK_THREAD_TS`). For `relay_request_failed` or `post_failed`, check the thread before retrying: a timeout does not prove the reply was lost. If the reply is absent, use `slack send --channel <id> --thread <ts>`.

**A scheduled fire is not a Slack turn either.** When you set a trigger (`kortix triggers add`) from a Slack thread, write the channel id and thread ts into the trigger prompt — e.g. `kortix triggers add "Check whether the deploy finished; post the result with slack send --channel C0123ABCD --thread 1727600000.000100" --in 30m` — and answer the fire with `slack send --channel <id> --thread <ts>`. A plain `slack send` on that turn exits 1 with `no_open_turn`.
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
| Reply in a thread and also show it in the channel ("Also send to channel") | `slack send --channel ... --thread ... --broadcast` |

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
Load `kortix-artifacts` for document creation/sharing; `kortix-drives` for placement/privacy. Default readable deliverables get artifact links, not duplicate attachments. Requested downloads (PDF/CSV/diff/screenshot) use native upload, not connector MCP, manual `files.getUploadURLExternal` or hosted-link hacks:

```sh
slack send --channel "$SLACK_CHANNEL_ID" --thread "$SLACK_THREAD_TS" \
  --file /workspace/output/report.md --text "Full report attached."
slack send "Report attached above."
```

`--file` requires `--channel`, normally `--thread`; use injected variables. It posts separately, DOES NOT finalize: follow with a regular answer to close the stream.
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

To reply in a thread and also show the reply in the channel, add `--broadcast` (it needs `--thread` and does not work with `--file` yet). The connector call takes `reply_broadcast: true` with `thread_ts`:

```sh
slack send --channel "$SLACK_CHANNEL_ID" --thread "$SLACK_THREAD_TS" --text "Shipped this week: ..." --broadcast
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
- Stay in the originating thread unless the task calls for a cross-post.
- Use the injected `$SLACK_CHANNEL_ID`, `$SLACK_THREAD_TS`, `$SLACK_TRIGGER_TS`.
- The user can Stop a run; never restart it automatically.

The canonical protocols above own finalization, rendering, files, thread
binding, question turns and reaction cleanup; do not invent alternate transports.
</gotchas>

</skill>
