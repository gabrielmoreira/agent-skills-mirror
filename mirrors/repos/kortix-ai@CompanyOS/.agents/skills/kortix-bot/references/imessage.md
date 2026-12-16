# Kortix Bot over iMessage (v1, built, behind `kortix_v2_ux`)

Status: v1 is built. Bots have one flag, `kortix_v2_ux`; iMessage has no flag of its
own. iMessage is on for a workspace when `kortix_v2_ux` is on for it AND the server
has an iMessage provider configured (`imessageConfigured()`, section 5.7). Only the
`local` provider is tested; the hosted adapter (`provider-linq.ts`) follows the
provider's public docs and is UNVERIFIED until a provider trial. Section 9 lists
what v1 leaves out.

## 1. Problem

A person can talk to a Bot only in the Kortix app (and in a workspace channel the Bot
joined). People live in Messages on their phone. They want to text a Bot the way they
text a coworker: "anything waiting on me?", "looks good, merge it", a photo of a
whiteboard. Opening the app for a one-line question is the friction this removes.

Goal: a person pairs their phone number with a Bot in under 30 s, then every text they
send to the Kortix iMessage line lands in that Bot's one shared chat as them, and the
Bot's reply comes back as an iMessage.

Out of scope for v1:

- iMessage group chats (provider support is uneven, section 3).
- One line per workspace or per Bot (section 10, option B).
- Voice notes and FaceTime.
- Starting a Bot or a workspace from Messages.
- SMS. A text whose service is not iMessage is dropped (section 6).

## 2. Constraints that shape everything

1. **Apple has no iMessage API.** The only official business channel is Apple
   Messages for Business. It goes through an Apple-approved Messaging Service
   Provider (MSP), it is a branded business chat and not a phone number, and Apple
   states it does not approve a deployment that uses virtual agents only. It is not
   usable for a Bot today.
2. **Hosted iMessage providers are the realistic path.** They run real Apple
   accounts on Macs and expose a REST API with signed webhooks. Candidates: Linq,
   Photon, Sendblue, LoopMessage. Public list prices are roughly 100 to 260 USD per
   line per month. Plans and prices change often; confirm before signing.
3. **The line can be blocked by Apple without warning.** There are no published
   rules or appeals. In 2024 Apple blocked iMessage on Macs that a third-party
   bridge used. The provider carries this risk, not Kortix, but the product must
   degrade cleanly (section 8).
4. **A text from an iPhone to a Telnyx number is SMS, never iMessage.** The
   existing phone channel (`apps/api/src/channels/phone/`) cannot deliver blue
   bubbles. iMessage is a second provider, not a setting on the Telnyx number.
5. **The provider is a data subprocessor.** Every message body and attachment
   passes through it. Check the region it stores data in against the EU data
   boundary work (`.agents/skills/learnings/work/eu-data-boundary/`) before launch.

## 3. Provider choice

Run a 2-week trial of one provider, then decide. Pick on these, in order:

| Requirement | Why | Must have |
|---|---|---|
| Signed inbound webhooks (HMAC) | We trust nothing unsigned | yes |
| Send text, images, files | Bot replies carry files | yes |
| Inbound attachments with a fetchable URL | Photos of a whiteboard | yes |
| Typing indicator in a 1:1 chat | A Bot turn takes seconds to minutes | yes |
| Delivered / read receipts | Section 8 needs failure signals | yes |
| SMS fallback when the recipient has no iMessage | Android numbers | should |
| Contact card (name + photo) for the line | Section 5.4 | should |
| Tapback reactions in and out | Ack without a message | nice |
| Group chats | Out of scope for v1 | no |
| Data region and a DPA | Constraint 5 | yes |

Lean: Linq or Photon (agent-focused, webhooks, typing). Linq publishes no prices;
ask for a quote. Name the chosen provider in this file when the trial ends.

## 4. User flow

### 4.1 Pair a phone (Bot settings → iMessage)

The Bot settings modal (`packages/ui/src/workspace/bots/bot-settings-modal.tsx`) has
an **iMessage** pane (`bot-settings-imessage.tsx`). It shows when the handles read
says `available: true` (the server has a provider) and the Bot is not archived; the
Bots area itself renders only under `kortix_v2_ux`. A person with only `use` gets the gear, and it opens this
pane. The pane shows:

1. **Open Messages**: the link `sms:<line>&body=<pairing text>`. On a Mac or iPhone
   it opens Messages with the line and the text filled in.
2. **Show QR code**: the same link as a QR code (`qr_url` = `sms_url` in v1).
3. The expiry of the code (15 min after it was issued).
4. The current person's paired numbers for this Bot, each with **Remove**.

The pairing text is `Connect to <Bot name>: <code>`. The code is 6 characters from
`ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no 0/O, 1/I/L). Only the code is parsed: the
whole message must match `connect to <name>: <code>` (case-insensitive), or, from an
unknown number only, be exactly the 6 characters. The person must press send.

### 4.2 After pairing

The line answers `Connected. You're talking to <Bot name>. Text "switch" to pick
another Bot, "stop" to disconnect.` The pane polls the paired numbers every 2 s while
open, so the number appears without a reload.

### 4.3 Talking

- A text from a paired number is a prompt in the Bot's one shared chat, sent as the
  paired person (`bindTurnIdentity: true`), with the lifecycle source `imessage`.
  Other members see it in the chat under the person's name.
- Up to 4 attachments, 8 MiB in all, are copied into the session's attachment store
  before the prompt. A dropped attachment adds a note to the prompt text.
- When the Bot chat's turn ends, the phone gets the turn's final text: plain text,
  split above 2,000 characters into at most 3 messages, the last one ending with a
  link to the Bot page.
- The line shows typing from intake to the answer (no refresh loop; the provider
  expires it).

### 4.4 Commands (whole message, trimmed, case-insensitive)

- `switch`: lists the Bots of the same workspace this person may use (max 9, by
  name). A digit `1`–`9` within 10 min after that list moves the number to that Bot.
  Outside the window a digit is an ordinary prompt.
- `stop`: deletes the pairing and revokes the identity link. A later text gets
  `This number isn't connected. Open a Bot's settings in Kortix to connect.`
- `help`: the 3 commands.

## 5. Design

### 5.1 One shared line, routed by sender

v1 runs one Kortix line for all workspaces:

```
(line, sender handle) → bot_handles row → (Kortix user, Bot)
```

A handle is an E.164 number or a lowercased Apple ID email
(`normalizeImessageHandle`, `apps/api/src/shared/imessage-pairing.ts`). One handle
talks to one Bot at a time; `switch` moves it.

### 5.2 Data model (migration `20261203201534235_bot_imessage`)

All three tables have RLS on and no policy: only the API reads them.

1. **Identity: `kortix.chat_user_identities`** (`channels/core/identity.ts`),
   `platform='imessage'`, `platform_team_id=<line id>`,
   `platform_user_id=<handle>`. A live link never moves to another Kortix user.
2. **`kortix.bot_handles`**: primary key `(platform, line_id, handle)`, `bot_id`
   (FK, cascade), `user_id`, `last_message_at`, the pending answer
   (`pending_prompt_key`, `pending_session_id`, `pending_since`) and
   `switch_offered_at`.
3. **`kortix.bot_pairing_codes`**: `code_hash` (sha256 of the uppercase code,
   primary key), `bot_id` (FK, cascade), `user_id`, `expires_at`, `used_at`. At
   most 3 live codes per `(bot_id, user_id)`; a new one expires the oldest.
4. **`kortix.bot_handle_throttle`**: per-handle counters in the database, so all
   API replicas share them. Kinds: `pair_fail`, `unknown_reply`.

Inbound dedup has no table: the webhook enqueues one job per message on queue
`imessage.inbound` with job key `<line id>:<provider message id>`, and
`enqueueJob` ignores a second insert of the same key.

### 5.3 Files

`apps/api/src/channels/imessage/`:

| File | Does |
|---|---|
| `provider.ts` | the provider interface, `imessageProvider()`, the HMAC check, `imessageSenderTrusted` |
| `provider-linq.ts` | the hosted adapter (UNVERIFIED shapes) |
| `provider-local.ts` | the dev-only fake: signed webhooks in, sends recorded (and appended to `IMESSAGE_LOCAL_OUTBOX_FILE`) |
| `routes.ts` | `POST /v1/webhooks/imessage` |
| `inbound.ts` | one inbound text, as a durable job |
| `outbound.ts` | durable sends (`imessage.outbound`), the turn-end relay, the stale-prompt answer |
| `store.ts` | the rows above |
| `commands.ts`, `copy.ts`, `render.ts` | commands, every text the line sends, Markdown to plain text |
| `cleanup.ts` | retention of codes and throttle rows |

The Bot side is `apps/api/src/projects/lib/bots/imessage.ts` (the gate, the prompt,
the three Bot routes), reached by the channel through `projects/surface.ts`.

### 5.4 Inbound path

`POST /v1/webhooks/imessage` (exempt from the request deadline, binds as platform):

1. `404` when no provider is configured; `413` above 1 MiB; `401` on a bad HMAC.
2. Receipts, typing and other events: `200 {ok: true, ignored: true}`.
3. A message whose service is not `imessage`, or that went to another line:
   `200 {ok: true, ignored: true}`.
4. Enqueue the job (ordered per sender); a replay answers `{ok: true, duplicate: true}`.

The job (`handleImessageInbound`), in order:

1. Drop a non-iMessage message (again, for jobs queued before step 3) and a sender
   that is no number or email. No reply.
2. A pairing text → section 5.5.
3. An unknown handle → "isn't connected", at most once per hour per handle.
4. A line command → section 4.4.
5. `imessageBotGate`: `kortix_v2_ux` on for the Bot's workspace and an iMessage
   provider configured, Bot not archived, the person may start sessions and has
   `use`. Flag off or no provider → "iMessage is unavailable right now." and the
   pairing stays. Anything else → the pairing is deleted and the
   number hears "isn't connected".
6. Download attachments, then `promptBotChatFromImessage`: the same steps as the web
   composer, then the prompt row (`client_message_id = imessage:<message id>`), and
   the handle's pending answer = that row's idempotency key.

### 5.5 Pairing

1. `POST /bots/{botId}/imessage/pairing` (a person with `use`; a session token is
   refused) issues a code under a per-(Bot, person) advisory lock.
2. Inbound pairing text:
   1. A retried job of the text that already used the code answers "Connected"
      again with the same reply key (sent once) and counts nothing.
   2. The attempt is counted before the code is tried, in one upsert on
      `bot_handle_throttle`. Five attempts in 10 min: the fifth that fails answers
      "Too many wrong codes. Try again in an hour." and blocks pairing from that
      handle for 1 h. Every later attempt in the block is dropped silently. A burst
      of concurrent texts gets at most 5 tries.
   3. In one transaction: claim the code (`UPDATE … WHERE used_at IS NULL AND
      expires_at > now() RETURNING`), run the gate, link the identity, upsert the
      `bot_handles` row. A failure rolls the claim back, and the job's retry tries
      again. A handle with no pairing row first revokes any live link: it is left
      over from a pairing whose Bot or workspace was deleted.
   4. A link to another Kortix user is refused: "This number is connected to
      another Kortix account."

### 5.6 Outbound path

- **Turn end** (`channels/core/turn-answer.ts`): `publishTurnEnd` calls
  `notifyTurnAnswer` for every top-level turn that ended. The box reaper calls it
  with `status: 'error'` when it closes a turn whose end never reached the API.
- **Relay** (`relayImessageTurnAnswer`), per handle waiting on that session:
  - the prompt the turn end promoted, and a prompt still `queued` or `running`,
    wait for a later turn end;
  - a prompt that `failed`, was dead-lettered or is gone → "could not take your
    message";
  - a stopped turn (`aborted`) → nothing, and the wait is cleared;
  - a turn error → "<Bot> hit an error";
  - else the turn's final text.
  Clearing the pending key and queueing every chunk commit in one transaction. A
  failure for one handle is logged and does not skip the others.
- **Stale sweep** (`answerStalePendingPrompts`, job `bot-imessage-cleanup`, every
  minute): a pending prompt at least 1 min old whose row failed, was dead-lettered
  or is gone gets "could not take your message", once.
- Every send is a job on `imessage.outbound`, ordered per handle, 4 attempts.
- A reply in the chat to a web-only turn (no pending handle) is not texted. A phone
  prompt steered into a running web turn gets that turn's answer.

### 5.7 HTTP API and configuration

| Route (`/v1/workspaces/:workspaceId`, twin `/v1/projects/…`) | Access | Response |
|---|---|---|
| `POST /bots/{botId}/imessage/pairing` | `use`, a person | `201 {code, expires_at, sms_url, qr_url, line_handle}`; no provider → `404 imessage_unavailable` |
| `GET /bots/{botId}/imessage/handles` | `use`, a person | `200 {available, handles}`: the caller's own; no provider → `{available: false, handles: []}` |
| `DELETE /bots/{botId}/imessage/handles/{handle}` | the handle's owner, or `configure`; a person | `204`; no provider → `404 imessage_unavailable` |
| `POST /v1/webhooks/imessage` | provider HMAC | section 5.4 |

All three routes sit behind the `kortix_v2_ux` gate (`403 feature_disabled` while it
is off). A session token gets `403 bot_forbidden` on them. Errors are the Bot
errors plus `404 imessage_unavailable`.

Environment (`apps/api/src/config.ts`): `IMESSAGE_PROVIDER` (`linq` or `local`),
`IMESSAGE_API_URL`, `IMESSAGE_PROVIDER_API_KEY`, `IMESSAGE_WEBHOOK_SECRET`,
`IMESSAGE_LINE_ID`, `IMESSAGE_LINE_HANDLE`, `IMESSAGE_LOCAL_OUTBOX_FILE`. Set secrets
with `dotenvx set … -f apps/api/.env`. `imessageConfigured()` needs the secret and
the line handle, plus the API key for `linq`; `local` is refused when
`INTERNAL_KORTIX_ENV=prod`. Unconfigured → iMessage is off in every workspace.

## 6. Security

1. **Identity.** A handle proves nothing by itself. Only a code issued to a
   signed-in person (never a session token) links a handle, and only to that person.
2. **Spoofing.** The webhook trusts only a valid HMAC. Only an iMessage is acted on:
   Apple authenticates its sender, an SMS sender number can be spoofed.
3. **Code guessing.** At most 5 tries per handle per block (section 5.5); codes live
   15 min, at most 3 live per (Bot, person).
4. **Access on every message**, not at pairing time (section 5.4 step 5).
5. **Turn identity.** Every iMessage turn binds to the paired person.
6. **No secrets in texts.** The Bot system prompt says replies may show on a lock
   screen.
7. **Attachments** are copied to Kortix storage; a provider URL never reaches the
   agent.
8. **Logs** carry `hashHandleForLog(handle)`, never a number or a message body.

## 7. Web UI

- **Bot settings → iMessage** (section 4.1), `@kortix/ui` primitives.
- SDK hooks: `useCreateBotImessagePairing`, `useBotImessageHandles`,
  `useRemoveBotImessageHandle` in `packages/sdk/src/react/use-bots.ts`.

## 8. Failure modes

| Failure | Behavior |
|---|---|
| Provider send fails, retryable | the job retries with backoff, 4 attempts |
| Webhook replay | `duplicate: true`, nothing runs twice |
| Inbound job fails mid-pairing | the claim rolls back; the retry pairs |
| Prompt never runs (sandbox cannot start, dead-letter) | the stale sweep answers within ~2 min |
| Turn dies without an end | the reaper's close answers "hit an error" |
| A person presses Stop | nothing is texted |
| Bot or workspace deleted | the pairing row goes with the Bot; the next pairing from that number revokes the leftover link |
| Person loses `use` | next text: unpaired, "isn't connected" |

## 9. Not in v1

Texted inbox items, reply files, questions and approvals over text, the contact
card, a "via iMessage" mark in the chat, a "Not delivered" mark, a `degraded` line
state, SMS fallback, an HTTPS redirect behind the QR code, a typing refresh, a REST
flow for `BOT-2` (`tests/spec/end-to-end.md`), and purging these tables on account
deletion.

## 10. Options considered

- **A. One shared Kortix line, routed by sender (chosen for v1).** One line cost.
- **B. One line per workspace.** Cost grows per workspace; a later paid add-on.
- **C. One line per Bot.** Highest cost.
- **D. Apple Messages for Business.** Not available for agent-only use (section 2).
- **E. Own Mac fleet.** Rejected: Kortix would carry the Apple block risk.

## 11. Testing

- **Unit**: `apps/api/src/shared/imessage-pairing.test.ts`,
  `apps/api/src/channels/imessage/{commands,provider,render}.test.ts`.
- **DB suite**: `apps/api/src/__tests__/integration-bot-imessage.test.ts`
  (`pnpm test -- --db-only integration-bot-imessage`).
- **Manual, before a provider is configured in prod**: a real iPhone pairs by QR, a Mac pairs by
  Open Messages, a photo goes in, typing shows, `switch` and `stop` work.

## 12. Open decisions

1. Provider (after the trial) and its data region (constraint 5).
2. Monthly budget for the line.
3. Whether texted inbox items follow in v2.
