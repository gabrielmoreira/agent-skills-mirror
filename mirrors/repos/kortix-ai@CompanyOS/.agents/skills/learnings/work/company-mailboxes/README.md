---
title: Company mailboxes as Email channel inboxes (Gmail, Microsoft 365, IMAP/SMTP, the IdP)
status: parked (Marko, 2026-12-05): design done, API draft on branch `email-native-mailboxes`, not built
owner: Marko
updated: 2026-12-05
---

# Company mailboxes as Email channel inboxes

## The intent

Marko, 2026-12-05: make the Kortix Email channel provider-agnostic, so a
person connects it in one click to a company mailbox, and ideally Kortix
creates the agent's full account in Google Workspace or Microsoft 365. After
the first design: "native Gmail & Graph with full webhooks … same EMAIL
channel design". Then parked: "we will want a perfect add email account from
IDP with flawless back and forth, but maybe not now".

## What exists

- The Email channel runs on Resend Inboxes only: a managed address on the
  managed domain (paid from credits) or the workspace's own Resend key.
  Each inbox is an account of the `kortix_email` connector
  (`apps/api/src/channels/email/installs.ts`).
- Resend is called from five places: `channels/email/session.ts` (body read,
  "not accepting" reply), `channels/email/billing.ts`,
  `projects/routes/channel-email.ts` (create), `channels/email/routes.ts`
  (webhook), `worker/jobs/email-billing.ts`. The agent's actions are HTTP
  bindings to Resend (`connectors/channels.ts`, `EMAIL_ACTIONS`).
- The channel core does not depend on Resend: an email becomes the event
  `email.message.received` and runs through `routeChannelMessage`.
- The Gmail connector (`connectors/google/gmail.ts`) gives agents Gmail tools
  with Kortix's Google client (`gmail.modify`). Its trigger polls; there is no
  push into a session.

## Target (Marko, 2026-12-05)

"Cleanest possible Google + Microsoft based email accounts", all under
Kortix Email with different providers, and general IMAP/SMTP for every
other mail system. One connector, `kortix_email`; Add inbox offers:

| Option | `provider` | Sign-in | New mail | Sending |
|---|---|---|---|---|
| Kortix address | `resend` (managed) | none | Resend webhook | Resend |
| Google | `gmail` | Google OAuth | Pub/Sub push + `history.list` | Gmail API |
| Microsoft | `microsoft` | Microsoft OAuth | Graph change notifications | Graph |
| Other | `imap` | address + password or app password | IMAP | SMTP |
| Own Resend key (advanced) | `resend` | API key | Resend webhook | Resend |

## The design (decided in the draft)

1. **One channel, four providers.** Each `kortix_email` account gets
   `provider`: `resend` (today), `gmail`, `microsoft` or `imap`. Sessions,
   sender policy, the agent binding, delivery health and the agent's action
   names stay the same.
2. **Connect with OAuth, the git-hosting pattern**
   (`projects/git-hosting.ts`): a pending account, Kortix's OAuth application
   on it, an authorization-code session bound to the browser (cookie
   `kortix_git_oauth`), the one registered callback
   `/v1/connectors/oauth2/callback`, an `oauth2_delegated` credential with
   refresh (`connectors/credentials.ts`). A hook after the callback reads the
   mailbox profile, claims the inbox id (`gmail:<address>`,
   `microsoft:<graph user id>`) and starts push. No new redirect URI at
   Google or Microsoft.
3. **Scopes.** Gmail: identity + `gmail.modify`, the scope the Gmail
   connector was verified with. Microsoft: `openid email profile
   offline_access User.Read Mail.ReadWrite Mail.Send`, client `microsoft` in
   `KORTIX_OAUTH_CLIENTS`, endpoint `common`.
4. **Inbound.** A push only triggers a sync from a stored cursor (Gmail
   `historyId` through `history.list`; Graph `receivedDateTime` on the
   Inbox). The event id is the provider's message id, so a repeated sync
   stores nothing twice. A leader job every minute renews push (Gmail watch
   < 7 days, Graph subscription < 10,080 min) and runs the same sync as the
   safety net, and as the only mode where Pub/Sub is not configured.
5. **Push authenticity.** A push carries no mail, so a forged one can only
   cause an extra sync: Gmail's push URL carries a shared token
   (`GMAIL_PUBSUB_PUSH_TOKEN`), Graph's `clientState` is compared to a stored
   hash.
6. **Loop guard.** A mailbox never starts a session for its own mail, a
   draft, or automatic or bulk mail (`Auto-Submitted` not `no`;
   `Precedence: bulk|junk|list`, RFC 3834).
7. **Agent actions.** Resend calls stay byte-for-byte. A Gmail or Microsoft
   inbox's calls go to an in-process action server (the `kortix_phone`
   pattern, `connectors/phone-host.ts`) with a signed per-call token and a
   base-URL override; a native inbox's Resend key lookup answers null, so a
   missed override fails closed instead of reaching Resend.
   `get_message_attachment` keeps its contract (`download_url` +
   `expires_at`) through a signed API route that streams the file.
8. **Billing.** No rent and no per-email charge: the customer pays Google or
   Microsoft. Sessions cost credits as on every channel.
9. **EU data boundary.** Mail stays in the customer's own tenant; the new
   hosts still need their line in `apps/api/src/accounts/data-boundary.ts`.

## IMAP/SMTP (the `imap` provider)

- **Setup.** The person types the address; Kortix fills the servers from
  Thunderbird's provider database (`autoconfig.thunderbird.net`) or the
  domain's MX, and asks only for the password or an app password. A test
  logs in to IMAP and SMTP before the account is saved.
- **Credential.** Host, port, user and password, encrypted as the account's
  connection credential (like an own Resend key).
- **New mail.** Step 1: the leader job reads INBOX every minute from a cursor
  of `UIDVALIDITY` + the last UID (a changed `UIDVALIDITY` restarts from
  now). Step 2: IMAP IDLE, one open connection per mailbox on the leader (the
  Discord gateway pattern, `worker/jobs/discord-gateway.ts`).
- **Sending.** SMTP submission (587 STARTTLS or 465 TLS, `nodemailer` is
  already an API dependency), then IMAP `APPEND` of the copy to the Sent
  folder (found by the `\Sent` special-use flag): most servers do not file
  SMTP mail themselves.
- **Threads.** IMAP has no thread id: the thread is the first Message-ID of
  `References` (else `In-Reply-To`, else the message's own). Replies set
  `In-Reply-To` and `References`.
- **Security.** Hosts the person typed go through the egress guard (no
  private addresses) and TLS is required.
- **Not for Microsoft 365 or Gmail.** Microsoft 365 turned off password IMAP
  (Graph only). Gmail uses its API (push, real threads); IMAP is for every
  other mail system.

## Provider facts (read in the vendors' docs 2026-12-05)

- Graph: a mail subscription lives at most 10,080 minutes (1,440 with
  resource data). Average latency under 1 minute, at most 3.
- Gmail: renew `users.watch` at least every 7 days. The push body is a
  Pub/Sub message whose `data` is `{emailAddress, historyId}`. At most one
  event per second per user. The topic needs publish rights for
  `gmail-api-push@system.gserviceaccount.com`.

## Setup each provider needs (not done)

- **Google:** per environment, a Pub/Sub topic in the GCP project of the
  Google client, the publish grant above, and a push subscription to
  `https://<api>/v1/webhooks/email/gmail?token=<push token>`. The dev
  client signs in kortix.ai accounts only; customers need the prod project's
  Google verification, the same gate as the Gmail connector.
- **Microsoft:** an Entra app registration (multi-tenant + personal
  accounts, redirect URIs for local, dev, staging and prod, a secret, the
  delegated scopes above). Many tenants let only an admin consent to
  `Mail.ReadWrite`, and block apps from unverified publishers: Microsoft
  publisher verification (Partner Network ID on kortix.com) is needed before
  customers connect without their admin.

## The IdP step (the later "perfect" flow)

Kortix creates the agent's own account in the customer's directory: Google
Admin SDK `users.insert` (a Workspace Marketplace app the admin installs for
the domain) or Graph `POST /users` + `assignLicense` (admin consent link).
The account is then a real member: directory, calendar invites, Drive and
SharePoint shares. "Flawless back and forth": a member without admin rights
sends a link to the admin, the admin consents and lands back in Kortix, and
the inbox appears with its status.

## Open questions

- D1. Connect an existing mailbox first (P1), or go straight to creating the
  agent's account (P2)?
- D2. Licenses: a created Google user takes a paid seat; Microsoft needs a
  free Exchange license in the tenant. Who picks it, and what does Kortix
  show?
- D3. App-only access reaches every mailbox in the tenant (Graph
  `Mail.ReadWrite` application, Google domain-wide delegation). Limit it with
  Exchange RBAC for Applications, and is there a Google equivalent?
- D4. Google Marketplace listing and its review time for the IdP step.
- D5. Microsoft shared mailboxes need no license but cannot be created
  through Graph (believed, not verified).
- D6. Decided 2026-12-05: IMAP/SMTP is the provider for every other mail
  system (section above). Open: a library for IMAP (`imapflow` on Bun, not
  checked), and IDLE in step 1 or step 2.

## The draft

Branch `email-native-mailboxes` (pushed, no pull request), commit
`8f0c2943a0`. Not typechecked or tested.

- `apps/api/src/channels/email/mailbox/types.ts`: the provider-agnostic
  mailbox interface and email shape.
- `apps/api/src/channels/email/mailbox/gmail.ts`, `graph.ts`: read, thread,
  list, search, send, reply (threading headers), attachments, watch or
  subscription, and the inbound sync reads.
- `connectors/mcp-apps.ts`: the `microsoft` client and `MAILBOX_AUTH`;
  `config.ts`: `GMAIL_PUBSUB_TOPIC`, `GMAIL_PUBSUB_PUSH_TOKEN`.

Not written: the connect start and callback hook, sync and the push routes,
the action server and the gateway override, the leader job, Resend call
sites per provider, the web form (`packages/ui/.../email-connect-form.tsx`),
the SDK and CLI, tests and docs.
