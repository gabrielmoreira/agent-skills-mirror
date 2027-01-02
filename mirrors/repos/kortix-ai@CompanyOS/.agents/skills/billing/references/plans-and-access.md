# Plans and access: the spec

Status: implemented on branch `enterprise-layer` (2026-10-15). This file is the
contract the code follows. Change the code and this file together.

## The problem this replaces

Enterprise was modelled as a plan that replaced paying: a contract carried a
credit pool, `tier='enterprise'` removed the account from the self-serve plan,
and operators granted dated trials with warning emails, banners and grace
windows. Customers on a trial could not see how to pay, the trial banner pushed
an "Upgrade" that sales closes, and "Talk to sales" asked a signed-in user for
their name and company again. Two questions were tangled: how much usage an
account buys, and which features it may use.

## Principles

1. **Money and features are separate.** Every account buys usage the same way:
   a billing plan (Free or Credits) plus top-ups. Enterprise never changes that.
2. **Enterprise is a feature entitlement**, nothing else: SSO, SCIM, advanced
   roles, audit export, branding. No credits come with it. Branding is
   self-host only: with billing on (the Kortix cloud) `brandingEntitled`
   in `apps/api/src/accounts/branding.ts` is always false, nothing stored is
   served, and the writes answer `403 branding_unavailable`.
3. **Three Enterprise states, no clocks.** Off, Demo (self-serve) and Licensed
   (a contract). There are no trials.
4. **Exceptions are per-key overrides** in `entitlement_overrides`, each with an
   optional `expires_at`.
5. **The account always sees its state**, and changes go through audited routes.
6. **Never lock people out.** When a license ends, SSO and SCIM stay on for a
   14-day grace.

## Billing request budget

After account membership and `billing.write` authorization, interactive billing
operations share a per-account token bucket: five requests per minute per API
process, including portal/setup requests. Plan previews use a separate
per-account bucket with the same limit, so browsing upgrade amounts cannot
consume the confirmation budget. Excess requests
return HTTP 429 with `Retry-After` before calling Stripe. Billing reads and
signed webhooks are not charged to this budget. This bounds runaway callers;
it is not a fleet-wide quota and does not retry failed money operations.

For cancelling or reactivating a subscription, a workspace agent can request
approval. It cannot change billing directly. The held call runs once in its
own workspace after a person approves it; the person must still hold
`billing.write` when it runs. The same account request budget applies. Other
billing writes retain their existing caller requirements, and Stripe Checkout
and customer portal links stay on person-facing routes.

A subscription can still carry a Stripe subscription schedule from the retired
"schedule downgrade" control. Stripe refuses a cancelation change on it, so
cancel and reactivate release the schedule first (`updateCancelation`). The
price in effect stays; the scheduled change is gone.

## Billing plan

| | Free | Credits |
|---|---|---|
| Price | $0 | $50–$10,000 a month (16 ladder tiers; sales above it) |
| Usage | 500 credits a month | Monthly credits with the volume bonus, 1-month rollover, top-ups |
| Features | Every self-serve feature except managed models; credit purchases | Same as Free, plus Kortix-managed models |
| Limits | free model rate budget | paid model rate budget |

No plan caps workspaces. A workspace holds one project; a person may create
any number of workspaces on Free, and only the first gets the free credits.

Dictation (composer speech-to-text, `POST /v1/workspaces/:id/dictation`) is
on every plan, Free included, although it runs a Kortix-managed Whisper: it
is an input method, not a model choice (decision 2026-11-24). It costs
`DICTATION_CREDITS_PER_MINUTE` (1 credit a minute, billed per second) from
the wallet, a silent clip included, and it passes the same wallet gate
and project budgets as model usage. Its ledger rows read "Dictation".

`credit_accounts.tier` is the billing plan: `free` or `credits` (legacy keys
resolve to `credits`). Stripe owns it. `tier='enterprise'` no longer exists.

### Plan volume bonus (2026-11-27)

A bigger monthly amount buys more credits per dollar: the plan is the volume
discount and the upgrade path. Self-serve Credits sells no one-off top-ups or
auto top-up (`plan-catalog.ts`, `canPurchaseCredits: false` since 2026-11-09);
Enterprise and an `entitlement_overrides.canPurchaseCredits` account buy them
at the flat 100 credits per dollar, with no bonus.

| Monthly amount | Bonus | Example |
|---|---|---|
| $50–$99 | 0% | $50 → 5,000 credits |
| $100–$199 | +5% | $100 → 10,500 |
| $200–$499 | +10% | $200 → 22,000 |
| $500–$999 | +15% | $500 → 57,500 |
| $1,000–$2,999 | +20% | $1,000 → 120,000 |
| $3,000–$7,499 | +25% | $3,000 → 375,000 |
| $7,500–$10,000 | +30% | $10,000 → 1,300,000 |

- One rule: `planCreditsUsd(monthlyUsd)` in `billing/services/tiers.ts`
  (`PLAN_BONUS_STEPS`), mirrored by `monthlyCreditsForUsd` in
  `packages/ui/src/internal/billing/compute-pricing.ts`.
- `credit_accounts.plan_monthly_usd` and the Stripe quantity stay the amount
  BILLED. The bonus is applied only where credits are granted or shown:
  activation, renewal, subscription recovery, the yearly rotation, a split-off
  comp, `tier.monthly_credits`, `scheduled_change.*.monthly_credits` and
  `GET /billing/tier-configurations`.
- A raise is granted per proration line at that line's own rate, so the grant
  is exactly the remaining share of (new credits − old credits)
  (`proration-grants.ts`).
- A paid annual-to-monthly switch grants the full billed monthly allowance once
  per invoice, using the normal paid-period grant and rollover rule. The unused
  annual-time credit does not reduce that monthly entitlement.
- The rollover cap is last month's credits, bonus included.
- Store (RevenueCat) products grant their listed amount, no bonus: the store
  keeps its own cut.
- An amount above $10,000 bought before the cut keeps its subscription and
  its bill; its bonus is the top step (+30%). `POST /billing/plan` refuses a new one.
- Top-ups carried a +1–5% bonus until 2026-11-27 (ledger kind `topup_bonus`,
  key `<payment>:bonus`). A refund or dispute of such a payment still takes
  back its share of the bonus row the payment actually got
  (`refund-clawback.ts`, `ledgerEventAmount`).

### Free credits: once per person

The Free plan's credits (the signup grant and the monthly rotation) belong to
the first workspace a person creates (Workspaces, 2026-11-05).

- `kortix.free_credit_claims` holds one row per person (`user_id` primary
  key, no foreign key): the account that got the grant. A deleted workspace
  keeps its claim, so a new one never grants twice.
- A person who already owned an account before the rule (their sign-up
  personal account held the grant) writes no claim; their new workspaces get 0.
- A further workspace starts on Free with 0 credits and
  `credit_accounts.free_credits_eligible = false`. The rotation
  (`getFreeAccountsDueForRotation`) and the signup repair
  (`ensureFreeTierAccountReady`) skip it. Its first session gets the usual
  402 `insufficient_credits`, `billing_state: no_subscription`.
- Every row that existed before is `free_credits_eligible = true`: no account
  loses credits. Billing off (self-host) never runs any of this.
- Dormant exception: another account the person owns counts as an earlier
  workspace only when it has a project row or pays (`kortix.account_is_paying`).
  A legacy person whose only account is a dormant sign-up account (no project,
  Free, no purchase) gets the grant on their first created workspace.
- A further workspace has no grant date: `initializeFreeTierAccount({
  freeCredits: false })` writes `next_credit_grant = NULL`.
- The customer sees it: account-state returns `credits.free_grant {eligible,
  claimed_workspace_id}` and, when not eligible, `tier.monthly_credits: 0` and
  `credits.expires_at: null`. `claimed_workspace_id` names the workspace that
  holds the caller's free credits, only on a workspace that is not eligible and
  only when the caller is a member of it. The Plan card, the billing pane and
  the billing modal print the line; the modal opens on the top-up for a Free
  workspace below the run floor (`billingModalNeedsTopUp`).
- The modal's TRIGGER follows the same rule (KRTX-4713): opening a workspace
  never auto-opens the Out-of-credits modal while the person's free credits
  are unspent elsewhere (`freeGrantUnspentElsewhere` — the claimed
  workspace's wallet still covers a run; unknown until its state loads).
  The modal opens on an actual blocked turn (the send gate, a 402) or at a
  true zero balance (the claimed wallet dry).
- Code: `billing/services/free-credit-claims.ts`, called by
  `createOwnedAccount` (`accounts/core/create-account.ts`);
  `billing/services/free-grant.ts` (the claimed workspace).

### Signup trial (KRTX-5516)

A person's first workspace starts a card-backed trial of the smallest
plan. Off until `KORTIX_SIGNUP_TRIAL_ENABLED` is true; off, nothing below
runs and new workspaces stay on Free.

- Card required: with the flag on, `createOwnedAccount` still claims the
  person's `free_credit_claims` row but initializes the workspace with
  `freeCredits: false`. It gets no Free credits, no monthly grant and no
  repair: the trial is the only way to credits without paying. A workspace
  already on Free before the flag keeps its 500 a month.
- `GET /v1/billing/account-state` reports the offer as `signup_trial:
  {days, credits, monthly_usd}` (null when not eligible, or for a caller
  without billing.write), and `credits.free_grant.here: true` on the
  claim's own workspace. The web billing modal (`SignupTrialModal`) leads
  with the trial while `signup_trial` is set; `FreeGrantNotice` stays hidden.
- `subscription.current_period_end` of a trialing subscription is the trial
  end (its billing-cycle anchor), the day of the first charge.

- Who: the workspace that holds the caller's `free_credit_claims` row (so
  once per person), on Free, with no Stripe subscription ever. A cancelled
  trial keeps its subscription id, so a workspace never trials twice. Any
  other workspace gets `POST /v1/billing/trial` → 200 `{status: "unavailable"}`.
- What: hosted Checkout (`startSignupTrial`, billing.write) for the $50 plan
  with `trial_period_days: 7` (`SIGNUP_TRIAL` in `tiers.ts`), the card
  required, subscription metadata `signup_trial: "true"`, and the terms on
  the pay button ("No charge today. The trial includes 500 credits. After 7
  days, $50 a month for 5,000 credits a month until you cancel."). The line
  item is the plan the trial renews into (quantity 5,000), so the terms name
  the trial's own 500 credits apart from it. A retry from any page or locale reuses the account's open trial
  Checkout (Stripe expires an open one after 24 h), so a second tab or a
  retry after a cancel never opens a second subscription.
- The card must pass its CVC check. Stripe Radar screens the Checkout's
  card save (SetupIntent): Stripe Dashboard → Settings → Radar → "Use Radar
  on payment methods saved for future use", on in live and test since
  2026-12-18. Radar's enabled rule "CVC verification fails" then refuses such
  a card in Checkout ("Your card's security code is incorrect."), and the
  person enters another card in the same Checkout. Before, the card started
  the trial and Radar blocked its first charge (`incorrect_cvc`,
  `requested_block_on_incorrect_cvc`): 5 of 47 running trials held such a
  card on 2026-12-18. Stripe bills Radar per SetupIntent attempt. A card
  saved before the switch is not checked again.
- Left without a card (2026-12-17): each time the trial Checkout opens,
  `startSignupTrial` writes `last_checkout_at` on the account's row in
  `kortix.signup_trial_reminders`. The leader job `signup-trial-reminders`
  (every 5 min, only where billing and the trial are on) emails reminder 1
  an hour after the last Checkout and reminder 2 a day after reminder 1,
  then never again; a Checkout older than 3 days gets nothing. Each send
  re-checks eligibility: a person who can no longer start the trial is
  closed (`closed_reason = 'ineligible'`), not emailed. The card's
  activation webhook closes the row (`'card'`) and puts `reminders_sent` on
  `subscription_activated`. The email's button opens
  `/workspaces/<id>?signup_trial_resume=<account>&trial_reminder=<step>`,
  which goes straight back to the Checkout (`SignupTrialReturnWatcher`).
  The email comes from the usual sender, and replies go to hey@kortix.ai
  (`REMINDER_REPLY_TO`, decision 2026-12-18). The default workspace name
  "My workspace" reads "Your workspace" in it.
  There is no reminder before the first charge (decision 2026-12-17).
- While it trials (`status: trialing`, the marker set): the plan is
  `credits` (managed models), and the activation grant is the trial's own
  500 credits, not the plan's (`allowanceForSubscription`). The grant is a
  `wallet.reset` keyed `subscription_activation:<sub>`: the Free welcome
  credits do not stack on it, and checkout, `customer.subscription.created`
  and the $0 first invoice grant it once between them
  (`grantSignupTrial`). The account default model becomes `ergo-1.0` when
  Platinum serves it and the account set none.
- Nothing is charged during the trial: self-serve Credits never buys a
  top-up (`canPurchaseCredits: false`), so auto top-up cannot charge.
- The trial's end is Stripe's first `subscription_cycle` invoice: the
  renewal grants the plan's 5,000 credits (plus at most the trial's
  leftover, the usual one-month rollover). A cancel during the trial ends
  the subscription at its end and the account reverts to Free; a failed
  first charge follows the usual past-due path.
- Converting early (KRTX-5730): during the trial, every amount
  `POST /v1/billing/plan` takes, the trial's own $50 included, ends the
  trial now (`trial_end: 'now'`, `pending_if_incomplete`, idempotency key
  `trial-convert:<sub>:<amount>:<the latest invoice it replaces>`, so a
  superseded or expired attempt never replays its voided payment; a pick
  of the amount already pending returns that pending payment instead of a
  new update). Stripe charges that amount in full and
  starts the monthly cycle today; a declined card leaves the trial as it
  was (`payment_pending`). The paid invoice (`subscription_update`, a
  full-period line that starts at or after the trial's end; a $0 update
  inside a running trial starts before it and grants nothing) grants like
  a renewal (`grantPaidPeriod`), from the plan lines that invoice billed,
  not the live subscription (the plan amount stays with `setPlan` and the
  subscription sync), keyed on the invoice (a later period already
  granted also skips it; the period start alone does not, since activation
  records the trial's unpaid start), so `setPlan` and `invoice.paid` grant
  once between them. No plan pick stays inside the trial, so a trial never gets
  a larger tier for $0. `POST /v1/billing/plan/preview` answers `change:
  "converted"` with the full amount due now. The Plan card reads "500 trial
  credits, then 5,000 credits / month" and offers "Upgrade now · pay $50"
  with the terms before the click, also in the out-of-credits modal.
- A late trial webhook for a removed account skips only its default-model
  seed when PostgreSQL reports the model preference's account foreign key.
  Other database failures still reject delivery so Stripe can retry.
- The customer sees it: `subscription.status: "trialing"` and
  `current_period_end` (the first charge); the Plan card reads "Free trial ·
  first charge <date>".
- The web: the card is the last step of the setup, not the first. The
  chooser of a person with no workspace and no invite asks two questions
  (`SignupQuestions`) and creates the workspace behind the first answer. The
  workspace then opens on its setup wizard (`workspace-onboarding-wizard.tsx`)
  with `onboardingCheckout`: every step can be skipped, no step asks for a
  model (the trial's credits run Kortix models, and the first chat offers the
  ChatGPT and Claude plans), and the last button is "Start free trial", which
  opens this Checkout instead of stamping the workspace onboarded.
- Experiment `signup-chat`, arm `chat`: the same setup as one chat
  (`apps/web/src/features/workspace/signup-chat/`). It asks its questions,
  suggests jobs (`POST /v1/workspaces/:id/onboarding/suggest`) and streams
  part one of a document (`.../onboarding/draft`). Kortix pays for both, so
  a workspace has a fixed number of them in its life (`429
  onboarding_chat_limit`), and only while it may still start the trial. All
  workspaces together have a daily total in `kortix.platform_settings`
  (`onboarding_chat_spend`, `DAILY_LIMIT_USD` in
  `apps/api/src/projects/lib/onboarding-chat/spend.ts`): past it the calls
  answer `429 onboarding_chat_daily_limit` until midnight UTC, the usual setup
  takes over, and a Better Stack incident opens. The
  card form is the same Checkout with `embedded`, inside the chat; when
  Stripe's script cannot load, the button opens the hosted page. A failed
  captcha or 3-D Secure offers that page too, and opening it expires the
  embedded Checkout. The return
  is the one below, with the job and part one as the kickoff.
- Before the card no session runs and nothing leaves the workspace: an unpaid
  workspace has 0 credits, so no session starts, and teammates named on the
  invite step wait in the browser (`onboarding-draft.ts`) until the trial
  runs. Leaving Checkout comes back to the step the person left, unstamped.
- The return (`?signup_trial=<account>`) fires confetti, waits for the trial
  on the server, stamps the workspace, sends the waiting invites, then opens
  one onboarding chat (a session id derived from the workspace, so a replay
  opens the same chat) with the kickoff sent.
- With no trial for this person (flag off, or used before) the wizard ends on
  "Open workspace", as for every other new workspace.
- No model to run (KRTX-6076): the Models dialog, the composer, the model
  picker and the CLI (`kortix sessions new|chat`) name the trial instead of a
  paid plan while the person can start it. On a further workspace they name the
  first one (`credits.free_grant.claimed_workspace_id`, whose own account state
  carries `signup_trial`) and link to
  `/workspaces/<first>?signup_trial_resume=<account>`, which opens its
  Checkout. `trial_reminder=<step>` in that link marks a reminder email's
  click; only that is counted as one. Free still gets no managed model.
- A create by a person whose claim account is still unused provisions into
  that account (`unusedTrialAccount`, `new-workspace.ts`), so a person who
  left at the card keeps the trial. `POST /v1/workspaces/trial` (an account,
  a Checkout and no repository) stays for open tabs and SDK callers; the web
  no longer calls it.

### Leaving a billing-gate offer

An unsubscribed person who dismisses a billing-gate subscribe, top-up or signup-trial
modal gets one exit confirmation. Continue preserves the chosen amount and view;
Leave closes without buying or changing billing admission. The optional Contact the
team link opens the existing `/contact` page in a separate tab. Voluntary billing
visits, including the sidebar, command palette and Free onboarding pitch, dismiss
unchanged. A live subscription or successful programmatic close never prompts.

### Paying (the rule every surface reads)

`kortix.account_is_paying(account_id)`, TS `isPayingAccount`: a paid tier
(`tier NOT IN ('free','none')`), purchased credits
(`lifetime_purchased_precise > 0`), a completed `credit_purchases` row, or an
active Enterprise contract. A `stripe_subscription_id` alone never counts: 149
legacy prod accounts carry a stale one on Free. A split-off comp alone never
counts either: a paid tier with `comp_plan_until` set pays only with a live
Stripe subscription or a RevenueCat subscription the account bought. A
project-less account that
pays is listed as a `setup_required` workspace, so nothing billable is
invisible.

### Split-off billing (Workspaces, design.md §3.2 C6)

The split moves each extra project of a legacy account into its own new
account. The split runner calls `applySplitOffBilling({runId,
sourceAccountId, newAccountId})` after each move
(`billing/services/split-off-billing.ts`):

- Source on Free, or paying only through top-ups or a contract: the
  split-off goes on Free with `free_credits_eligible = true` and gets one Free
  grant (wallet key `split_off_grant:<runId>`). This is the one exception to
  "free credits once per person"; no `free_credit_claims` row is written. A
  source that pays through top-ups or a contract is held until its owner
  confirms the keeper (the split runbook); its purchased credits and contract
  stay with the keeper. A comped split-off is not paying, so a split of it
  is Free too, never a second comp.
- Source on a paid plan: the split-off gets the keeper's plan comped, with no
  Stripe subscription, until min(the keeper's current period end, now + 31 d),
  stored in `credit_accounts.comp_plan_until`. It gets the plan's monthly
  credits pro-rated to that window, expiring at its end (key
  `split_off_comp:<runId>`).
- Comp state: account-state returns `plan_comp {until, source:
  'workspace_split'}` and `credits.expires_at` = `until`; the Plan card reads
  "No charge until <date>, then Free". The comped plan is the paid plan key
  `credits`, so managed models come with it.
- Comp end: the Free rotation tick (`runFreeTierCreditRotation`) first runs
  `expireSplitOffComps`: the account moves to Free with eligibility and a Free
  grant. A split-off that bought its own subscription keeps it; only the
  marker clears.
- `applyStripeSync` never writes a non-paid tier over an active comp, and
  `comp_plan_until` is admin-owned (operator path only).
- Store purchases: the mobile app has no in-app purchase and no RevenueCat
  SDK (removed in 1.6.58). Existing RevenueCat subscriptions still reach the
  webhook; `resolveRevenueCatAccountId` credits the `kortix_workspace_id`
  attribute's workspace when the buyer is a member, else the buyer's default
  account. A renewal follows the account that holds the store subscription.
- Cost views across a move: a project-scope read takes a row billed to another
  account only through one of the project's own sessions (marked billed
  elsewhere); account money views stay by `account_id`.
- `previewSplitOffBilling(sourceAccountId)` reports the kind, the comp end and
  the credits for the dry run. `reverseSplitOffBilling({runId, newAccountId})`
  clears the comp and forfeits the split-off credits; it refuses an account
  that took money.
- Every write goes through `applyAdminOverride` and records a
  `billing.split_off.*` audit event. Idempotent per `runId`.

### Billing is per workspace

- Checkout, portal, top-ups and plan changes take the workspace's
  `account_id`.
- Stripe webhooks resolve the account from the customer mapping
  (`billing_customers`) before `metadata.account_id`.
- The legacy Stripe sync never matches customers by email: it adopts only a
  subscription of this account's own customer, or of an unmapped customer
  whose subscription names this account, never one whose `metadata.account_id`
  names another live account, and never one another `credit_accounts` row
  holds (I11). Only `POST /v1/billing/sync-subscription` runs it.
- RevenueCat (`resolveRevenueCatAccountId`): the account that holds the store
  subscription, else the `kortix_workspace_id` subscriber attribute when the
  person is a member of it, else the person's default account.
- Cost views: workspace and session views read `gateway_request_logs` by
  `project_id`, so a moved project keeps its history; rows another account
  paid for carry `billed_elsewhere`. Account money totals stay by
  `account_id`; the payer's per-project rollup labels a moved project
  "Moved to another workspace".

Compute is billed at Platinum's list rates at 1× on every plan
(`platform/providers/compute-rates.ts`).

Residential proxy traffic is metered usage, not a plan feature. Any project
on any plan turns it on per sandbox template (`residential_proxy` in
`kortix.yaml`, or the template form's "Residential IP"). It is served only
where the operator switch `KORTIX_PLATINUM_RESIDENTIAL_PROXY` is on (set it
after that environment's Platinum serves `network.residential_proxy`);
elsewhere such a session does not start. Kortix
debits each charge in Platinum's billing feed at 1×, once per event, from the
account wallet: ledger kind `proxy_debit`, key `platinum-resi:<event id>`
(`billing/services/residential-proxy-charges.ts`, every 5 minutes on the
leader). The usage breakdown counts it under `other`.

Browser CAPTCHA solves are metered usage the same way. Platinum bills each
successful solve on a browser Kortix opened as one `browser.captcha_solve`
event; a failed solve has no event. The same tick debits each at 1×, once
per event, from the wallet of the workspace that opened the browser: ledger
kind `captcha_debit`, described `Captcha solve · <session> · <type>`, key
`platinum-captcha:<event id>` (`billing/services/residential-proxy-charges.ts`).
A workspace with no credit account and a deployment with charging off are not
charged. A drained wallet gets no new browser (the `402` of every browser
open), so it starts no solving. The usage breakdown counts it under `other`.

Volume storage is metered usage on every plan, like compute. Platinum
meters each volume Kortix creates (a project's Files drive `kd-…`, a
session's /workspace volume `kws-<session_id>`, a box's scratch disk,
Kortix's own Workers' storage) on its stored bytes. Kortix charges what
Platinum metered at `STORAGE_RATES_USD_PER_GIB_HOUR`
(`platform/providers/compute-rates.ts`): Platinum's per-GiB-hour price for
each meter × `PLATINUM_MARKUP`, the same 1× compute uses; the values live in
that file only. There is no included allowance: no other meter has one, and
the Free plan's 500 monthly credits pay for it. Ledger kind `storage_debit`,
key `platinum-storage:<feed>:<kind>:<resource>:<day>:<seq>`, one row per
(control plane, meter, resource, UTC day) in `kortix.storage_charges`
(`billing/services/storage-charges.ts`, hourly on the leader,
`worker/jobs/storage-billing.ts`). Two sources fill a row:

- **Events** (`GET /v1/billing/events?event_type=volume.storage`, Platinum
  #2434): one immutable event per resource per UTC day, split at a resize, a
  price change or a delete, listed ~2 minutes after its span closes. Growth
  Platinum bills back to an ended day arrives as a new event dated that day.
  Each event is applied once (`event_ids` on the row). No volume cap. The
  cursor is `platinum.volume_storage.events.<feed>`.
- **Receipts** (`GET /v1/billing/volume-usage`, at most 1,000 volumes a day):
  the fallback for a Platinum without the events feed, and for the days
  before the feed's first whole day (`fullFrom`). A day stays open for 3
  days after it ends.

A row's metered GiB-hours are the larger of its receipt and the sum of its
events, and each charge is the difference from what was already charged, so
a day read from both sources is charged once. The first tick of a feed
starts both sources at its own day: storage before the feature shipped is
never charged.

The disk of a session or App box that is not running is storage too, metered
exactly as Platinum bills it to Kortix. It is charged only while
`KORTIX_BOX_DISK_CHARGE_ENABLED` is true (default false: every row is recorded
`waived`, nothing is debited, and customer copy says only stored files are
billed). Turning it on charges the days still open, up to 3 days back. The meter is
`billing/services/box-disk-charges.ts`, on the same hourly tick. Platinum bills a box's `disk_gb` while it runs (Kortix
charges that inside compute), while it is stopped (72 µ$/GB-hour, kind
`box_disk`) and while it is archived (36 µ$/GB-hour, `box_disk_archived`);
a box that boots from a root volume bills no disk. Platinum's billing feed no
longer lists box disk, so Kortix meters it from the box list: `stoppedAt`,
`billableSince` (when the box became archived), `diskGb`, `root_disk`. Each
box's time runs from its watermark (`metered_through`) and never starts
before the end of its last Kortix compute window; a box with an open compute
window is skipped. So no hour is billed twice. The archived boxes are listed
every 6 hours and on the first tick of each UTC day. A day is charged once
the box is metered past its end. An archived box that is unarchived or
deleted between two listings is not metered for that part (at most 6 hours,
Kortix's cost).

The `storageBilling` entitlement is on for every plan; the override
`storageBilling: false` waives storage for one account (the row is marked
`waived`), and an account with no credit account is waived (compute's rule).
The usage breakdown counts it under `storage`; the cost explorer shows it per
project (`storage_cost`).

Kortix's own cost is recorded, never charged: a resource no Kortix account
owns is a `storage_charges` row with no account and an `unattributed_reason`
(`not_kortix`, `volume_gone`, `owner_gone`, `unsupported_kind` for legacy
snapshots and Worker storage), and a deleted account or project sets its rows
to unattributed. A stopped or archived box with this deployment's
create-time marker and no session, App or monitor row is a `box_disk` row
with `owner_gone`. Another deployment's boxes in the shared org are left to
that deployment. A running box this deployment created that no Kortix row
owns has its Platinum charge recorded by the orphan reaper before the stop,
in `kortix.provider_orphan_box_costs` (`billing/services/orphan-box-costs.ts`).

Members are unlimited and share the account credit pool. The Plan and account
hub billing panes show the existing account member count alongside an unlimited
allowance; there is no paid-seat denominator.

## Wallet warning

The sidebar warns while an account can run when its USD wallet falls below
the smaller of $5 and 10% of its positive recurring monthly grant. The
account-state API exposes that grant in USD as `tier.monthly_credits`.
The grant counts at most the account's lifetime funding (grants plus
purchases), so a signup trial's $5 sets the line, not the $50 plan it renews
into. Responses without a positive recurring grant use the existing lifetime-funded
threshold (20% of grants plus purchases, capped at $5); absent funding uses $5. Blocked wallets
continue to use `billing_state`, independently of this soft warning.

## Enterprise

| State | Stored as | How it starts | Features | Limits | BYOK fee |
|---|---|---|---|---|---|
| Off | — | default | plan's | plan's | plan's (on) |
| **Demo** | `credit_accounts.demo_enterprise = true` | an owner or admin turns it on (`PUT /v1/accounts/{id}/iam/enterprise-demo`) | + SSO, SCIM, roles, audit, branding | plan's | plan's (on) |
| **Licensed** | `credit_accounts.enterprise_entitled = true` | an active license contract | + all Enterprise features | Enterprise (uncapped Apps) | off |

- Demo has no end date. Turning it on emails Kortix sales
  (`DEMO_LEAD_NOTIFY_EMAIL`), and the account is marked "Demo" wherever
  Enterprise shows. An operator withdraws features from one account with
  per-key overrides.
- `resolve-billing.ts`: `ResolvedBilling.plan` is the billing plan;
  `ResolvedBilling.enterprise` is `'off' | 'demo' | 'licensed'`;
  `ResolvedBilling.features` is the plan whose limits apply (Enterprise only
  when licensed); `entitlements` is the plan's, plus the Enterprise features
  for Demo or Licensed, plus overrides.
- "Talk to sales" inside the app is one click
  (`POST /v1/billing/enterprise/contact`): it emails sales the account, the
  user and the Enterprise state. No form.

## License contracts

A license is a row in `kortix.enterprise_contracts`: `license_usd` per term,
`term_months` (default 12), `collection`, `starts_at`/`ends_at`, status
`offered → active → ended`, or `offered → withdrawn`. `credits_usd` is always
0: a license carries no credits.

Collection:
- `invoice` (the default): a Stripe subscription with `send_invoice`, net 30.
  Active at once; Stripe renews it and each paid invoice moves `ends_at`.
- `checkout`: an offer the billing manager accepts in the app ("Accept and
  pay"), paid by card; active on `checkout.session.completed`.
- `manual`: paid outside Stripe; active at once; ends when `ends_at` passes.

Activation sets `enterprise_entitled = true`. Ending (operator, Stripe
subscription deleted, manual term over) sets it false and writes `sso`/`scim`
overrides expiring 14 days later. Warnings go out 30, 7 and 1 days before a
non-renewing license ends. The billing plan is never touched.

## Bring your own key (BYOK)

A model request on the account's own provider key is billed by the provider
(`apps/api/src/billing/services/byok-fee.ts`):

- The first **$1,000 of list-price BYOK usage per calendar month (UTC)** is
  free. Past it, each request pays **5% of its list price**, from the wallet.
- Never charged: ChatGPT (`openai-codex`) and OpenCode Go (`opencode-go`)
  subscriptions. Billing off (self-host): no fee.
- The fee is the `byokFee` entitlement: on by default, off when Licensed, and
  switchable per account with the `byokFee` override.
- Settled after the request, never at admission: BYOK descriptors stay
  `billingMode: 'none'` (learnings 2026-09-22).

## Overrides

`entitlement_overrides` keys: `managedModels`, `sso`, `scim`, `rbac`,
`auditAccess`, `branding`, `byokFee`, `storageBilling`. Each `{ value: boolean, expires_at? }`.
The two Files storage limits take a positive whole number of bytes instead:
`driveProjectBytes`, `driveAccountBytes` (`{ value: number, expires_at? }`).
Set through `PUT /v1/admin/api/accounts/{id}/overrides`.

## Files storage

Every customer's Files live in Kortix's one Platinum org (100 GiB per volume,
one volume per project; 50 TiB stored for the org, `GET /v1/volumes/limits`
2026-11-01). The plan partitions it (`TierConfig.driveStorage` in
`billing/services/tiers.ts`), enforced in `apps/api/src/drives/limits.ts`
before a byte reaches Platinum:

| Plan | One project | All projects of the account |
|---|---|---|
| No Plan, Free | 5 GiB | 5 GiB |
| Credits | 50 GiB | 250 GiB |
| Enterprise (licensed) | 100 GiB | 1 TiB |

The project figure is never above Platinum's volume size. With billing off
(self-hosted) no plan limit applies; Platinum's do. A refused write answers
403 `storage_limit_exceeded` with `limit` (`project_bytes` or
`account_bytes`), `max`, `used` and `requested`. Storage charges are separate
(the billing ledger), not part of these limits.

## Managed models are sold, never given

Only a paid billing plan or a licensed Enterprise contract carries
`managedModels` (`paysForManagedModels` in `resolve-billing.ts`, applied last).
Free and No Plan never get it: not from the catalog, an override, or the
Enterprise demo. The admin route refuses a `managedModels: true` override on
them with `400`. Two independent gates enforce it at request time:

1. `resolveManagedCandidates` refuses every managed model, the platform
   default and any fallback included, with `plan_upgrade_required`.
2. The billing admission (`assertLlmBillingActive` with `creditsRequest`)
   refuses a Kortix-billed request from such an account.

`unit-managed-models-invariant.test.ts` sweeps every plan key, Enterprise
state and override; `unit-resolve-candidates-free-tier.test.ts` sweeps every
managed id and alias. Learnings 2026-10-19.

## Removed

- Operator trials (the signup trial above is a Stripe subscription, not one of these): the trial columns are no longer read; `POST`/`DELETE
  /v1/admin/api/accounts/{id}/trial` answer `410 ENDPOINT_RETIRED`; no trial
  banner, sidebar row or warning emails. Active Enterprise trials became Demo.
- `tier='enterprise'`: licensed accounts moved to `credits` (live Stripe
  subscription) or `free`, with `enterprise_entitled = true`. Their expiring
  credits moved to the non-expiring bucket first, so no reset can wipe them.
- Contract credit pools.

## Who may manage billing

`billing.write` (owners and admins): plan checkout and changes, top-ups, auto
top-up, the Stripe portal, accepting a license offer, turning the Enterprise
demo on or off. Members hold `billing.read` and can contact sales. Licenses and
overrides are Kortix-operator actions, each audited.

## Account state (API contract)

`GET /v1/billing/account-state` returns, besides the plan and wallet:

```ts
enterprise: { state: 'off' | 'demo' | 'licensed' };
contract: { status: 'active'; license_usd; term_months; starts_at; ends_at; collection; renews } | null;
enterprise_offer: { id; license_usd; term_months; collection } | null;
grace: { ends_at: string; reason: 'contract_ended' } | null;
trial: null; // deprecated: trials are removed
```

Every timestamp is ISO 8601. `plan` is the billing plan.

## Subscription reconciliation

`POST /v1/billing/sync-subscription` returns 404 when the stored subscription
is absent from the current Stripe account. It leaves the local plan, credits,
and subscription mapping unchanged. A missing remote object does not prove
that the account lost its paid entitlement. Transient Stripe failures propagate.

### Credit reset visibility

Account state exposes `credits.expires_at`, the scheduled `next_credit_grant`
reset timestamp, or null for an unknown legacy schedule. Balance cards show
that date beside remaining plan credits. The ledger shows each grant's own
`expires_at` when recorded, never a current account schedule substituted for
a historical grant. New free welcome grants record their scheduled reset date.

### Account state without `billing.read`

A caller without `billing.read` (a custom role without it, or a workspace key
or session token of a `split_pending` legacy account) gets the gating view
(`gatingView` in `billing/routes/account-state.ts`): plan, `billing_state`,
`credits.can_run` and entitlements. `credits.total`, `daily`, `monthly` and
`extra` are absent, never `0` (flow BILL-21 asserts the absence). `credits.hidden
{ reason, message }` names the verdict reason and the remedy. The CLI's
`billing status` prints `credits hidden — <message>`.

## Wallet admission and model access

`credits.can_run` and `billing_state` describe wallet admission, not model
readiness. A funded Free account can pay for compute while it uses BYOK.
`model_access.managed` reports resolved managed-model access;
`model_access.requires_provider_key` is true when that access is absent.
The project/principal-scoped `/model-picker` catalog is the source of truth
for executable models. A gateway trigger with no enabled model returns
`402 no_usable_model`; credits alone never unlock managed inference.

### Identity without a workspace

An unscoped Supabase-authenticated person with no membership can read account-state
without creating or choosing a workspace. The response contains `billing_state`,
`has_active_subscription`, `subscription.status`, and `can_manage_billing: false`.
It checks the legacy personal account key (`account_id = user_id`), its wallet
subscription references, every page of subscriptions of its mapped Stripe
customers, and every page of a Stripe search for subscriptions whose
`metadata.account_id` names the person (an unmapped legacy purchase). A
subscription the wallet already proves is reported without a provider read;
absence always needs Stripe, so a deployment without a Stripe key answers an
error, never absence. Ended Stripe subscriptions (`canceled`, `incomplete_expired`) do not
count. Unknown statuses fail closed as active. A cancelled store (RevenueCat)
subscription stays active until its recorded expiry has passed. A database or provider error is
an error response, never a no-subscription fallback. No database means the read
cannot be authoritative. When the personal key names an existing workspace the
person does not serve, the read refuses with 409 `no_workspace` and reads nothing.
Named workspace requests retain membership authorization.
This read performs no billing writes and never grants credits. Deployment does
not unhold production dogfood: its prerequisite must be validated separately.
