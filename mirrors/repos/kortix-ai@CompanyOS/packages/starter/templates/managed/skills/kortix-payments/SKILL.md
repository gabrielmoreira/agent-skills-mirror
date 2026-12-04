---
name: kortix-payments
description: "Pay for things with the payment cards people gave you: Kortix Agentic Payments holds your cards (number, expiry, CVC, cardholder, billing address), each with a note from the person on what it is for and how much you may spend. Load when a task needs you to buy, subscribe, top up credits, register a domain or pay any checkout, invoice or paywall with a card, or when you need to know which card you may use."
metadata:
  kortix-feature-flag: agent_payments
---

<skill name="kortix-payments">

<overview>
**Kortix Agentic Payments** holds the payment cards a person gave you, the
way they would send a card to a coworker: the card details and a note in
their words (what it is for, how much you may spend, whom to ask). Kortix
enforces nothing on the card. The note is your instruction: follow it.

Each wallet is one account of the Kortix Agentic Payments connector. A person
makes a wallet, adds its card and shares the wallet with the agents that may
pay with it; you reach only the wallets shared with you. With one wallet,
every call uses it. With several, pass `--account "<wallet label>"` on every
call; `kortix connectors accounts kortix-payments` names them. When no wallet
is shared with you, or the note does not cover what the task needs, ask a
person.

It is work in progress. The workspace's rules for this connector decide
whether reading a card needs a person's approval (Allow, Ask, Block). When a
call answers with an approval link, give the link to a person and stop;
Kortix resumes you after the decision.

The slug is `kortix-payments`; `kortix connectors ls` shows it. If it is
missing: `kortix connectors catalog install kortix:kortix_payments`.
</overview>

<pay>
1. `kortix connectors call kortix-payments list_cards` shows your cards with
   their notes. Read the note before you buy.
2. Get to the checkout page and check the total against the note.
3. Right before you enter the card:
   `kortix connectors call kortix-payments get_card '{"card":"<label or last 4>"}'`
   (leave `card` out when you have one card).
4. Type `caller_only.card_number`, `caller_only.expiry` (or `exp_month` and
   `exp_year`), `caller_only.cvc`, `caller_only.name` and, when the form asks,
   `caller_only.billing_address`, `email` and `phone` into the payment form.
   Submit it once.
5. Tell the person what you bought, where, for how much, and the order number.
</pay>

<rules>
- Pay only for what your task needs and what the card's note allows. When the
  price is above what the note allows, or the note says to ask, ask first.
- Never write a card number, expiry, CVC or billing address into a message, a
  file you keep, a commit, memory or a log. Type them only into the checkout
  form.
- Do not split a payment to fit a limit in the note.
- Do not add, change or remove cards: that is the person's job (`add_card`,
  `update_card`, `remove_card` usually need their approval).
</rules>

</skill>
