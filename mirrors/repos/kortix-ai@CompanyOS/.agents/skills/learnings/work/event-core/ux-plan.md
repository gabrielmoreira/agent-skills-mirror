# Event-first triggers UX (branch `event-ux`)

Decided with Marko on 2026-12-03, after #13392 put every trigger source on one event log.

## Problem

The "New trigger" dialog offers six "When" kinds (Event, Schedule, Webhook,
Connector event, Change request, App), each with its own form. Under the hood
they are one thing: an event in the log and a handler that reacts to it. Two
kinds (`app`, `change_request`) are narrow copies of an Event trigger on
`app.<slug>.*` and `change_request.merged`. People must learn six forms to
understand one idea.

## Model

Everything is an event. Events differ only in their emitter:

| Emitter | Events | Created by the person? |
|---|---|---|
| Kortix | `change_request.merged`, `session.*`, channel messages, `handler.failed` | no |
| Apps and agents | `app.<slug>.<name>`, custom (`lead.created`) | no |
| Clock | `schedule.fired` | yes: a schedule |
| Connector | `connector.<app>.<type>` | yes: a connector subscription |
| Webhook | `webhook.received` | yes: an inbound URL |

## Decisions

1. **One "When".** A trigger is always `When <event> → Do`. The composer has one
   event field. Its first rows create an emitter ("Every Monday 09:00",
   "New webhook URL", "Connect Gmail → New email"); then the event types seen
   in the workspace with counts; then free text (`lead.*`). Each row shows its
   origin as a small label, never as a group or a kind.
2. **No Sources tab.** A trigger's detail shows its emitter's health (clock:
   next run; webhook: last call; connector: last event, login state).
3. **`app` and `change_request` trigger kinds are removed** from the composer,
   the CLI, the docs and the skills. Nothing is migrated: stored rows and
   kortix.yaml entries of those types keep running as they are. The App-only
   features move onto Event triggers on `app.<slug>.…` instead
   (`apps/api/src/projects/lib/app-trigger-rows.ts`): the silence alert
   (`expect_event_within`), the crash alert, test events and the App event
   rate. A `*` never hears Kortix's own report about an App
   (`app.<slug>.crashed|silent|recovered`); a trigger naming the exact type
   does. The CLI writes the Event form for `--type app`, `--on app` and
   `--on cr-merged`.
   Payload rule: on an Event trigger an App's event reads as the App sent it
   (`event.data` = what it posted, `event.name`, `event.emitted_at`,
   `app.slug`), and a merge's data is also under `change_request`, so prompts
   written for the old kinds work unchanged.
4. **Do** stays: run an agent (new session, a keyed session or a pinned one) or
   call an App. `call` to any URL and `person` are phase 4 of
   `architecture.md`, not this branch.
5. The section keeps the name "Triggers"; tabs stay Triggers | Events.

## Scope

- API: generalize the App features to Event triggers (above); runtime log
  sources take `filter` and `expect_event_within`. `@kortix/sdk` keeps the old
  union members `@deprecated` (no break) and adds `UpdateProjectTriggerInput.type`.
- UI: the composer (one When, emitter rows, origin labels, preview), the
  trigger list and tile (`<event or schedule> → <do>`), the detail sheet
  (emitter health), edit of every existing trigger.
- CLI: `kortix triggers add --on <event>` and `--every/--cron/--at`,
  `--webhook`, `--connector`; `--type app|change_request` still accepted with
  a notice naming the Event form.
- Docs and skills: `kortix-system`, `kortix-events`, `developers.mdx`.
- Mobile, TUI and white-label read the API's types: they must render a folded
  trigger as an Event trigger.

## Verification

- DB suites for the fold (old rows fire with the same payload and fire key).
- Flows: triggers, Apps, change requests, agent-principals.
- agent-browser on the local stack: create each origin through the one field,
  edit an old App and change request trigger, both themes, 720 × 480.
- Live e2e (scratchpad `e2e-all.ts`) on real Platinum sandboxes.
