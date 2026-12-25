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
works on it, and the session posts back through a CLI.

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
| Write-back | `kortix board post` posts into the worker's own thread: one message the agent writes for the person, with what shows the outcome (an artifact, a file, or an ```openui block). The text of its session is never copied to the chat. |

What wakes a worker: a person's post (a new top-level message starts a thread and a worker; a reply wakes the
thread's worker), a reminder the worker set, and a report from background work it started. Nothing polls.

## 3. Flows

### 3.1 A person posts

`POST /v1/workspaces/:id/bots/:botId/messages` `{ message_id, text, files?, thread_root_id?, continue_thread? }`
(`bots.messages.create`, a person only: a session token is `403`).

1. Access: the caller may `use` the agent, and the flag is on.
2. One transaction: upsert the chat row and bump its `seq` (this serializes the posts of one chat); check that
   `thread_root_id` names a top-level, non-notice message of this chat, or pick the thread of a plain message
   (§3.1.1); for a post that starts a thread's first worker (a new thread, or a reply that wakes an agent in a
   thread with no run and no queued job),
   check the cap (25 threads that work or wait: `429 bot_thread_limit`); insert the person row; enqueue one job on the durable job queue
   (`agent-chat.messages`), ordered by (chat, thread root).
3. `201` with the stored message. A retry with the same `message_id` returns it (`200`) and enqueues nothing;
   the same id with other content is `409 message_id_conflict`. The job is claimed at once (`runQueueNow`).
   Up to 8 routing jobs run at once on a replica, so one thread's worker start never holds another thread's
   message. Each job that settles claims the next due one, so a job no post could claim still runs on a
   replica whose job loop is off (a worktree on its own database runs none).

#### 3.1.1 Which thread a plain message joins

A plain message is one with no `thread_root_id`. Without `continue_thread` it starts a new thread (the mobile
app). With `continue_thread: true` (the web) it joins the thread of the chat's newest message, so quick
messages and small talk stay in one session (`threadToContinue` in `threads.ts`). It starts a new thread when
any of these holds:

1. The chat has no message yet.
2. The newest message of that thread is a notice: a failed start or a stopped turn pulls nothing in.
3. That message is older than 15 min (`CONTINUE_THREAD_IDLE_MS`), and the thread is not quiet. A quiet thread
   takes the message for a day (`CONTINUE_THREAD_QUIET_MS`): the person wrote in it, the agent answered, its
   worker does not run and did not fail, and the chat has a place for one more running worker. This holds only
   when no router read the message (3.1.2). The clock cannot tell a new subject from the same one, and a second
   session for the same subject loses the context of the first. The other direction costs less: a new subject
   in a session that has other context is still answered.
4. The thread's worker is at work: a `thread` run of the root is `running`, and the agent posted (`cli` or
   `auto`) after the person's newest message in the thread, or the worker has an open turn (a
   `session_turns` row that is not `ended`) and that message is older than 30 s (`CONTINUE_THREAD_BUSY_MS`).
   A worker whose box still boots has no open turn, so the 30 s clock does not apply to it, however long the
   boot. In doubt a new thread: one long task never holds a new question.

The rule runs in the post's transaction, after the seq bump, at the database's clock. A message that joins is
stored with that `thread_root_id`, and everything after is the reply path: the thread limit, the thread's job
order, the first prompt that quotes it, or a continue command to the live worker. So a thread whose worker
has not started, a worker that boots, a young first turn, and an idle worker that answered a moment ago (the
same session) all take it. The response carries `thread_root_id`; `bot_message_posted` says `thread: reply`.
A retry of a joined message returns the stored row, whatever thread it joined.

#### 3.1.2 The thread router

The time rules above read the clock, never the message. So they guess: new work sent after an answer goes to
the session of the old work. The thread router (`thread-router.ts`, `routeThread`) reads the message. It is not
`routeAgentChatMessage` (3.2), which delivers a stored message.

- **When it runs.** For a plain message with `continue_thread`, after the retry check and before the
  transaction: the call is a network call, and the chat row's lock holds every write of the chat. It is off
  without `TYPESAFE_API_KEY`, for an account inside the EU data boundary (the service runs in the United
  States; also when the boundary cannot be read), and on prod until the vendor's subprocessor row takes
  effect (`threadRouterNoticeServed`). Off means the time rules decide alone, as before.
- **What it sees.** Every thread of the chat (`routerPool`), whatever its worker does: not
  started yet (a thread the person opened), starting, at work, or idle. Only a thread whose worker failed is
  left out. Its root is a top-level message that is no notice and no task's post, written to in the last 14
  days, the newest 100 at most, found among the chat's newest 1,000 messages. No id leaves; threads are named by letter or number.
  - **The judge** reads the newest 5 threads (`A` to `E`). For each: its first message as the topic, a
    status (working, answered, stopped), its age and its newest 3 messages, clipped. One request asks: does
    the message continue one of the threads, can it be answered in a sentence or two with no tools, (with
    two threads or more) which thread, and of each thread alone, is the message about its subject
    (`fits_A` to `fits_E`: these stand in when the subject call fails).
  - **The subject call** reads every thread (`T1`, `T2`, …) at the same time, one question a thread: is the
    message about this thread's subject. Each question carries its own thread (topic, age, newest 3
    messages, the person's and the agent's); the state is the new message alone. So the model judges a
    thread without reading the others. With every thread in the state the answers fell as the chat grew
    (measured on synthetic cases: 0.23 against 0.66 for the same right thread among 12).
  - Two calls, side by side, never a third.
- **The decision** (`routerDecision`), in this order:
  1. Continues ≥ 0.5 with a clear pick (share ≥ 0.6): the picked thread. The choice weighs threads against
     each other, which settles a message with no subject of its own ("yes, do that").
  2. A thread is about the message's subject (≥ 0.5): that thread, also when the message stands by itself
     (`routerSubjectThread`). Of several, the newest within 0.15 of the likeliest. A person's questions on
     one subject share one session. The thread's state does not count: not started, starting, at work, or
     idle with its box stopped (the delivery starts the box again). A subject is as wide as a topic
     (`SUBJECT_CRITERIA`): a second question about one game, one language or one product is about the
     thread's subject, also when it shares only the topic's name with it. 2026-12-18: read as narrowly as
     one question, the same wording gave a second question on a topic 0.02 to 0.18, and it opened a thread.
  3. Continues ≥ 0.5 with no clear pick: the time rules.
  4. A light message (≥ 0.7) about no thread reuses the newest thread where the time rules would start one.
     Light means social only: a greeting, thanks, an acknowledgement, small talk, or a question about the chat,
     the agent or the person. A question on a subject of its own is not light, also a short one that general
     knowledge answers: it gets a new thread (2026-12-18: three such questions on new subjects joined one thread).
  5. Continues ≤ 0.3: a new thread. Only a message no thread is about gets here.
  6. Anything else: the time rules. So doubt moves nothing.
- **Under the lock** (`plainMessageThread`). A thread the agent has not answered since the person's last
  message takes the message with no call (a burst, a worker that still boots). A decision made before
  another message of the chat was stored is dropped. A picked thread is checked again: a top-level message
  of this chat that is no notice. A thread the router picks may be at work: the message reaches its worker
  as a continue command, which is the point (no second session for the same work). A picked thread whose
  worker is done takes the message only while the chat has a place for one more running worker
  (`threadTakesRoutedMessage`); a thread whose worker has not started takes the message too, and its one
  worker gets both messages in its first prompt; a thread whose worker failed is no candidate. A thread chosen for its
  subject that has no place leaves the message as a new thread, which waits for a place: the time rules'
  thread is one the router read as about something else.
- **Failure.** Every call of one decision shares one deadline of 1.5 s (`THREAD_ROUTER_TIMEOUT_MS`), no
  retry. A subject call that fails changes nothing else: the judge's own subject answers for the newest 5
  stand in. A judge that times out, is refused or gives an answer that does not hold
  gives the time rules. The post never fails. Logs carry ids, numbers and the vendor's status, never text.
- **A session that cannot take the message.** An older thread's session or box may no longer exist, or
  never start. When the delivery of a thread message fails for good, the thread's run ends `failed` and the
  message is routed again with `replace` (`settleUndeliveredThreadMessage`): the thread gets a new worker,
  whose first prompt quotes the thread and the message, and no notice. For a routed message and an explicit
  reply alike. A thread that had 3 workers gets the failed-turn notice instead (`THREAD_WORKERS_MAX`).
- **A local stack's old boxes.** On a quick-tunnel stack a box an earlier tunnel made never answers
  (`platform/dev-tunnel-stamp.ts`). `routeMessage` reads such a worker's session as gone (`workerContinues`)
  ends its run and starts a new worker for the same thread, whose first prompt quotes the thread. Deployed environments
  have one stable URL and do no such read.
- **The chat.** Nothing new: a message filed in a thread that is not right above it already names that
  thread's newest message (`chatTimeline`, `answers`).

### 3.2 The router (`routeAgentChatMessage`, job consumer)

- The thread has a live worker: deliver the message to it with `enqueueContinueSessionCommand` (source `bot`,
  the person's identity bound to the turn, `delivery: 'steer'`, key `agent-chat:msg:<message_id>`). A running
  turn takes it as a steer; an idle worker starts the next turn.
- No worker, and no place: at most 5 workers of a chat run at once (`thread-queue.ts`). The job is put back
  (`JobDeferred`: no attempt counted) and looks again every 15 s, or as soon as a worker of the chat
  finishes. Threads start in send order. The chat read lists them in `waiting_thread_root_ids`, so the page
  shows each one as "Waiting to start".
- No worker, and a place: create one (`createThreadWorker`): a private session of the agent, run as the person, with the
  first prompt as its `deliver_prompt`. The prompt is the person's words, then one
  `<kortix_system type="session-context">` block with the platform note: the model reads it, and the
  transcript ("View work", web and mobile) strips it. A synthetic part would not do: pi joins a prompt's text
  parts and keeps the flag only when every part is synthetic. Session create reads the server-only marks `botChatId` and
  `agentChatThreadRootId`, records the `thread` run and writes the worker's chat note.
- The create key is per thread generation: `agent-chat:create:<chat>:<root>:<n>`, then `…:<n>:retry-<k>` after
  a failed create. Every job of a thread computes the same key, so one thread never gets two workers.
- A round is the key and its 5 retries. When every create of a round failed for good, the thread waits 2 min
  after the newest failure, then the next message starts a new round (`…:<n>:round-<r>`, at most 20 rounds).
  During the wait each message gets its own notice ("could not start. Send your message again later."). A
  thread whose creates failed during an outage therefore starts again after it; before, it never did.
- A worker still starting: the job retries. On its last attempt it re-enqueues itself (`…:wait-<n>`, 60 s,
  at most 6 times). A message that joined a thread by itself (job payload `continued`) is put back for 3 s
  instead, no attempt counted, while it is younger than 2 min: it reaches the worker seconds after it exists.
  The first prompt quotes replies stored after the root, so a reply sent during the start is delivered once.
- A create that succeeded but recorded no `thread` run (an older replica, a lost write) is bound to the
  thread, and the message is not delivered again.
- Failures the worker cannot report (the flag is off, the create was refused, the last attempt failed) become
  a `notice` row in the thread, with readable text, never a raw error code.

### 3.3 A worker replies

- `kortix board post "<text>" [--file <path>] [--artifact <id|url>]`: `POST …/sessions/:sid/chat-messages`. The
  chat and the thread come from the session's run row, never from the body.
- Turn end (`turn-stream-handlers.ts`): `settleTurnReply` (below), then `settleThreadWorkerTurn` marks the run
  `done` or `failed`, unless a prompt was promoted or a continue command for the session is queued, running or
  delivered after the turn ended. The report of the run is the turn's newest post. A failed turn also posts one
  notice: "{agent} stopped before it finished. Reply to try again."
- The stale-run sweep marks a worker whose session is missing, deleted or failed as `failed`.

#### The answer is a post

A worker ends with a post, and no layer copies its text. A copy read like the raw output of a session, stood
beside the real post as a near duplicate, and showed half sentences after a stop. Three layers, in order:

| Layer | Where | What |
|---|---|---|
| The instructions | `chat-note.ts` (revision 11) and the first prompt (`newWorkerPrompt`) | End every turn with one post: the outcome first, what was checked, what is missing, what still runs, one next step. |
| The guard | kortixd `harness/pi/extensions/chat-post.ts`, only for a session with a chat note | A turn that ends with no post, or worked on after its last post and holds a result, goes back once, in the same turn, with a hidden note. A turn a platform notice started may stay silent. |
| The safety net | `settleTurnReply` in `messages.ts` | A turn that ended well with no post, for a prompt that owes an answer: its last text, once (`source: 'auto'`). Never when the turn posted. `REPORT_SOURCES` lists the prompts that owe none. `bot_message_posted` with `via: auto` counts how often this runs. |

A turn that failed or was stopped has no answer: its thread gets a notice (`settleThreadWorkerTurn`; a computer
stop: `noteStoppedTurns`, "Stopped before it finished. Reply to go on."), once per turn.

Generative UI is an ```openui block in the post's text, so there is no new field and every client that renders
markdown shows it. `genuiPostProblem` (`post-genui.ts`) refuses a block that does not render as written with
`400 bot_invalid` and the reason, because the renderer drops what it cannot read without a word. Previews,
history, quotes, Copy and the text a next worker reads turn a block into words (`genuiToMarkdown`, `postWords`).
On the web a block stands on the page between the bubbles of its post (`postParts`), never inside one.

#### Artifacts on replies

A reply hands over the deliverable itself, never a report about it. `BotMessage.artifacts` is
`[{ artifact_id, url }]`, oldest first; `url` is `/workspaces/<project_id>/artifacts/<artifact_id>`. The column
`agent_chat_messages.artifacts` stores `[{ artifact_id }]` only (migration
`20261215144146446_agent_chat_message_artifacts.sql`); the API builds `url` from the chat's workspace on read.

- Named: `kortix board post --artifact <id|url>` (`PostChatMessageBody.artifacts`, at most 10). Each must be an
  artifact of the chat's workspace that the posting session may view (`mayView` with the session's own artifact
  access, `artifactReaderOf`). An unknown id, another workspace's artifact, one the session may not view, and a
  session without `project.artifact.read` or Drive all answer the same `400 bot_invalid`.
- Attached by itself (`replyArtifacts`, in `postAgentMessage` and `settleTurnReply`), so a forgotten
  `--artifact` still reaches the person: the workspace's artifacts whose link is in the reply text (text order),
  then the ones the replying session created (`created_by_session_id`, oldest first). Only those no earlier
  message of the chat carries, at most 10 per message, one query each.
- The worker note says: only what they asked for, in its final form: never sources, zips, notes, or review and
  handoff files.

#### Background sessions

- The 1:1 note tells the worker to post "Starting it.", start one titled background session per
  deliverable, post each result at once, and link a
  finished session it started as `[<title>](<web address>/workspaces/<project_id>/sessions/<session_id>)`.

### 3.4 The person reads

- `GET /bots/:botId/messages[?thread_root_id=<root>]` pages the stored conversation, or one thread.
- `POST /bots/:botId/chat?threads=1` opens the chat without creating a session. It returns `chat_id` and
  `workers` `[{ run_id, session_id, thread_root_id, status }]`, running first. Without `threads=1` the route
  keeps the old behavior (one chat session, created or replaced): old mobile builds and CLIs keep working.
- Web: one conversation in time order (`chatTimeline`). There is no thread panel. A post that does not stand
  right under its question names it, and a click scrolls there; Reply continues that thread from the one
  composer; a worker's question or approval card stands at the end of the chat. A running worker shows as one
  line with what it does (`useBotThreadLiveReply`, `activity` only); its text stays in its session, which "View
  work" opens. `?thread=<root>` scrolls to that thread's newest message. Mobile shows the same stored messages
  and posts through the same route.
- Web: an answer shows while the worker writes it. kortixd reads the text of the `kortix board post` call as the
  model writes it and publishes `kortix.chat.draft` on the session's event stream (`harness/pi/chat-draft.ts`).
  The chat reads the stream of at most 2 sessions (`liveSessions`), draws the draft where the post will land,
  and the stored message takes over its row (`useBotChatDrafts`, `adopted`). A worker whose computer is older
  than this, or a post whose text comes from a file, sends no draft. Text is written out at a steady pace however
  it arrives, so a burst from the model or a post that lands whole never drops in at once (`useWrittenText`).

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
- **Open:** a mobile client sends no `continue_thread`, so its quick messages each start a thread; notices are
  English only; the threaded composer takes Drive files but not device uploads, and has no "Remind me".

## 8. Channels on the Board (removed 2026-12-16)

The topic channels of `kortix_v2_ux` (sidebar section, `/workspaces/:id/channels/:channelId`, `/board/channels*`)
are removed. Do not build them again under this flag. The tables `agent_chat_channels` and `agent_chat_members`
and the stored messages stay, and the published `@kortix/sdk` names stay `@deprecated`; their calls answer `404`.
A chat row with `kind = 'channel'` has no agent and no person, so every reader skips it: what it had queued or
running at the deploy posts no answer.
