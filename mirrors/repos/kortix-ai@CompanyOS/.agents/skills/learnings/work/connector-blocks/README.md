# Connectors as building blocks (branch `connector-blocks`)

Decided with Marko on 2026-12-03, after the event log (#13392) and event-first
triggers (#13543, #13591, #13616) landed.

## Problem

A workspace that needs a source or a tool Kortix does not ship has no clean
way to add one. Today:

- Event sources are a closed registry: `EventSourceProvider`
  (`apps/api/src/projects/trigger-events/types.ts`) has two built-in
  providers, Composio and MCP polling (`registry.ts`). No workspace can add one.
- An App can emit events, but as `app.<slug>.*`, outside the connector
  catalog; it can serve actions only as an `openapi`/`http` connector; it can
  never receive a connector account's credentials (people paste service
  tokens into App secrets by hand).
- Kortix's own reactions bypass the log: channel delivery
  (`channels/core/conversation.ts` `routeChannelMessage`), prompt delivery,
  the merge notice and goal wake-ups are direct calls, not triggers.

## Model: three primitives

1. **Connector**: holds **accounts** (credentials), offers **actions**, and
   declares the **events** it emits. Kinds: Composio, MCP, OpenAPI/HTTP,
   channel (Slack, Teams, Telegram, Discord, email, phone), Kortix built-ins
   (change requests, goals, sessions), and workspace connectors written as code.
2. **Event log**: unchanged (#13392).
3. **Trigger**: `when <event> → do`. Kortix's own behaviors become
   **built-in triggers** on the same events.

## Decisions

| # | Decision | Chosen |
|---|---|---|
| D1 | What runs a workspace's connector code | An **App** (the one compute primitive, `apps-lambda/README.md`) |
| D2 | How connector code gets credentials | **Kortix passes them per call** and per subscription; the App stores none |
| D3 | How editable built-in triggers are | **Visible, add beside**: listed under "Built-in" with their runs; not deletable; a few safe ones can pause |
| D4 | Order | **1 → 2 first** (open sources, credentials to code); channels (3) after: they carry live chat |

## Event declaration (shared shape)

Every connector declares its events in one shape, aligned with
`KORTIX_EVENT_CATALOG` (`packages/sdk/src/core/rest/projects-client/events.ts`):

```ts
interface ConnectorEventType {
  type: string;        // full type in the log: 'phone.call.incoming', 'connector.pipedrive.deal.won'
  title: string;       // picker label
  description: string; // one sentence
  subject: string;     // subject pattern: 'phone:<number>:<counterpart>'
  data: Record<string, { type: 'string' | 'number' | 'boolean' | 'object' | 'array'; description: string }>;
  recorded?: 'always' | 'when_listened';
}
```

Channels and Kortix built-ins keep their own domain (`phone.*`, `slack.*`,
`goal.*`); third-party and workspace connectors get `connector.<slug>.<type>`.
The phone session exports `PHONE_EVENTS` next to `PHONE_ACTIONS`
(`apps/api/src/connectors/channels.ts`) in this shape; this branch moves the
interface to a shared module and feeds every connector's list to the catalog
and the When picker.

## The connector App contract (phase 1–2)

An App becomes a connector by serving:

- `GET /kortix/connector` → manifest: actions (OpenAPI-like), event types
  (shape above), account fields.
- `POST /kortix/subscribe` `{subscription_id, type, config, account}` →
  `{external_id}`; `POST /kortix/unsubscribe` `{external_id}`. Kortix calls
  them when the first trigger starts listening to a type and when the last stops
  (the existing shared-subscription reconciler, `subscriptions.ts`).
- Events: `POST` to its ingress with the App token →
  `connector.<slug>.<type>`, deduplicated by the App's event id, run through
  `deliverEvents` like Composio.
- Actions: called through the gateway (policies, approvals, audit); the
  account's credential travels per call (D2).

kortix.yaml: `connectors: - slug: pipedrive, provider: app, app: pipedrive-connector`.

## Phases

1. **Open sources**: `provider: app` connectors; an App registers as an
   `EventSourceProvider`; events typed `connector.<slug>.*` in the catalog
   and the When field; connector-declared events (phone first) feed the catalog.
2. **Credentials to code**: accounts passed per call and per subscription; a
   `connector` App template, the `kortix-connectors` skill section, an SDK helper.
3. **Channels as connectors**: a built-in "converse" trigger delivers each
   channel message to its thread's session, in order per thread (event-core
   `architecture.md` phase 2). The phone call setting stays the inline
   built-in handler of `phone.call.incoming` (answered within ~1 s) until run
   lanes support an inline claim.
4. **The rest of Kortix**: merge notice, goal steps, turn-end side effects as
   built-in triggers.

## Open

- Which App manifest fields are required for the catalog vs optional.
- Polling App sources (schedule → `/tick`) vs push only.
- Built-in triggers' storage: synthetic rows vs code-declared list.
