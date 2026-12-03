---
title: Everything is a connector
status: parked, intent only (Marko, 2026-12-03): not built
owner: Marko
updated: 2026-12-03
---

# Everything is a connector

## The intent

Marko, 2026-12-03, after Kortix Vault shipped as a connector: "even secrets,
sbx templates, all things that are config ... imagine everything is basically
connector ... that's the entire system, everything central enforced that way."

One mechanism for every capability and every piece of configuration an agent
or a person can touch, so access, approvals and audit are enforced in one
place instead of per subsystem.

## What a connector already gives

Per-agent grants, Allow / Ask / Block rules per tool, held approvals, the
audit log, `caller_only` outputs, and one call path (`POST
/v1/connectors/projects/{id}/call`) that the CLI, MCP clients and the web
share. Kortix Vault (PR #13514) is the reference: an in-process MCP server
(`apps/api/src/connectors/kortix-agent/`), per-caller state, every agent may
call it without a grant.

## Already connectors

Slack, Teams, Telegram, Discord, Email (`native:<platform>`), Computer
(`native:computer`), Kortix Vault.

## Candidates, ranked (assistant's read, 2026-12-02)

1. The Kortix platform API itself: sessions, triggers, apps, drives, members.
   Per-tool rules give "may this agent create a trigger" and "ship waits for a
   person". Overlaps `work/my-kortix-account-actions`.
2. Browser (per-agent browser with its own cookies; per-site rules).
3. Phone (`kortix_phone`, PR #13503).
4. Image generation (`image_gen`).

## Marko's wider version: configuration too

Secrets, sandbox templates, everything that is config. Open questions before
any design:

- D1: Is the goal one enforcement point (policy, approval, audit) or one
  surface (everything called as a tool)? They lead to different designs.
- D2: Secrets are read by programs at boot and swapped at egress; as a
  connector, which part moves: the write path (create/rotate as tool calls
  under rules) or also the read path?
- D3: Config today is kortix.yaml in git (change requests, history). Does a
  config connector write kortix.yaml, or replace it?
- D4: Hot paths (the LLM gateway per model step) stay outside: where exactly
  is the line?

## How to pick it up

Answer D1 first. Then prototype one config surface (secrets write path is the
smallest) as a connector next to the existing route, and compare rules,
approvals and audit coverage before moving anything.
