---
title: Agentic payments
status: v1 in draft PR #13618 (flag agent_payments, wip); build-out parked, research done 2026-12-03
owner: Marko
updated: 2026-12-03
---

# Agentic payments

## The intent

Marko, 2026-12-03: "kortix agent payments connector … integrate with Ramp,
Mercury API, perhaps Plaid … throwaway debit cards … and/or a v1 simpler
version where you store a credit/debit card … limits … the human who creates
it is informed of the early WIP nature … x402 etc. will be relevant … used in
combo with phone number / Kortix Vault 2FA, so the full action space is given."

Agents get a payment identity, next to their logins (Kortix Vault) and their
phone number (Kortix Phone).

## v1: a card sent to a coworker (what the branch builds)

`kortix_payments` (Kortix Agentic Payments), a service of the in-process
agent-identity MCP server (`apps/api/src/connectors/kortix-agent/payments.ts`),
flag `agent_payments`, off by default, marked work in progress.

- One account is one wallet, like a Kortix Vault account since #13626: a
  person adds a wallet (private to them), adds the card (number, expiry, CVC,
  cardholder, billing address, email, phone) and a free-text note (what it is
  for, how much the agent may spend, whom to ask), then shares the wallet
  with the agents that may pay with it. The install creates no wallet and no
  account shared with everyone, so a card reaches only agents someone chose.
- The agent reads its cards with `list_cards` (last four digits and the note)
  and the whole card with `get_card` (in `caller_only`) at checkout.
- Kortix enforces no limit and keeps no ledger (Marko, 2026-12-03: "keep it
  even simpler … the plain text card as if you sent it to a coworker"). The
  note is the instruction; the connector audit log records every read; the
  workspace's Allow / Ask / Block rules can gate `get_card`.
- Decided by Marko 2026-12-03 against the PCI finding below: store the CVC.
  The person must accept the work-in-progress notice (`acknowledge_risk`).

Known limits of v1, stated in the notice:

1. PCI DSS: PCI SSC FAQ 1574 forbids a service provider, password vaults
   included, from storing a CVC after authorization; consent does not change
   it. A stored PAN puts Kortix in PCI scope as a service provider.
2. The card number reaches the model: `kortix connectors call` prints
   `caller_only` to stdout, so it lands in the session transcript (the same
   open item as Kortix Vault passwords). Fix: the CLI writes `caller_only` to
   a 0600 file and prints its path; the agent fills the form with
   `agent-browser fill … "$(jq -r .card_number <file>)"`. Needs a sandbox
   image release, because the CLI is baked into the image.
3. Nothing limits spending but the note and the card itself. Issuer cards
   (below) make a limit real.

## Build-out: what the market offers (verified 2026-12-03, primary docs)

| Option | What it gives | PAN to our server? | Fit |
|---|---|---|---|
| Ramp Developer API | Virtual cards via funds (`POST /developer/v1/funds`) or the vault (`POST /developer/v1/cards/vault` on `vault-api.ramp.com`, scopes `cards:read_vault` + `limits:write`) with limit, interval `TOTAL`, merchant/category locks, `lock_date`; "Agentic Payments" (Agent Cards, Stripe MPP, x402 early access). Sandbox `demo-api.ramp.com`. | Vault: yes, after Ramp reviews PCI handling (sandbox open). Embedded cards: iframe, no. | Best first issuer for companies on Ramp |
| Mercury API | `POST /cards` virtual cards with `spendLimit` and `cardConfiguration.singleUse`; `GET /cards/{id}/reveal` on `vault-api.mercury.com` for agent cards only; send money (ACH, wire, RTP) with approval-gated requests. Sandbox `api-sandbox.mercury.com`. | Agent cards: yes | Good second issuer; also bank transfers to payees |
| Stripe Issuing for agents | Single- or n-use cards (`lifecycle_controls.cancel_after.payment_count`), Shared Payment Tokens (MPP / UCP checkout), Link Agent Wallet (customer approves each purchase, one-time credential). Application needed. | Yes via `expand[]=number,cvc`, or Issuing Elements | Best if Kortix becomes the issuer of record |
| Lithic | Card program, agent tokens per approved purchase with a single-use-card fallback | Prod only with verified PCI compliance; else embed | Too heavy for now |
| Privacy.com | Single-use / merchant-locked cards, PAN in the API response, has an MCP server | Yes | Single account holder only; no partner OAuth |
| Brex | Vendor cards with spend controls; `GET /v2/cards/{id}/pan` | Yes | Same shape as Ramp |
| Plaid | No cards. Transfer (ACH/RTP/FedNow, US-only, not for marketplaces), Auth (account + routing), Balance; Agent Detection is for banks | n/a | Not a payment rail for agents; use only for "connect the funding account" |
| x402 v2 | HTTP 402 machine payments: `PAYMENT-REQUIRED` → `PAYMENT-SIGNATURE` → `PAYMENT-RESPONSE` (base64 JSON), scheme `exact`, CAIP-2 network (`eip155:8453` Base), USDC; facilitator `/verify` + `/settle` (Coinbase CDP: 1,000 free per month). Client `@x402/fetch` + `@x402/evm` signs with a wallet key. Repo `x402-foundation/x402`. | n/a (crypto) | Next source: an agent pays APIs per request; no PCI |

## How to pick it up

1. Source types in the same wallet: `card` (v1), `issuer` (Ramp, Mercury:
   the person connects their API key; `pay` mints a single-use card locked to
   the amount and merchant, fetched once, never stored), `x402` (a wallet key
   in the workspace's encrypted state, `pay_x402 {url, max_amount}` that does
   the 402 round trip in the API, never in the sandbox).
2. Fix the transcript leak (limit 2) for Vault and Payments together.
3. If people want it: a payment record (the agent reports amount, site, order
   number) and events into the event log, so a trigger can notify the owner.
   Built once on the branch (limits + ledger) and removed for simplicity;
   see the first commit of PR #13618.
5. Kortix as the card issuer (Stripe Issuing) is a business decision: it ends
   the PCI question for stored cards and is the cleanest product.
