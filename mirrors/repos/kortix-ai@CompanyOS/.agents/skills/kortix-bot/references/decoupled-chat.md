# The Agent 1:1 chat, decoupled from sessions (flag `kortix_v2_ux`)

Status: built and verified on a local stack with real sandboxes, 2026-12-15, branch `kortix-agent-chat`. Update this file in the same change as the code.

The product word is **Agent** (decision 1, `.agents/skills/learnings/work/kortix-core-v2/decisions.md`).
Wire names keep `bot` (`/bots` routes, `useBots`, the `agent_chat_*` tables, `bot_*` error codes) until the next SDK major. The flag is `kortix_v2_ux`: `kortix_bot` is withdrawn into it (2026-12-15) and still sent, equal to it, for released clients and boxes.

## 1. Problem

Today a person's 1:1 chat with an agent **is** one session:

- `agent_chats.current_session_id` points at the chat's one session. A message from the person is a prompt
  to that session (`POST …/sessions/:id/prompts`); the stored DM row is a side effect of that prompt.
- `decideBotChatRotation` replaces the session when it is gone, failed, runs an old prompt, or its log no
  longer fits a restore. A rotation creates a new session, queues a hidden pointer note, and stops the old box.
- The web view mounts `useSession(chat.session_id)`; mobile opens that session as an ordinary session.

Consequences:

1. **One lane.** Two asks run one after the other in one session. A long task blocks every later message.
2. **Unbounded log.** Every message of the chat grows one transcript until `too_large` forces a rotation.
3. **Lost context on rotation.** The new session starts from a pointer note, not from the work.
4. **Chat = transcript.** Clients render a session, so a second surface (Slack, email) cannot write into
   the same conversation.

## 2. Target: the Slack model

The Slack connector already separates the conversation from the work (`apps/api/src/channels/slack/dispatch.ts`,
`channels/core/conversation.ts`): Slack stores the messages, `chat_threads` maps a thread to the session that
works on it, the session posts back through a CLI, and the turn's last text is posted when it posts nothing.

The Agent 1:1 adopts the same model. It has its own router (`agent-bots/threads.ts`), not the channel core:
the channel core would publish private messages as workspace events, treat the sender as an outside user, and
needs a platform id in the public `CHANNEL_PLATFORM_IDS`.

| Concept | Lives in |
|---|---|
| The 1:1 | `agent_chats`: one row per (workspace, agent, person). Opening it creates no session. |
| A message | `agent_chat_messages`: `seq` per chat, `author` person or agent, `source`, `thread_root_id`. Written **first**. |
| A thread | A top-level message (`thread_root_id` null) is a thread root. A reply carries its root's id. |
| The worker | One hidden session per thread: an `agent_chat_runs` row with `trigger = 'thread'` and `thread_root_id`. |
| Context | A new worker's first prompt carries the message, the thread so far, the last 12 chat messages (at most 1,500 characters each, about 8,000 in all), the newest reply of the 3 newest threads, and the running threads. It reads more with `kortix board history [--thread <root>]`. |
| Write-back | `kortix board post` posts into the worker's own thread. The turn's last text is posted when the worker posted nothing (the Slack rule). |

What wakes a worker: a person's post (a new top-level message starts a thread and a worker; a reply wakes the
thread's worker), a reminder the worker set, and a report from background work it started. Nothing polls.

## 3. Flows

### 3.1 A person posts

`POST /v1/workspaces/:id/bots/:botId/messages` `{ message_id, text, files?, thread_root_id? }`
(`bots.messages.create`, a person only: a session token is `403`).

1. Access: the caller may `use` the agent, and the flag is on.
2. One transaction: upsert the chat row and bump its `seq` (this serializes the posts of one chat); check that
   `thread_root_id` names a top-level, non-notice message of this chat; for a post that starts a thread's
   first worker (a new thread, or a reply that wakes an agent in a thread with no run and no queued job),
   check the cap (5 running workers, counting queued routing jobs of threads with no worker yet: `429
   bot_thread_limit`); insert the person row; enqueue one job on the durable job queue
   (`agent-chat.messages`; a channel's on `agent-chat.channel-messages`, which a replica from before
   channels never claims), ordered by (chat, thread root).
3. `201` with the stored message. A retry with the same `message_id` returns it (`200`) and enqueues nothing;
   the same id with other content is `409 message_id_conflict`. The job is claimed at once (`runQueueNow`).
   Up to 8 routing jobs run at once on a replica, so one thread's worker start never holds another thread's
   message. Each job that settles claims the next due one, so a job no post could claim still runs on a
   replica whose job loop is off (a worktree on its own database runs none).

### 3.2 The router (`routeAgentChatMessage`, job consumer)

- The thread has a live worker: deliver the message to it with `enqueueContinueSessionCommand` (source `bot`,
  the person's identity bound to the turn, `delivery: 'steer'`, key `agent-chat:msg:<message_id>`). A running
  turn takes it as a steer; an idle worker starts the next turn.
- No worker: create one (`createThreadWorker`): a private session of the agent, run as the person, with the
  first prompt as its `deliver_prompt`. The prompt is the person's words, then one
  `<kortix_system type="session-context">` block with the platform note: the model reads it, and the
  transcript ("View work", web and mobile) strips it. A synthetic part would not do: pi joins a prompt's text
  parts and keeps the flag only when every part is synthetic. Session create reads the server-only marks `botChatId` and
  `agentChatThreadRootId`, records the `thread` run and writes the worker's chat note.
- The create key is per thread generation: `agent-chat:create:<chat>:<root>:<n>`, then `…:<n>:retry-<k>` after
  a failed create. Every job of a thread computes the same key, so one thread never gets two workers.
- A worker still starting: the job retries. On its last attempt it re-enqueues itself (`…:wait-<n>`, 60 s,
  at most 6 times). The first prompt quotes replies stored after the root, so a reply sent during the start is
  delivered once.
- A create that succeeded but recorded no `thread` run (an older replica, a lost write) is bound to the
  thread, and the message is not delivered again.
- Failures the worker cannot report (the flag is off, the create was refused, the last attempt failed) become
  a `notice` row in the thread, with readable text, never a raw error code.

### 3.3 A worker replies

- `kortix board post "<text>" [--file <path>] [--artifact <id|url>]`: `POST …/sessions/:sid/chat-messages`. The
  chat and the thread come from the session's run row, never from the body.
- Turn end (`turn-stream-handlers.ts`): `autoPostTurnReply` posts the turn's last text into the thread when the
  worker posted nothing. Then `settleThreadWorkerTurn` marks the run `done` or `failed`, unless a prompt was
  promoted or a continue command for the session is queued, running or delivered after the turn ended. A
  failed turn also posts one notice: "{agent} stopped before it finished. Reply to try again."
- The stale-run sweep marks a worker whose session is missing, deleted or failed as `failed`.

#### Artifacts on replies

A reply hands over the deliverable itself, never a report about it. `BotMessage.artifacts` is
`[{ artifact_id, url }]`, oldest first; `url` is `/workspaces/<project_id>/artifacts/<artifact_id>`. The column
`agent_chat_messages.artifacts` stores `[{ artifact_id }]` only (migration
`20261215144146446_agent_chat_message_artifacts.sql`); the API builds `url` from the chat's workspace on read.

- Named: `kortix board post --artifact <id|url>` (`PostChatMessageBody.artifacts`, at most 10). Each must be an
  artifact of the chat's workspace that the posting session may view (`mayView` with the session's own artifact
  access, `artifactReaderOf`). An unknown id, another workspace's artifact, one the session may not view, and a
  session without `project.artifact.read` or Drive all answer the same `400 bot_invalid`.
- Attached by itself (`replyArtifacts`, in `postAgentMessage` and `autoPostTurnReply`), so a forgotten
  `--artifact` still reaches the person: the workspace's artifacts whose link is in the reply text (text order),
  then the ones the replying session created (`created_by_session_id`, oldest first). Only those no earlier
  message of the chat carries, at most 10 per message, one query each.
- The worker note says: the reply is the result, its first line says what was made, an artifact goes with
  `--artifact` and shows as a live preview, a file with `--file`, and never a review, handoff or summary file.

### 3.4 The person reads

- `GET /bots/:botId/messages[?thread_root_id=<root>]` pages the stored conversation, or one thread.
- `POST /bots/:botId/chat?threads=1` opens the chat without creating a session. It returns `chat_id` and
  `workers` `[{ run_id, session_id, thread_root_id, status }]`, running first. Without `threads=1` the route
  keeps the old behavior (one chat session, created or replaced): old mobile builds and CLIs keep working.
- Web: the main timeline shows each thread's root and the agent's reply; the thread opens in the right panel
  (`?thread=<root>`). A running worker's live text comes from `useBotThreadLiveReply`. "View work" opens the
  worker session. Mobile shows the same stored messages and posts through the same route.

### 3.5 Out of scope: tasks and suggestions

Tasks and suggestions still use the chat's own session (`openAgentBotChat` → `ensureAgentChat`). Moving a task
to a thread is a later change.

## 4. What remains of the old model

`ensureAgentChat`, rotation and the pointer note now serve only tasks, suggestions and the old `/chat`
route without `threads=1`. New chats never write `current_session_id`.

## 5. Compatibility and migration

- Expand only. `20261214170620793_agent_chat_threads.sql` adds the columns and widens both checks
  (`NOT VALID`); `…170643000_….concurrent.ts` builds the two indexes; `…170644000_validate_….sql` validates.
- A chat from before threads keeps its old session as read-only history ("Earlier conversation").
- Purge: a worker's messages keep their rows when its session log is purged (`session_id` set null). On
  `subscription_ended` they are deleted, with the chat's session-less rows.
- Flag off (`kortix_v2_ux`): every route answers `403 feature_disabled`, and a queued message gets a notice.

## 6. Naming

Every user-facing string says Agent, never Bot or DM. Mobile `bots.section` says Agents; audit titles and
OpenAPI summaries say agent. A workspace API key's "bot" (a service account) is a different concept.

## 7. Measured, risks and open items

- **Measured (local stack, real sandboxes):** first reply 18 s after the post, cold sandbox included. A reply
  in the thread reused the same worker and its context. A second top-level message ran a second worker in
  parallel.
- **Cost.** One sandbox per running thread, idle-stopped after the turn (`KORTIX_SANDBOX_AUTOSTOP_MINUTES`).
- **Open:** quick consecutive messages each start a thread (grouping needs a product decision); notices are
  English only; the threaded composer takes Drive files but not device uploads, and has no "Remind me".

## 8. Channels on the Board (flag `kortix_v2_ux`)

A topic channel uses the same store and router. Contract: `packages/api-contract/src/board.ts`. Service:
`apps/api/src/projects/lib/agent-bots/board-channels.ts`. Routes: `apps/api/src/projects/routes/board.ts`
(`/v1/workspaces/:id/board/channels/*`). Migrations `20261215143100000_board_channels.sql` and
`…143100100_validate_board_channels.sql`.

| Concept | Lives in |
|---|---|
| The channel | `agent_chats` with `kind = 'channel'`, `agent_name` and `user_id` null. `agent_chat_channels`: name (unique per workspace), topic. |
| Its agents | `agent_chat_members` (chat, agent slug), in the order added (`created_at`; one create keeps the order it was given). Listing an agent needs the right to use it (`400 board_invalid`, the answer for an unknown agent too, so a hidden agent never shows). |
| A message | `agent_chat_messages`, plus `agent_name`: the agent a person addressed, or the agent that wrote it. |
| A worker | `agent_chat_runs` `thread` run, plus `agent_name`; `requested_by_user_id` is the person whose message created it. |

- Waking: `agent_name` in the body, else the first `@name` of the text that names an agent of the channel, else,
  for a new thread only, the channel's lead agent: the first agent of its list that the poster may use
  (`leadAgentOf`). A plain message starts work without an `@mention`. A channel with no agents (people only), or
  none the poster may use, stores the message and queues no job. A reply that addresses no agent, in a thread
  with no agent, is stored and queues no job.
- One agent per thread: a reply reaches the thread's agent (its worker's, else the first one a person
  addressed in it). An explicit other agent is `409 board_thread_agent`. A reply from a person who may not use
  the thread's agent is stored and wakes nothing.
- The worker runs as the poster of the message that created it; each reply's turn runs as its own poster, and
  the worker reads who wrote it in a hidden note. Its chat note says it works in `#name`, who asked, and that
  other people read its replies. A channel thread shows no asks: the note tells the worker to ask in its thread
  reply, never with the `question` tool.
- The thread cap counts a reply that wakes an agent in a thread with no worker yet: it starts that thread's
  first worker. Routing jobs go on `agent-chat.channel-messages`.
- A replacement worker reads an earlier worker of its thread (`isEarlierChatGeneration`) only when the same
  person started both: one person's worker never reads another person's private worker session.
- Access (v0): every person who may read the workspace's session content reads and posts. Every route is a
  person's (`x-kortix-exposure: human`): an agent credential gets `403 operation_not_for_agents` from the agent
  gate first; any other session credential `403 board_forbidden`.
- Not built yet: the web and mobile channel views (other engineers), channel archive/delete, Slack mirrors, and
  sharing a worker session with the other channel members (it stays private to its poster).
