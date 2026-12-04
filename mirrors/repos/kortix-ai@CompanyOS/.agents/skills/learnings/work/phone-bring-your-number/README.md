---
title: Phone, bring your own number
status: parked, intent only (Marko, 2026-12-03): not built
owner: Marko
updated: 2026-12-03
---

# Phone, bring your own number

## The intent

Marko, 2026-12-03, on connecting a number a workspace already has to
`kortix_phone`: "for the future we will do this leave it out now".

## What exists

- A number in the workspace's own Telnyx account: Add number with an API key
  (`api_key` on the phone route, `apps/api/src/projects/routes/channel-phone.ts`).
- A personal phone forwarded at its carrier to a Kortix number: calls only.

## What the intent asks for

A "Bring my number" option in Add number: port a US number from any carrier
(AT&T, Verizon, T-Mobile, Google Voice, Twilio) into Kortix's Telnyx account,
so it works like a managed number, billed 1:1 from credits.

## Open questions

- D1. Porting needs the account holder's name, service address, account
  number, PIN and a recent bill. Who enters it, and where is it stored?
- D2. US ports take about 1–10 business days. What does the number show
  while the port runs, and who hears about a rejected port?
- D3. Texting needs an approved US texting registration for a ported number
  too. Does a port wait for it?
- D4. Is Twilio as a second own-key provider in scope, or only porting?
