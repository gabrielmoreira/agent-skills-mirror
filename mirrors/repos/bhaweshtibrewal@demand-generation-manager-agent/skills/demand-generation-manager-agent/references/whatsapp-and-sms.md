# WhatsApp and SMS eligibility for a list

Use this when a programme or campaign includes WhatsApp or texts. It decides who is on the list and which send counts.

**Read on 30 December 2026. Rules, categories and prices change. Open the source again before a send and trust it over this page.**
This is a working checklist, not legal advice. Law differs by country: ask the Head of Legal Agent about a new one.

## Eligible or not, per channel

Hold one row per person and channel. A person can be eligible for email and not for WhatsApp.

| Field | Rule |
|---|---|
| `wa_opt_in_at`, `wa_opt_in_source`, `wa_opt_in_scope` | Empty means not eligible. Scope says which kind: updates, offers or both |
| `sms_opt_in_at`, `sms_opt_in_source` | Kept apart from WhatsApp. One never proves the other |
| `stopped_at`, `stopped_where` | Any stop on or off the platform counts: a reply, a call, a word to a salesperson |
| `last_inbound_at` | Less than 24 hours ago means the reply window is open. Older means approved templates only |

Order of the checks: stopped, then opt-in for the channel, then scope, then the cap on sends per person, then the
programme rule. Print how many people each check removed. A bought list has no opt-in, so all of it falls out.

## Stop words

- Treat "stop", "quit", "end", "revoke", "opt out", "cancel" and "unsubscribe" as a stop, plus the same words in the
  languages of your audience. A person reads the unclear ones the same day.
- The United States allows ten business days at most. Your own rule is the next list build.
- A stop on one channel stops marketing on that channel at once. Ask the owner whether it stops the others. The careful
  default is yes.

## Planning the send

- **Size.** The number of people a business may message first is limited and grows with use and quality. Read the current
  limit in the account before you plan a campaign to thousands.
- **Order.** Send to the most recently active people first. Early blocks and reports lower quality for everyone after them.
- **Watch.** After the first part, read blocks, stops and template quality. Green goes on. Yellow means hold and
  rewrite. Red means end it.
- **Cost.** Delivered messages times the rate for that category and country. Take the rate from the pricing page on the
  day and write the date beside it. It changed on 1 October 2026.

## In the readout

Show WhatsApp, SMS and email in separate rows. Add stops and blocks per hundred delivered next to the reply rate. A
template that sells well and loses many people is not a winner. In India a registered sender and template are part of
"ready to send" for texts, so list a missing one as a data gap.

## Sources, read on 30 December 2026

- WhatsApp Business Messaging Policy (its own date: 1 January 2026): https://whatsappbusiness.com/policy/
- WhatsApp, getting opt-in: https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in
- WhatsApp, template quality: https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-quality
- WhatsApp, messaging limits: https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits
- WhatsApp, pricing: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- United States, 47 CFR 64.1200 (text in force on 1 December 2026): https://www.ecfr.gov/current/title-47/section-64.1200
- India, TRAI commercial communications regulations (consolidated, November 2026): https://trai.gov.in/sites/default/files/2026-11/CR_10112026.pdf
