# Google OAuth verification of the Kortix Google connectors

Gmail, Google Calendar, Google Drive, Google Docs and Google Sheets connect
through Kortix's own Google OAuth client (`apps/api/src/connectors/google/`,
`KORTIX_OAUTH_CLIENTS.google`). Google lets that client serve more than test
users only after it verifies the GCP project. The project requests restricted
scopes, so Google also requires a CASA security assessment **every 12
months**. This file is the procedure, the text we submitted, and the
obligations that keep the approval valid.

## Projects and clients

| GCP project | Audience | Clients | Used by |
| --- | --- | --- | --- |
| `kortix-connectors` | External. Goes through verification and CASA | "Kortix prod + staging" (one client, so the demo video shows one client ID; redirects `api.kortix.com` and `staging-api.kortix.com`) | prod, staging |
| `kortix-connectors-dev` | Internal (kortix.ai accounts only). Never verified | "Kortix local", "Kortix dev" | local, dev |
| `kortix` | Sign in with Google only. Branding verified, no data scopes | — | Kortix sign-in. Do not add data scopes here |

Organization: kortix.ai. Console: Google Auth Platform → Branding, Audience,
Data Access, Verification Center (`console.cloud.google.com/auth/...?project=<id>`).

A deployment uses a client only when its `KORTIX_OAUTH_CLIENTS` (the AWS
Secrets Manager blob, `.env.<env>` locally) has a `google` entry. Without it,
Composio's Google toolkits stay in the catalog. Never add the `kortix-connectors`
client to the prod blob before Google approves: users outside the test list
cannot sign in, and an unverified app shows a warning and has a lifetime cap of
100 users.

## Scopes and justifications

Paste these into Data Access → each scope's justification. Change a tool that
needs a new scope only after you add the scope here, to the privacy policy
(`/legal?tab=privacy#google-user-data`) and to the Data Access page. A new
sensitive or restricted scope starts a new verification.

| Scope | Class | Justification |
| --- | --- | --- |
| `openid`, `userinfo.email`, `userinfo.profile` | non-sensitive | Shows which Google account a connection uses ("Connected as"). |
| `gmail.modify` | restricted | A Kortix agent reads, searches, drafts, sends, replies to, forwards, labels, archives and trashes email when the user asks, and a Gmail trigger reads new messages that match the user's filter to start the user's automation. `gmail.readonly` cannot send, label or trash. `gmail.send` and `gmail.compose` cannot read. `gmail.metadata` has no message bodies. `gmail.modify` is the narrowest scope that reads and organizes mail. We do not request `https://mail.google.com/`: delete tools move mail to Trash. |
| `gmail.settings.basic` | restricted | The agent creates, reads and deletes Gmail filters when the user asks (for example "label every invoice from this sender"). Filters need this scope. We do not request `gmail.settings.sharing`. |
| `contacts.readonly` | sensitive | The agent finds a recipient's address by name in the user's saved contacts before it writes an email ("email Ana the report"). |
| `contacts.other.readonly` | sensitive | The same lookup over "Other contacts": the people the user emailed but did not save, who are most recipients. |
| `calendar` | sensitive | The agent lists, creates, changes and deletes events, finds free time across the user's calendars, creates and shares calendars, and changes calendar access lists when the user asks. `calendar.events` cannot create calendars or change sharing. |
| `drive` | restricted | The agent searches, reads, exports, uploads, moves, comments on and shares any file the user names, including files Kortix did not create. The Docs and Sheets connectors use it to find documents by name and export them. `drive.file` covers only files the app created or the user picked, and an agent works on the user's existing files by search. `drive.readonly` cannot write. |
| `documents` | sensitive | The agent reads, creates and edits Google Docs, including a document built from Markdown. |
| `spreadsheets` | sensitive | The agent reads and writes cell values, formulas and formatting, and creates spreadsheets. |

## Requirements Google checks

- **Branding.** App name "Kortix", logo, home page `https://kortix.com/`,
  privacy policy `https://kortix.com/legal?tab=privacy`, terms
  `https://kortix.com/legal?tab=terms`, authorized domain `kortix.com`. Use
  `kortix.com`, not `www.kortix.com`: `www` redirects, and Google's checker
  must not follow a redirect. A
  project Owner or Editor must be a verified owner of `kortix.com` in Google
  Search Console. The project Owner is verified through a TXT record on
  `kortix.com` in Cloudflare (`google-site-verification=p3mL…`, comment
  "Search Console: Google OAuth verification of kortix-connectors"). Do not
  delete that record: the verification ends with it. Branding cannot change
  while a review runs.
- **Privacy policy.** The section "Google user data" (`#google-user-data` in
  `apps/web/src/app/[locale]/(public)/(seo)/legal/page.tsx`) states what we
  access, use, store, share and delete, and carries Google's Limited Use
  sentence. It must be live on www.kortix.com before submission.
- **Demo video.** One unlisted YouTube video, English consent screen. For each
  of the five connectors: the sign-in, the consent screen with the app name,
  the address bar with the client ID, then the agent using each scope and the
  result in Google's own UI. When the project has two clients, the video shows
  data access through each. Record one browser window, not a screen region: a
  region records whatever window is on top (2026-11-20, a teammate kept
  working and the take showed Slack, terminals and a customer dashboard).
  What worked: a separate Chrome (`--user-data-dir` scratch profile,
  `--remote-debugging-port`, `--disable-backgrounding-occluded-windows`,
  `--disable-renderer-backgrounding`) driven with `agent-browser --cdp`, and a
  ScreenCaptureKit window capture of it, which keeps recording while other
  windows cover it. Sign that profile in to Google with the kortix.ai test
  account only, so the account chooser shows no personal address.
- **Publishing status.** Audience → "In production" before Verification
  Center → "Prepare for verification".
- **Brand before data access.** Branding → "Verify branding" runs an automated
  check (minutes), then "Publish branding" (within 7 days, or the result
  expires). The data-access request stays locked until branding is published.
- **Data Access page.** One justification for the sensitive scopes, one for
  Drive and one for Gmail (1,000 characters each, text as in the table above),
  the features "Drive productivity" and "Email productivity", and the video
  link. Save stores them; Verification Center → "Prepare for verification"
  submits.
- **CASA.** Restricted scopes need an App Defense Alliance CASA assessment by
  an authorized lab: ADA-CASA AL1, formerly Tier 2 (TAC Security lists Tier 2
  at $540–$720 per app per year). The lab's tester reviews the
  self-assessment and scans the app. Answer every tester question and fix
  every finding, low ones included, then ask the lab to revalidate. The lab
  then issues a Letter of Validation and sends it to the App Defense
  Alliance; Google emails about 5–6 business days later. Reply with the
  letter to Google's email that asked for CASA. Repeat at least every 12
  months after its date: Google emails the developer contacts.

## Reviewer access

Prod has no Google client until Google approves, so a Google reviewer tests on
staging. Staging needs three things a stranger does not have: a way past
Vercel's SSO, a Kortix login, and a plan with models.

| What | Value |
| --- | --- |
| Vercel SSO | A dedicated "Protection Bypass for Automation" secret on the Vercel project `suna`, note `google-oauth-review`. It is not the CI secret. The link is `https://staging.kortix.com/auth?x-vercel-protection-bypass=<secret>&x-vercel-set-bypass-cookie=true`; the cookie it sets covers the rest of the visit. |
| Kortix login | `google-oauth-review@kortix.com`, password sign-in ("Use a password" on `/auth`). Synthetic address: it receives no mail. |
| Workspace | "Google Review", project "Google connectors review", tier `credits` with a $25 balance (set in `kortix.credit_accounts` on staging; a free workspace has no models). |
| Secrets | `dotenvx get GOOGLE_REVIEW_PASSWORD -f apps/api/.env.staging` and `GOOGLE_REVIEW_VERCEL_BYPASS`. Paste them into the reply to Google by hand; never into a tracked file. |

Steps we give the reviewer: open the link → "Use a password" → sign in →
open the project → Customize (sidebar) → Connectors → search "Gmail" →
Install → "Only you" → Connect → Google sign-in and consent → New session → ask the agent,
for example "Find the newest email in my inbox and summarize it". The same
for Google Calendar, Drive, Docs and Sheets. Google's own consent screen shows
"Google hasn't verified this app" to an account outside kortix.ai: Advanced →
Go to Kortix.

After approval: add the `kortix-connectors` client to prod's
`KORTIX_OAUTH_CLIENTS`, revoke the bypass secret (Vercel → `suna` → Settings →
Deployment Protection → Protection Bypass for Automation), delete the staging
user, and remove both `GOOGLE_REVIEW_*` lines.

## Timeline Google states

| Step | Google's figure |
| --- | --- |
| Brand verification | 2–3 business days |
| Sensitive scopes | up to 10 days |
| Restricted scopes | "several weeks" |
| ADA-CASA AL1 at a lab | 2–6 weeks (Google's 2026-11-29 email), plus fixes for its findings |

## Obligations while the approval is valid

- Use Google user data only for features the user sees and asks for. Never
  for ads, never sold, never to train generalized AI or ML models.
- Staff read Google user data only with the customer's explicit consent for
  specific data, for security (abuse), for legal compliance, or aggregated and
  anonymized. An act-as grant ("Open as admin", see SKILL.md) into an account
  with a Google connector needs a customer request or a security or legal
  reason, and the audit log records it.
- Disconnect deletes the stored token. It revokes the grant at Google when the
  account's last live Kortix Google connection goes (`revokeConnectionOAuth2`,
  `apps/api/src/connectors/oauth2-store.ts`): Google keeps one grant per
  account for our client, so revoking it while another connection of the same
  account is live breaks that connection too. Keep the last-connection revoke.
- Keep the developer contacts on Branding current. Google sends recertification
  and policy notices there.
- Google's Workspace AI Tools Addendum: from 2027-02-01, an external AI agent
  that calls the Workspace REST APIs directly gets Standard Tier quotas only;
  Google requires external AI agents to use its Workspace MCP servers or
  `gwscli` (Google's "Workspace API and MCP server pricing and billing
  tiers" guide). The connectors in `apps/api/src/connectors/google/` call
  the REST APIs.

## Status log

Newest first. Add a line for every submission, Google email, CASA step and
recertification.

- 2026-12-11: TAC failed ASVS 5.2.1 (malicious file uploads): the evidence
  did not show expected-file-type validation for chat attachments,
  Files/Drive and artifacts. Fix: one upload type policy for every upload
  route (one allowlist per surface, magic-byte content check, programs
  refused, 415 with a stable code), described in
  `references/upload-type-policy.md`. Next: release it, verify on staging,
  resubmit 5.2.1 with the code links at the release SHA.
- 2026-12-11: TAC failed ASVS 2.1.1 (no session token in a URL parameter).
  Older desktop, CLI and extension builds still sent a token in the
  WebSocket URL, and the #13874 ticket travelled in `?ws_ticket=`. Fix
  #14186 (on dev at `9d8a5e6856`): browsers send the 60-second ticket in
  `Sec-WebSocket-Protocol` (`kortix.v1`, `kortix.ws-ticket.<ticket>`), and
  the server selects `kortix.v1` without echoing it. The CLI and the
  computer agent send `Authorization` and `X-Kortix-Daemon-Ticket`; kortixd
  reads the daemon ticket from the header only. An upgrade with `token`,
  `ws_ticket`, `ticket`, `access_token` or `preview_ticket` in its URL gets
  426 `client_update_required`, and the log line names the parameter only.
  Old clients: the API refuses a CLI below 0.18.8 (capped at the server's
  own release), marks Kortix in Chrome below 1.0.2 `chrome_update_required`,
  and desktop builds auto-update. Still in URLs, for the developer comment if
  TAC asks: the navigation codes `preview_ticket` (60 s, single use) and
  `__kortix_access` (5 min), each exchanged for a cookie, and the telephony
  provider's per-call `?token=` on `/v1/phone/media` (not a user session).
  A ticket is single-use per API process, not across replicas. Before the
  prod release: upload Kortix in Chrome 1.0.2 to the Web Store with deferred
  publishing, and publish it when the release reaches prod (1.0.1 cannot
  dial the new API, 1.0.2 cannot dial the old one). Next: prod at the next
  release, then answer TAC with the comment, code links and screenshots
  from #14186.
- 2026-12-11: TAC failed ASVS 2.2.2 (end every other session after a
  password change or reset, across federated login and relying parties).
  Fix #14178: a trigger on `auth.users`
  (`revoke_login_credentials_on_password_change`) runs in Supabase Auth's
  own transaction on every password write. It revokes Kortix OAuth tokens
  (MCP clients, Kortix in Chrome, App viewer tokens), CLI logins, paired
  Capture devices and computer setup tokens. It records the time in
  `kortix.password_changes`, which refuses older preview cookies, App
  cookies and Chrome sockets. Personal, workspace and service account keys
  are kept: they are API keys, not sessions. Federated sign-in (Google,
  Apple, GitHub): Kortix is the relying party, so a change at the provider
  does not reach Kortix; the guide section "Change or reset your password"
  says so. No hosted Supabase setting changes. Next: dev deploy and check,
  then prod at the next release; then answer TAC with the comment, code
  links and screenshots from the PR.
- 2026-12-10: TAC shows the assessment at "Assessment Review", with no
  tester question, ticket or vulnerability result yet. The tester runs Burp
  Suite Professional with the ADA audit scan configuration, plus manual
  tests, against staging. TAC states 9–11 business days after submission:
  about 2026-12-22 to 2026-12-24. Checked the tester's access: the bypass link
  opens staging `/auth`, the reviewer account exists and is not banned, and
  staging runs v0.18.3. Next: answer each tester question and fix every
  finding (see "CASA").
- 2026-12-09: CASA self-assessment submitted at TAC Security (application
  "Kortix", asset type Web). All 48 requirements are answered "Yes", each
  with evidence and a developer comment. The portal now says "Your evidence is
  under tester review." The fixes made for the assessment are in prod since
  v0.18.2 (2026-12-07): 2.1.1 #13874, 2.3.2 #13941, 3.2.2 #13873, 3.3.1
  #13938 and #13948, 4.1.2 #13868. 4.1.3: the prod master key was rotated on
  2026-12-06 (v0.18.1). 4.1.1: the prod database refuses connections without
  TLS since 2026-12-07 06:07Z (learnings entry 2026-12-09T205343Z). 6.4.1:
  unused DNS records were removed on 2026-12-06. Found during the prod checks:
  a malformed `error_redirect_uri` answered 500 instead of 400 (#14086, prod
  at the next release). Next: TAC's tester review and its Letter of
  Validation; then send the letter to Google in the verification thread.
- 2026-12-06: CASA ASVS 3.3.1 (administrative interfaces use MFA): every
  platform-admin action needs a browser session at `aal2` (TOTP verified in
  this sign-in); anything less gets 403 `admin_mfa_required` (#13938). The
  rule and its gates are in the compliance skill, "Staff access to a customer
  account". Developer comment for the assessment: "Kortix platform-admin
  interfaces require multi-factor authentication. The admin console, its API,
  the maintenance switch, operator-only workspace settings, the shared sandbox
  image build, cross-account plan changes and staff access to a customer
  account (act-as) accept only a browser session that passed a TOTP second
  factor in that sign-in. A password-only session or any API token gets HTTP
  403 admin_mfa_required."

- 2026-12-04: CASA paid at TAC Security, the lab Google prefers. Scan target:
  staging, the only environment with the Google client.
- 2026-11-29: Google's email "[Action Needed] OAuth Verification Request
  Acknowledgement": the review needs an ADA-CASA AL1 (formerly Tier 2)
  assessment of `kortix-connectors`. Deadline: 2027-02-27. After the lab's
  Letter of Validation, reply to this email to continue verification.
- 2026-11-25: replied to Google's 2026-11-21 email in the same thread,
  answering all 7 checklist points, with the reviewer access (bypass link and
  password pasted by hand; see "Reviewer access"). The 2026-11-23 privacy
  text is live on kortix.com since v0.16.5. Checked before the reply: the
  reviewer signs in on staging, has the `credits` tier ($24.84), and Gmail →
  Connect opens Google's sign-in with the `kortix-connectors` client and the
  7 Gmail scopes. Next: Google's review result or its CASA instructions.
- 2026-11-21: Google's "[Action Needed] Your Google APIs Verification
  Request" email: an automated checklist (least privilege, video, reviewer
  access, privacy disclosures, Limited Use, AI training, CASA). The review
  waits until we reply to the email or update the request. 2026-11-23: the
  privacy section now states that Kortix-managed models keep no data and do
  not train on it, that we make no aggregated or anonymized data sets, and
  that data travels over TLS. A reviewer gets a staging test account (see
  "Reviewer access").
- 2026-11-20: submitted. Verification Center: "Your app's data access is
  under review." Demo video: unlisted on the Kortix YouTube channel, "Kortix:
  Google OAuth verification demo (project kortix-connectors)", 16:52, recorded
  on staging with the one client. Questionnaire: not personal, not internal,
  not testing-only, not a WordPress plugin; acknowledged the requirements and
  CASA. Next: answer Google's emails; start CASA Tier 2 when Google asks for
  it.
- 2026-11-20: found while recording: disconnecting Drive revoked the
  account's whole grant and Calendar failed with `credential_rejected` (401).
  Fixed in #12957 (disconnect revokes only the
  account's last connection).
- 2026-11-19: v0.16.0 live in prod. The privacy section is live on
  kortix.com. Staging's Secrets Manager blob has the Google client
  (2026-11-18). Prod's blob has none until Google approves.
- 2026-11-18: project "In production" (0 of 100 unverified users). Branding
  verified and published. Scope justifications and features saved on Data
  Access. Left: the demo video on staging after the next release, then submit
  once the privacy section is live on kortix.com.
- 2026-11-18: "Kortix staging" client deleted (restorable until 2026-12-18);
  "Kortix prod + staging" serves both. `apps/api/.env.staging` uses it.
- 2026-11-18: Search Console Domain property `kortix.com` verified for the
  project Owner (TXT record in Cloudflare).
- 2026-11-18: privacy section "Google user data" merged to `dev` (#12810).
  Reaches www.kortix.com with the next release. Project still "Testing". Not
  submitted.
