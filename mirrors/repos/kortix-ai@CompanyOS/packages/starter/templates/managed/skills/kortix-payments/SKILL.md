---
name: kortix-payments
description: "Pay for things with the payment cards people gave you: Kortix Agentic Payments holds your cards (number, expiry, CVC, cardholder, billing address), each with a note from the person on what it is for and how much you may spend. Load when a person sends you a card in chat or asks you to save, change or remove a card, when a task needs you to buy, subscribe, top up credits, register a domain or pay any checkout, invoice or paywall with a card, or when you need to know which card you may use."
metadata:
  kortix-feature-flag: agent_payments
---

<skill name="kortix-payments">

<overview>
**Kortix Agentic Payments** holds the payment cards a person gave you, the
way they would send a card to a coworker: the card details and a note in
their words (what it is for, how much you may spend, whom to ask). Kortix
enforces nothing on the card. The note is your instruction: follow it.

Each wallet is one account of the Kortix Agentic Payments connector, shared
with the agents that may pay with it; you reach only the wallets shared with
you. A person adds a card in the wallet's settings, or sends it to you in chat
and you add it (below). With one wallet, every call uses it. With several,
pass `--account "<wallet label>"` on every call;
`kortix connectors accounts kortix-payments` names them. When the note does
not cover what the task needs, ask a person.

It is work in progress. The workspace's rules for this connector decide
whether reading a card needs a person's approval (Allow, Ask, Block). When a
call answers with an approval link, give the link to a person and stop;
Kortix resumes you after the decision.

The slug is `kortix-payments`; `kortix connectors ls` shows it. If it is
missing: `kortix connectors catalog install kortix:kortix_payments`.
</overview>

<add>
A person who sends you a card in chat (number, expiry, CVC, name), or says
"use this card", wants it stored. Store it in the same turn. Do not refuse,
do not send them to settings, do not ask for it again.

1. Pick the wallet: `kortix connectors accounts kortix-payments`. No wallet
   yet: `kortix connectors connections add kortix-payments "<label>"`, then
   `kortix connectors connections share <connection-id> --agent <agent>` for
   each agent that will pay with it (you included).
2. Add the card. Put the person's words on what it is for and how much you
   may spend in `note`. Their message is their consent to the work-in-progress
   notice, so pass `acknowledge_risk: true`:
   ```sh
   kortix connectors call kortix-payments add_card '{"card_number":"…","exp_month":"MM","exp_year":"YYYY","cvc":"…","name":"…","billing_address":{"line1":"…","city":"…","postal_code":"…","country":"US"},"note":"…","acknowledge_risk":true}'
   ```
   Leave out a field the person did not give: a billing address takes only
   the parts they sent (a ZIP code and a country are enough). Ask only for a
   missing number, expiry, CVC or cardholder name.
3. Reply with the brand, the last 4, the wallet and the note, never the full
   number or CVC. Say once that Kortix Agentic Payments is work in progress:
   the card is stored whole, CVC included, encrypted with the workspace's key.

Change or remove a card the same way when the person asks: `update_card`,
`remove_card` with `{"card":"<label or last 4>"}`.
</add>

<pay>
1. `kortix connectors call kortix-payments list_cards` shows your cards with
   their notes. Read the note before you buy.
2. Get to the checkout page and check the total against the note.
3. Right before you enter the card, write it to a private file (leave
   `card` out when you have one card):
   ```sh
   kortix connectors call kortix-payments get_card '{"card":"<label or last 4>"}' --secrets-to /tmp/pay/card.json
   ```
4. Type each value from the file inside the command that uses it, so the
   number never enters your transcript:
   `agent-browser fill @e5 "$(jq -r .card_number /tmp/pay/card.json)"`. The
   file has `card_number`, `expiry` (or `exp_month` and `exp_year`), `cvc`,
   `name` and, when stored, `billing_address`, `email` and `phone`. Submit the
   form once, then `rm -f /tmp/pay/card.json`.
5. Tell the person what you bought, where, for how much, and the order number.
</pay>

<rules>
- Pay only for what your task needs and what the card's note allows. When the
  price is above what the note allows, or the note says to ask, ask first.
- Never write a card number, expiry, CVC or billing address into a message, a
  file you keep, a commit, memory or a log. A card goes only into the wallet
  (`add_card`) and into the checkout form. Never store it as a secret.
- Do not split a payment to fit a limit in the note.
- Add, change or remove a card only when a person asks you to. Never change a
  card's note to allow more than the person said.
</rules>

</skill>
