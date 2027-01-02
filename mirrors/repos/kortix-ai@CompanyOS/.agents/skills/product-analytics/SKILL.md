---
name: product-analytics
description: "Kortix product analytics and campaign attribution in PostHog (EU Cloud): which events exist, where they fire (web, mobile, desktop or API), the privacy rules every event must keep, how a promo video or ad link must be tagged, and how to verify an event. Load before adding or renaming an analytics event, touching apps/web/src/lib/analytics, apps/mobile/lib/analytics or apps/api/src/shared/product-analytics.ts, preparing a campaign link, or answering \"where did our users come from\"."
---

# Product analytics

One PostHog project on EU Cloud collects kortix.com: **Kortix**, project
`334925` (https://eu.posthog.com/project/334925, free plan). Dev and staging
send to a second project in a separate organization, **Kortix Dev**, project
`387053` (https://eu.posthog.com/project/387053, free plan): agents test
analytics work there, and it never shares a key or a person with production
(rule 4). The web app, the
desktop app (it renders the web app), the mobile app and the API send to it
with the same distinct id, the Supabase user id, so the browser and phone
journeys, the server events and the first-touch campaign meet on one person.
Every client event carries `platform`: `web`, `desktop`, `ios` or `android`.

| Part | File |
|---|---|
| Hosts that report, consent, URL scrubbing, session replay rules | `apps/web/src/lib/analytics/posthog-config.ts` (+ `.test.ts`) |
| The browser client (init, consent switch, masking) | `apps/web/src/lib/analytics/posthog-client.ts` |
| Start, identify, per-page rules | `apps/web/src/components/analytics/posthog-host.tsx` |
| Browser events (closed list) | `apps/web/src/lib/track.ts` |
| Server events (closed list) | `apps/api/src/shared/product-analytics.ts` |
| Events that know only the account (billing, trigger fires) | `apps/api/src/iam/account-analytics.ts` |
| Route events for the person behind a request | `apps/api/src/projects/routes/product-events.ts` |
| Adoption events for a person, their agent or an automation (`actor`) | `apps/api/src/analytics/actor-event.ts` |
| Daily usage summaries per workspace (worker job `product-usage-daily`) | `apps/api/src/analytics/usage-daily.ts`, `apps/api/src/worker/jobs/product-usage.ts` |
| The request surface (`source`) | `apps/api/src/middleware/analytics-source.ts` |
| Dashboards and A/B experiments as code | `infra/posthog/` |
| A/B experiment arms in the web | `apps/web/src/lib/analytics/experiments.ts` |
| Same-origin proxy `/ingest` | `apps/web/next.config.ts` rewrites |
| Mobile: which builds report, screen names, the closed event list | `apps/mobile/lib/analytics/config.ts` (+ `.test.ts`) |
| Mobile: the client (posthog-react-native), sign-in events | `apps/mobile/lib/analytics/analytics.ts` (+ `.test.ts`, the real SDK against a sink), `index.ts`, `hooks/useAuth.ts` |
| Desktop: the `desktop/…` client header that makes API events `source: desktop` | `apps/web/src/lib/kortix-config.ts` |

## Rules

1. **No customer data in an event.** Properties are kinds, counts, USD amounts,
   our own route names and our own ids. Never a name, an email, a prompt, a
   message, a file name, a title, a URL query, a trigger or connector slug, a
   secret name, or anything a customer typed. `identify` sends the user id
   only (decision 2026-11-04: data minimization). The CLAUDE.md PII rule
   applies to PostHog too.
2. **Every event name is in a closed list.** Web: `PANEL_EVENTS`,
   `JOURNEY_EVENTS`, `PERFORMANCE_EVENTS` or `BILLING_EVENTS` in `track.ts`. API: the `ProductEvent` union. Never call
   `posthog.capture` directly.
3. **A business fact is an API event.** Sign-up, project, session, message,
   checkout and payment events fire on the server after the database write. The
   browser loses events to ad blockers; the server does not.
4. **Production and dev/staging are two projects in two organizations**
   (decision 2026-12-07; it replaced "only production reports" from
   2026-11-06). The keys and the guard are in
   `packages/shared/src/posthog-projects.ts`.
   - Production (`Kortix`, 334925): the web client on `kortix.com` and
     `loopmaxxing.sh`, and the prod API.
   - Dev and staging (`Kortix Dev`, 387053): the web client on
     `dev.kortix.com` and `staging.kortix.com`, and the dev and staging APIs.
     Events carry `environment=dev` or `environment=staging`. Bot traffic
     (an agent's scripted browser) is kept, tagged `$browser_type: bot`.
   - The production key is never sent from anywhere but production. The web
     client picks the key by host. The API reads `POSTHOG_PROJECT_KEY` and
     `posthogKeyAllowed` refuses the other side's key: a dev, staging, local
     or preview API that holds the production key, or a prod API that holds
     the dev key, sends nothing and logs `POSTHOG_PROJECT_KEY belongs to the
     other PostHog project`.
   - The production project also drops, at ingestion, every event whose
     `environment` is `dev`, `staging`, `local` or `preview` (Data pipelines →
     Transformations → "Drop non-production events").
   - Every event carries `environment`.
   A self-hosted, white-label or preview host never downloads posthog-js. The
   API sends only when `POSTHOG_PROJECT_KEY` is set. The desktop app loads
   kortix.com, so it reports through the web client. The mobile app reports
   only from a release build whose API is `api.kortix.com`
   (`posthogProjectFor`): a self-hosted instance, a dev build and the dev
   store build send nothing. A TestFlight build of `prod-testflight` uses the
   production API, so it reports as production; staff are out of the charts
   by the cohort below.
5. **URLs are reduced before they leave the browser.** On signed-in and
   capability-token pages (`isAnalyticsExcludedPath`) a path becomes a route
   template (`/projects/:id/sessions/:id`). Only `utm_*` and ad click ids
   survive a query string. Autocapture text and link targets are removed on
   those pages.
6. **Consent decides storage.** Until the CookieYes banner grants analytics,
   the anonymous id lives in memory only (no cookie, no local storage). A grant
   switches to `localStorage+cookie`. A signed-in user without consent starts
   with their own user id (`bootstrap`), so no anonymous id is merged per page.
7. **Session replay with content hidden** (decision 2026-11-19; it replaced
   "no replay" from 2026-11-04). The rules are rule 4 in `posthog-config.ts`:
   - Who is recorded: everyone except a visitor who rejected analytics in the
     banner. `REPLAY_RATES`: every session of a person in their first 14 days
     after sign-up, 10 % of other signed-in sessions, 2 % of anonymous ones.
     The free plan stops at 5,000 recordings a month; change the rates there.
   - Where: kortix.com (`HOST_PROJECTS`, `replay`). loopmaxxing.sh joins when
     its CookieYes banner loads there; until then a visitor there cannot
     reject. Dev, staging and a local run record every session that is not
     rejected, with the same hiding rules, so an agent can test replay work.
   - What is hidden: for a signed-in person, and on private and `/auth` pages,
     every text node becomes `*` and every attribute that can carry text
     becomes `***` (`replayAttribute`), except our own interface text. Every
     input is masked, links to another origin keep only the host, image
     sources lose everything off our origin, and frames record as empty boxes.
     A component that must never appear even as a shape takes the
     `ph-no-capture` class. Page URLs follow rule 5.
   - Interface text (`UiTextIndex`, `apps/web/src/lib/analytics/replay-text.ts`):
     every string of the translation catalog the page renders, the provider
     names, the locale's relative times ("6 minutes ago") and the session
     screen's English labels that code builds outside the catalog
     (`replay-labels.ts`: step summaries, thought rows, tool verbs). Each
     placeholder may stand only for a number: `{count} models` shows
     "14 models" and hides "Acme models". Text with no letter never shows.
     Parts joined by ` · ` or ` — ` are judged one by one; clauses joined by
     `, ` show only when every clause is ours. Everything else hides, so a new
     screen with customer content is hidden without a mark. A row that names
     a file or a command renders the verb in its own text node, so the verb
     shows and the object hides. Text that is not ours (model names and
     provider names that come from the API) stays hidden. When a replay of the
     session screen hides a label of ours, add it to `replay-labels.ts`. Message and document text
     never shows, even where a word equals our text: `.kortix-markdown` and
     `[data-replay-content]` (the user message bubble), `REPLAY_CONTENT_SELECTOR`.
     Mark other text a person or an agent wrote with `data-replay-content`. A click event on a
     private page keeps the same interface text in `$el_text` and the
     element chain, and loses the rest (`scrubEvent`).
   - The recorder (`posthog-js/dist/posthog-recorder`, 66 KB gzip) downloads
     only for a recorded session.
   - The privacy policy (`/legal`, cookies section) and the PostHog row in
     `packages/shared/src/subprocessors.ts` describe this. Change them with
     the rules.
8. **A person's events only.** Route events go through `capturePersonEvent`
   (`projects/routes/product-events.ts`): an agent's session token, an API
   key, a service account or an OAuth app sends nothing. Server-side session
   and turn events count only sessions with `initiator_type = member`. One
   exception, decided 2026-11-20: the `setup_*` events accept a session's own
   token, because a person often asks the Kortix agent to run the setup. They
   count as the person who started the session, with `agent = kortix`, and
   only when `initiator_type = member`.
   Second exception, decided 2026-12-03: the adoption events
   (`connector_added`, `connector_connected`, `trigger_created`,
   `artifact_published`, `artifact_shared`) count agents too, because agents
   do most of that work. They go through `captureActorEvent`
   (`analytics/actor-event.ts`) and carry `actor`:
   - `person`: a browser sign-in or a personal CLI token.
   - `agent`: a session's own token in a session a person started
     (`initiator_type = member`). The event counts for that person.
   - `automation`: a session's own token in a trigger, channel, API or system
     session. The event counts for the account's earliest owner.
   An API key, a service account or an OAuth app still sends nothing.
   Third exception, decided 2026-12-11: `bot_message_posted` (a message joined
   a Bot chat's DM) counts both sides of the chat. A person's prompt goes
   through `capturePersonEvent`; an agent's `kortix board post` (a session's
   own token) goes through `captureActorEvent`; the turn-end post the platform
   writes counts for the person whose chat it is, as `bot_task_ready` does.
   Counts only: `author`, `via` (`person`, `cli`, `auto`) and `bot_kind`,
   never the text or a file name. `via`, not `source`: both capture paths set
   `source` to the request surface.

## Mobile app (decision 2026-11-30)

- `posthog-react-native` with `persistence: 'memory'`: no analytics id stays
  on the phone, as on the web without consent. Before sign-in every launch is
  a new anonymous visitor; a signed-in person starts with their user id
  (`bootstrap`), so no anonymous id is merged per launch.
- No session replay and no tap autocapture. Screens, app opens and sign-in
  events only. A `before_send` drops every event outside `MOBILE_EVENTS` plus
  `$screen`, `$identify` and `$set`.
- The SDK's lifecycle events (`Application Installed`, …) are off: with memory
  persistence every launch would read as an install. `app_opened` replaces
  them. Store installs come from App Store Connect and the Play Console.
- The SDK reads the project config once per launch (`GET
  /array/<key>/config`, no person id). posthog-react-native 4.88.0 has no
  switch for it; feature flags, surveys and push registration are off.
- The app is login-only: a new person who signs in with Apple or Google on
  the phone is signed out (`lib/auth/mobile-admission.ts`). `auth_rejected`
  counts those, anonymously.
- `posthog-react-native`, `expo-application` and `expo-localization` are
  native dependencies: a change to them needs a store build, not OTA.

## Events

| Event | From | Fires when | Properties |
|---|---|---|---|
| `$pageview`, `$pageleave`, `$autocapture` | web | navigation, clicks | scrubbed URL, `environment`, `platform` (`web`/`desktop`), `app_version` |
| `$screen` | mobile | a route change (`AnalyticsScreens` in `app/_layout.tsx`) | `$screen_name` (the route file: `/projects/:id/sessions`), `environment`, `platform` (`ios`/`android`), `app_version` |
| `app_opened` | mobile | the app comes to the foreground | `launch` (`cold`, `resume`) |
| `auth_completed` | mobile | a sign-in started in this launch finishes and the app lets the person in (a restored session does not count) | `kind` (`signup`: the account is under 10 min old, a web registration handed back; else `login`), `method` (apple, google, github, email, sso, other) |
| `auth_rejected` | mobile | a new person signed in with Apple or Google on the phone and the app signed them out (login-only) | `method`, `reason` (`no_account`) |
| `cta_signup_clicked` | web | a sign-up button on a marketing page | `location`; `source` on a page that names its buttons (`story-<slug>-bar`, `story-<slug>-end`, `stories-bar`) |
| `demo_opened` | web | the demo form opens ("Book a call", "Talk to sales") | `source` (the button; `request-demo` when unnamed), `location` |
| `demo_requested` | web | the demo form was stored (`/api/demo-request` 2xx) | `source`, `qualified`, `location` |
| `demo_booked` | web | a call was booked in the form's calendar | `source`, `location` |
| `story_progress` | web | a scroll story (`/stories/<slug>`) passed 25, 50 or 75 % of the way to its last frame, or its last frame shows (100); once each per page view | `story` (slug), `percent` |
| `auth_completed` | web | the browser lands after sign-up or sign-in. `signup`: the account is under 60 s old, or this is its first sign-in (no `terms_accepted_at` yet) within 7 days. `auth_event` stays in the URL until PostHog has the event (`auth-event-tracker.tsx`) | `kind` (`signup`/`login`), `method` |
| `signup_question_answered` | web, mobile | a new person answers or skips one of the two questions that open the setup, before their workspace exists (`features/workspace/new/signup-questions.tsx`); sent on the click. The app asks only `heard_from`, on `/new` (`apps/mobile/components/projects/HeardFromQuestion.tsx`). Changing an answer sends it again | `question` (`heard_from`, `use_case`), `answer` (the option's id, or `skipped`) |
| `signup_chat_step` | web | the onboarding chat (experiment `signup-chat`, `apps/web/src/features/workspace/signup-chat/`) shows, takes, skips or re-opens a question. `pay` + `shown` is "saw the card form" | `step` (`work`, `company`, `job`, `tools`, `heard_from`, `pay`), `action` (`shown`, `answered`, `skipped`, `changed`, `faq`, `card_failed`, `hosted_page`, `finish_document`, `closed`), `question`, `reason`, `decline_code`, `audience`, `work_email`, `draft`, `via` (on `pay`: `document` or `questions`). `finish_document`: the document's button, straight to the card, `step` is the question on screen; `heard_from` is then asked after the card (`signup_question_answered`), the tools in the first chat. `closed`: the daily AI limit is spent, the usual setup takes over. `card_failed` has a `reason`: `load` (no form), `incomplete` (a field is empty or wrong, nothing was sent), `declined` (refused, with Stripe's `decline_code`), `unconfirmed` (a failed captcha or 3-D Secure: Stripe gives the browser no code, the SetupIntent's `last_setup_error` says which), `error` (the call failed). Before 2027-01 all but `load` read `declined`. `hosted_page`: after `unconfirmed` or `error` they chose Stripe's own page. Never what a person typed |
| `onboarding_chat_generated` | API | one AI answer of that chat finished, failed or was stopped: Kortix pays for it, before there is a card | `kind` (`suggest`, `draft`), `status` (`ok`, `error`, `stopped`), `model`, `input_tokens`, `output_tokens` (estimated when the answer was cut off), `searches`, `search_cost_usd`, `cost_usd` (AI and searches), `duration_ms` |
| `onboarding_step_viewed` | web | a step of the workspace setup shows (`packages/ui/src/workspace/home/workspace-onboarding-wizard.tsx`), also when the person comes back to it or reloads. The last one a person sent is where they left. For a new person the two `signup_question_answered` questions come before it and `checkout_started` after it | `step` (`profile`, `chat`, `apps`, `connect`, `invite`; `model` was a step until 2026-12-14), `position`, `total` (both count the question asked before the wizard, when there is a trial Checkout) |
| `onboarding_setup_skipped` | web | "Skip setup" in the workspace setup stamped the workspace onboarded from a step before the last (`workspace-onboarding-wizard.tsx`, KRTX-5545). Only a setup with no trial Checkout offers it. Sent once, after the stamp; a refused stamp sends nothing. The first chat then waits for the person to send | `step`, `position`, `total` (the step it was pressed on) |
| `screen_ready` | web | an app screen (signed-in and token pages; Speed Insights covers the rest) shows its data, once per navigation (`lib/analytics/screen-timing.ts`): the React Query reads behind it settled (no request for 0.5 s), or, on the session screen, the saved conversation is visible. A new session, a fully cached screen, a hidden tab and anything over 60 s send nothing; a screen that never settles sends `screen_stalled` instead | `screen` (route template, `/workspaces/:id`), `duration_ms`, `navigation` (`load`: from the browser's navigation start; `route`: from the in-app route change), `fetches` (React Query fetches it took) |
| `screen_stalled` | web | an app screen never showed its data (`lib/analytics/screen-timing.ts`): its reads were still in flight 60 s after it opened, or when it was left 10 s or more after it opened. The session screen, which polls on purpose, never sends it. A separate event so the `screen_ready` charts (Kortix · Speed) hold only screens that showed their data | the `screen_ready` fields (`duration_ms`: when it was given up), `in_flight` (requests still running), `token_wait_ms` (how long the auth token read every API request waits on had been pending; long means the requests never left the browser) |
| `setup_prompt_copied` | web | a Loopmaxxing copy button (or its C key) put the setup prompt on the clipboard | `template` (the one the prompt names, else `none`), `method` (`button`/`key`), `location` |
| `agent_setup_cta_clicked` | web | "Set up with your coding agent" on the homepage opened its dialog (`features/marketing/agent-setup/agent-setup-cta.tsx`); once per click | `source` (`homepage`), `page_path`, `prompt_version` |
| `agent_setup_prompt_copied` | web, docs | the general-purpose setup prompt reached the clipboard (a refused write sends nothing): the homepage dialog, or the docs quickstart (`blume-components/SetupPrompt.astro`, see below) | `source` (`homepage`, `docs`), `page_path`, `prompt_version` |
| `demo_requested` | web | the demo form was stored (`/api/demo-request` 2xx; `features/contact/demo-qualifier-modal.tsx`). Browser only: an ad blocker drops some, so `kortix.contact_forms` holds the count and this event splits it by campaign | `source` (the button: `story-<slug>-end`, `stories-bar`, `pricing`), `qualified`, `location` |
| `demo_booked` | web | a call was booked in the demo form's Cal.com calendar. Browser only, as above | `source`, `location` |
| panel events (`panel_opened`, …) | web (`@kortix/ui`) | session panel and conversation UI | `source`, `kind`, `count` |
| `user_signed_up` | API | a new person's first `GET /v1/accounts` with no workspace (`accounts/core/signup-event.ts`) | `method` (email, google, github, apple), `invited` (an invitation to the email was open at sign-up), `source` (since 2026-11-30); `signup_*`: where they came from, when known (Campaign attribution below); sets the person property `signup_kind` (`invited`, `self_serve`) and the same `signup_*` once |
| `account_created` | API | an account, owner membership and owner role were persisted (`accounts/core/create-account.ts`); fixed event uuid per account, not signup or invited join | `account_id` |
| `user_logged_in` | API | a CLI device login or a headless sign-in (not a token refresh) | `method` |
| `project_created` | API | a project is provisioned or linked | `origin` (blank, template, github_import; `marketplace` until 2026-11-20), `provider` (`none`: a workspace created with no repository, its config on its config volume), `source` (provisioned projects, since 2026-11-30) |
| `session_created` | API | a person creates a session (not triggers, channels, agents) | `session_id`, `source`, `with_prompt` |
| `session_started` | API | the session's runtime answers a person's open for the first time in one boot: first open, every wake after sleep, every restart. It counts boots, not sessions. Since 2026-12-07 it waits (up to 60 s) for the new box's own boot report, so it carries the boot's steps | `provider`, `boot_ms`, `path` (new, wake, restart), `image`, `volume`, `attempts`, `initial_prompt`, and the steps in "Session speed records" below |
| `reply_started` | API | a prompt to a person's session (`initiator_type = member`) showed its first output, once its speed record is complete (2026-12-07) | `path` (new, running), `client`, `delivery`, `woke`, `model`, `provider`, `first_output` (text, thinking, tool), `gateway_missing`, and the steps in "Session speed records" below |
| `session_restarted` | API | a person restarts a session | `provider` |
| `session_stopped` | API | a person's session's sandbox stops | `reason`, `active_ms` |
| `prompt_sent` | API | a person sends a prompt: the prompt POST, or inside the session create (workspace home, mobile, sessions board) | `model` (`default` = the project default), `attachment_count`, `at_create` |
| `turn_completed` | API | an agent turn of a person's session ends | `status` (ok, error, aborted), `end_reason`, `duration_ms` |
| `secret_created` | API | a new project secret (never its name or value) | `name_kind` (provider, other), `strategy` |
| `provider_configured` | API | an LLM provider is connected: a key saved in the Models dialog (`POST /v1/accounts/:id/secret-resources`, uuid from the key id), a key through the old project-secrets route, a ChatGPT or OpenCode device login, a Claude login | `provider` (a catalog id; a custom provider is `custom`), `method` (api_key, oauth, subscription); `backfilled: true` on the keys saved 2026-11-06 → 2026-12-02 before the dialog route sent it |
| `provider_verified` | API | a provider credential check | `provider`, `state` |
| `model_changed` | API | a person switches a session's model | `from`, `to`, `live_push` |
| `connector_added` | API | a connector is added through the API (never its slug, name or URL) | `provider`, `app` (our catalog id: gmail, linear, slack; `custom` for a server or API the customer named), `actor` |
| `connector_connected` | API | a connector finishes connecting | `method` (credential, oauth, oauth2_client), `provider`, `app`, `actor` |
| `trigger_created` | API | a trigger appears, once per workspace and trigger (never its slug) | `type`, `via` (`api`: the triggers route, with `actor`; `manifest`: a kortix.yaml sync, no `actor`, counted for the account owner) |
| `trigger_fired` | API | a trigger started or queued a run (account owner) | `fire_source`, `status`, `deduped` |
| `app_deployed` | API | an app deployment is queued | `app_kind`, `hosting_provider`, `actor_type` |
| `artifact_published` | API | files become an artifact (once per artifact) | `type`, `kind`, `visibility`, `via` (new_files, existing_path), `actor` |
| `artifact_shared` | API | an artifact reaches more people: a wider visibility or people added | `type`, `kind`, `from`, `to`, `people_added`, `actor` |
| `artifact_viewed` | API | a person other than its creator opens it (once per person, artifact and UTC day; session tokens send nothing) | `type`, `kind`, `visibility`, `by_agent` |
| `trigger_usage_daily` | API (worker) | one per workspace, trigger kind and UTC day with any count | `kind`; `runs`, `succeeded`, `failed`, `not_started`, `skipped`, `no_credits`, `no_model`; state: `enabled`, `paused` |
| `connector_usage_daily` | API (worker) | one per workspace, provider and app and UTC day | `provider`, `app`; `calls`, `ok`, `denied`, `error`, `approval`, `added`; state: `installed` |
| `app_usage_daily` | API (worker) | one per workspace and UTC day | `deploys`, `ready`, `failed`, `by_agent`, `by_person`, `refreshes`, `apps_created`; state: `apps`, `apps_running` |
| `artifact_usage_daily` | API (worker) | one per workspace and UTC day | `published`, `by_agent`, `docs`, `pages`, `visibility_changes`; state: `artifacts`, `shared`, `public` |
| `feature_flag_toggled` | API | a project feature flag is set or cleared | `key`, `enabled` |
| `billing_gate_hit` | API | a person is refused for billing by an API route. The web app checks the balance first and opens the billing modal without a request, so most web blocks never reach it: `billing_modal_shown` counts them | `reason` (the legacy 402 code), `where` (session_create, session_start, prompt, model_switch, dictation) |
| `billing_modal_shown` | web | the billing modal opened, once per open, when its view is known (`features/billing/global-upgrade-modal.tsx`) | `view` (plans, subscribe, raise, plan, topup, payment_failed, member), `trigger` (what opened it: `UpgradeTrigger` in `upgrade-dialog-store.ts`), `billing_state`, `account_id` when the opener named it |
| `billing_modal_clicked` | web | a control in the billing modal was pressed | `action` (subscribe, raise, cut, keep, continue_free, talk_to_sales, update_card, top_up_instead, switch_to_monthly, copy_owner_link, portal), `view`, `trigger`, `billing_state`, `account_id`, `amount_usd` for a plan amount |
| `checkout_started` | API | a Stripe checkout is created. With `embedded: true` the onboarding chat opened it by itself, with no click: never compare it with a clicked one | `kind`, `tier`, `amount_usd`, `embedded` |
| `subscription_activated` | API | a plan becomes active (Stripe or app store). With `signup_trial: true` it is **card connected**: a new person put a card in on the signup trial's Checkout (`stripe-checkout-webhooks.ts`). No money yet. One per subscription (`dedupeKey`) | `tier`, `amount_usd` (per month), `store`, `via`, `signup_trial`, `billing_period`, `previous_tier`, `reminders_sent` (signup trial, Checkout opened since 2026-12-17: how many `trial_reminder_sent` emails came before the card; > 0 = came back after a reminder) |
| `trial_reminder_sent` | API | a reminder email went to a person who left the signup trial Checkout without a card (`billing/services/signup-trial-reminders.ts`, leader job `signup-trial-reminders`): an hour after the Checkout, then a day after reminder 1, never more. One per account and step (`dedupeKey`) | `step` (1, 2) |
| `trial_reminder_clicked` | web | the reminder email's button landed (`SignupTrialReturnWatcher`, `?signup_trial_resume=<account>&trial_reminder=<step>`), right before the trial Checkout opens again. Sent by beacon | `step`, `account_id` |
| `trial_converted` | API | a trial's first charge was paid (`webhooks.ts`, `invoice.paid`): the 7-day trial ran out and Stripe billed the plan, or a plan pick ended the trial early. One per subscription | `via` (`trial_end`, `plan_pick`), `tier`, `amount_usd` (charged), `monthly_usd`, `signup_trial`, `store` |
| `payment_failed` | API | Stripe could not charge a plan's invoice (`webhooks.ts`, `invoice.payment_failed`, the account's current plan only). One per attempt: Stripe retries a declined invoice, and a later retry can still pay. `trial_charge = true` with `attempt = 1` counts each trial whose first charge was declined | `trial_charge`, `via` (`trial_end`, `plan_pick`, null), `attempt`, `will_retry` (false = the last try), `failure_code` (`card_declined`, …), `decline_code` (the bank's reason: `do_not_honor`, `insufficient_funds`, …), `billing_reason`, `tier`, `amount_usd` (due), `monthly_usd`, `signup_trial`, `store` |
| `subscription_cancelled` | API | a plan ends: a cancel, the charge retries run out, or the account is deleted. A signup trial that ends unpaid has `paid: false`: a lost trial, not churn | `store`, `previous_tier`, `amount_usd`, `signup_trial`, `paid`, `reason` (`account_closed` when the account was deleted) |
| `credits_topped_up` | API | a one-off credit purchase is paid. Since 2026-11-09 only Enterprise and accounts with the `canPurchaseCredits` override may buy one | `amount_usd`, `store` |
| `plan_raised` | API | a paying plan's monthly amount was raised and its prorated charge was paid (`proration-grants.ts`, after the invoice-keyed grant; `setPlan` and `invoice.paid` report it once) | `charged_usd`, `monthly_usd` (the new amount), `store` |
| `member_joined` | API | a person joins a workspace someone else made | `via` (invite, auto_claim, direct_add, project_invite, access_request), `role` |
| `setup_started` | API (CLI) | `kortix plan`, step 1 of /setup.md: a setup run starts (once per `setup_id`) | `has_workspace`, `has_manifest` |
| `setup_template_added` | API (CLI) | `kortix templates add` inside a setup run | `template` |
| `setup_onboard_run` | API (CLI) | each `kortix onboard` inside a setup run | `exit_code`, `phase_<name>` (done, skipped, waiting_on_person, failed), `wait`, `waited_s`, `duration_s`, `steps_left`, `connectors`, `secrets`, `sandbox_templates`, `slack`, `project_id` |
| `setup_ready` | API (CLI) | the first green `kortix onboard` or `kortix doctor --loops` of a run (once per `setup_id`) | `via`, `minutes_since_start`, `project_id` |

The four `setup_*` API events come from the CLI through `POST /v1/cli/setup-events`
(`apps/api/src/cli/setup-events.ts`, closed schema, 20 a minute per person) and
`apps/cli/src/setup-telemetry.ts`. Each carries `setup_id` (one guided setup:
`kortix plan` starts it, it ends 24 hours after its last event), `agent` (the
coding agent, from `AI_AGENT`, `CLAUDECODE` and each tool's marker; the API
sets `kortix` for a session's own token) and `cli_version`. Inside a Kortix
session the CLI sends with the session's token, and the route counts the
event for the person who started the session (rule 8). The token of a
trigger, channel, API or system session gets `202 {accepted: false}`. Outside a run the CLI sends nothing; `DO_NOT_TRACK=1` or
`KORTIX_TELEMETRY=0` turns it off.

### Daily usage summaries

Agents create most triggers and connectors by writing kortix.yaml, and they
call connectors about 1.4 M times a month. One event per call would pass the
free plan's 1 M events a month, and the manifest path has no request to hang
an event on. So the worker job `product-usage-daily` reads the tables once a
day and sends one `*_usage_daily` event per workspace (and label) with counts:

- It runs on the worker's leader, every hour, and sends the latest UTC day
  that closed 2 hours ago. The marker `analytics.usage_daily.last_day` in
  `kortix.platform_settings` holds the last day sent. A missed day is sent on
  the next run, one day per tick; the first run backfills 30 days.
- Each event's timestamp is noon UTC of its day, its uuid is fixed per day,
  workspace and labels (a resend is dropped), and it counts for the account's
  earliest owner. Properties: `project_id`, `day`, `latest`, the labels, the
  counts. A zero count is left out.
- State counts (how many triggers are enabled now, connectors installed, apps
  running, artifacts that exist) ride only on the latest day: `latest: true`.
  A backfilled day carries flows only.
- Built-in reflector triggers (`memory-reflector`, `harness-reflector`) are
  left out; the workspace `computer` connector is left out of `added` and
  `installed`.
- A Composio app id is named only when 3 or more accounts use
  it; else `app` is `other`. An MCP server is named by our MCP catalog entry
  for its URL, else `custom`. The slug, name and URL are never sent.
- A trigger run is refused for credits or for the model when its error
  matches the gates' own copy, as `projects/session-lifecycle/dead-letter-cause.ts`
  does.
- The job starts only where `POSTHOG_PROJECT_KEY` is set (prod).

Request-driven events carry `source` (web, cli, mobile, desktop; `agent` for
a session's own token, which counted as `cli` before 2026-12-03). The client
names itself in `X-Kortix-Client-Version`: the web app sends `desktop/…`
inside the desktop shell (`isDesktop()`), so before 2026-11-30 desktop API
events read `source: web`. API events
that two code paths can report carry a fixed uuid (`dedupeKey`), and the
Stripe activation and credit grant report only when their keyed wallet grant
was not a replay.

### The general-purpose setup prompt (KRTX-5433)

- One prompt, `setupPromptFor` in `packages/shared/src/setup-guide.ts`,
  renders on the homepage dialog and in the docs. `prompt_version` is
  `SETUP_PROMPT_VERSION`: an 8-hex fingerprint of the production prompt. It
  changes by itself when the words change, so a chart can split by wording.
- The two events carry no prompt text, no query string and nothing the visitor
  typed. Event names and properties come from `AGENT_SETUP_EVENTS` and
  `agentSetupEventProperties`, shared by both surfaces.
- The docs site (Blume, `/docs`) has no posthog-js. `SetupPrompt.astro` sends
  its one event to `/ingest/i/v0/e/` with the key `posthogProjectForHost`
  picks for the host (`packages/shared/src/posthog-projects.ts`, the same map
  the web app uses). It writes no cookie and no storage. It reuses the
  visitor's id only when posthog-js stored one with consent; otherwise the id
  lasts one page view and `$process_person_profile` is false. `$lib` is
  `kortix-docs`. Production drops bot traffic, as posthog-js does.
- Report: Kortix · Setup, "Coding-agent setup: clicks and copies by source"
  (events and unique visitors) and "Coding-agent setup per day, by source".
  The same numbers in HogQL:

  ```sql
  SELECT event, properties.source AS source, count() AS events,
         count(DISTINCT distinct_id) AS visitors
  FROM events
  WHERE event IN ('agent_setup_cta_clicked', 'agent_setup_prompt_copied')
    AND properties.environment = 'production'
    AND timestamp >= now() - INTERVAL 30 DAY
  GROUP BY event, source ORDER BY event, source
  ```

  Without cookie consent a visitor's id lasts one page view, so `visitors` is
  an upper bound.

## A/B experiments

An experiment is a PostHog multivariate flag (`control` plus the test arms)
and a `posthog_experiment` on it, both in `infra/posthog/experiments.tf`. Its
README section "Experiments" lists them and holds the launch steps.

- The web asks for the person's arm with `useExperimentVariant(key, { enabled })`.
  It returns `{ variant, deciding }`: while `deciding`, show a loader, never
  control, or a person sees one arm turn into the other.
  The `EXPERIMENTS` map in `experiments.ts` names each flag key once.
- Reading the arm is the exposure (`$feature_flag_called`). Pass `enabled`
  only on the screen the experiment changes, so people it never reaches do
  not count.
- The arm is read only from flags for the signed-in person's own id, never
  for an anonymous id that `identify` replaces. Flags that do not answer in
  4 s give control and no exposure.
- The metric events are API events on the same person (rule 3). Write the
  experiment's metrics against them, never against a browser click.
- The flags live in the production project only (rule 4), so local, dev and
  staging show control. To see an arm on any host, sign in, then (a sign-in
  clears `kortix:` keys) `localStorage.setItem('kortix:experiment:<flag>', '<arm>')`
  and reload. A forced arm reads no flag: no exposure, the tester never counts.
- Launch only after the code that reads the flag is live in production: the
  flag stays `active = false` until then.

| Flag | Ran | Question | Primary metric |
|---|---|---|---|
| `signup-workspace-name-step` | 2026-12-17 to 2026-12-21, stopped early by decision: control stays, the step and its event `onboarding_workspace_named` are gone from the code | Does a "Name your workspace" step right before the trial card change how many people add the card? | `subscription_activated`, `signup_trial = true` |

## Activation funnels

The Kortix · Activation dashboard has two funnels, both inside 24 h. A
completed turn is `turn_completed` with `status = ok`: a failed turn (no
model, a plan refusal) also fires `turn_completed`.

| Funnel | Steps |
|---|---|
| Self-serve | `user_signed_up` (`invited` ≠ true) → `project_created` → `provider_configured` (optional step) → `session_created` → `prompt_sent` → `turn_completed` ok |
| Invited | `member_joined` → `session_created` → `prompt_sent` → `turn_completed` ok |

- `provider_configured` is optional because only the Free plan needs a
  connected provider: it cannot use Kortix models (`plan_upgrade_required`).
  A paid plan skips the step and still counts.
- Before 2026-12-02 a key saved in the Models dialog sent no `provider_configured`, so the step counted only ChatGPT and Claude logins (about 40 % of the people who connected a model). 306 keys from 2026-11-06 to 2026-12-02 19:22Z were backfilled from prod `account_secret_resources` with the live event's uuid; the keys saved between that time and the release that ships the fix are backfilled the same way after the release. A second run sends no duplicate: the uuid is the same.
- The funnels use `session_created`, not `session_started`: one session boots
  many times.
- An invited person never creates a workspace, so the self-serve funnel would
  count them as lost at `project_created`.

## Campaign attribution

PostHog stores the first campaign a person arrived with as person properties
(`$initial_utm_source`, `$initial_utm_campaign`, `$initial_gclid`,
`$initial_fbclid`, `$initial_referring_domain`, …). Every later event, including
`subscription_activated` from the API, can be broken down by them. Ad platforms
that add a click id (`gclid`, `fbclid`, `msclkid`, `li_fat_id`, `ttclid`) need
no tagging beyond their own auto-tagging.

### Where a sign-up came from: `signup_*`

Use `signup_source` for sign-ups, not `$initial_*`. Without cookie consent the
first visit lives in memory only, and the trip through Google starts a new
document. Until 2026-12-14 most web sign-ups therefore had
`$initial_referring_domain = accounts.google.com` or no source at all.

The sign-in page therefore carries the source itself
(`apps/web/src/lib/analytics/signup-source.ts`). Google and SSO bring it in the
callback URL, an email sign-up in the form. The server writes it once to
`user_metadata.signup_source`, and the API puts it on `user_signed_up` and once
on the person:

| Property | Value |
|---|---|
| `signup_source` | `signup_utm_source`, else `signup_referrer` |
| `signup_referrer` | host of the site that sent them, or `direct` |
| `signup_landing_path` | the first page they opened (a private path as its route template) |
| `signup_utm_source`, `_medium`, `_campaign`, `_content`, `_term` | the tags of that page. An untagged Google or Microsoft ad click counts as `google` / `bing` + `cpc` |

Rules:

- Nothing is stored in the browser. A visitor who rejected analytics carries
  nothing. A click id is never carried.
- Our own hosts, Google sign-in and Stripe are never a source. Such a visit has
  no `signup_source`: not known, which is not the same as `direct`.
- With analytics consent the first visit PostHog remembers counts, when it
  names a site or a campaign.
- `user_metadata` is writable by its owner: every reader passes it through
  `cleanSignupSource` (`@kortix/shared/signup-source`). Telemetry only.
- Sign-ups before the release that shipped this have no `signup_*`. Read
  `$initial_*` for them.

### Google Ads conversions

Google Ads counts these conversions, uploaded from PostHog by the destination
"Google Ads Conversions" (template `template-google-ads`, import from clicks).
A person cannot use the app before the card is in, so the card is the goal the
campaigns bid on (decision 2026-12-14); the sign-up is only observed.

| Google Ads conversion action | PostHog event | Consent read from | Role |
|---|---|---|---|
| Card connected (PostHog) | `subscription_activated` (a signup trial or a paid plan; the API sends it from the Stripe webhook) | `person.properties.ad_consent` | primary |
| Sign-up (PostHog) | `auth_completed` with `kind: signup` | `event.properties.ad_consent` | secondary |
| Call booked (PostHog) | `demo_booked` | `event.properties.ad_consent` | primary |

All three rows are live since 2026-12-14 (v0.18.14 writes
`person.properties.ad_consent`). Test a mapping with mocked calls only
(`cdp-functions-invocations-create`, `mock_async_functions: true`): a real
upload with a fake click ID marks the conversion "Misconfigured" in Google Ads
("Unparseable gclid").

The upload matches the ad click by its click ID. The destination reads
`event.properties.gclid` first, then the person's `gclid` and `$initial_gclid`
(the same order for `gbraid` and `wbraid`). Read the event first: posthog-js
keeps the landing page's campaign parameters on later events of the visit, but
the person gets them only after the sign-up merge. Measured 2026-12-11 over 30
days: 14 of 17 tagged sign-ups carried `utm_source` on `auth_completed`, and
only 3 had it on the person at that moment. An event without a click ID is not
sent. The email field stays empty, so no hashed email goes to Google. The
destination drops internal and test users (the project's test-account filter).

Both send only events with `ad_consent: granted` (decision 2026-12-11). Every
web event carries `ad_consent` (`granted`, `denied`, `unknown`), read from the
CookieYes `advertisement` category (`readAdConsent` in `posthog-config.ts`).
A server event cannot read the banner cookie, so the web also writes the answer
to the person (`adConsentPersonProperty`: at sign-in, on every page load of a
signed-in person, and when they change it). `unknown` is never written: a
second browser that was never asked keeps the earlier answer.
A visitor who rejected or never answered the advertising category is never
sent to Google. The sign-up is the web event, not `user_signed_up`: the API
cannot read the banner cookie. GTM cannot fire these conversions because it
never loads on signed-in pages.

### Website visitor identification (RB2B for the US, Leadfeeder for the EU)

RB2B (Retention.com, US; decision 2026-12-11) names the company behind a
kortix.com visit, and for a US visitor the person's business profile. It posts
each visit to the team's Slack channel; the RB2B dashboard (app.rb2b.com) lists
them too. Leadfeeder (Dealfront, EU) covers Europe: it names only the company
behind a visit, from its IP address, never the person. Its Web Visitors app
(app.leadfeeder.com) lists the companies and their pages. A person found at
such a company later is a research lead, never the visitor: never record or
present one as the person who visited. Neither is a PostHog event nor a DPA
subprocessor: neither sees a signed-in page.

- The loader is `components/analytics/visitor-identification.tsx`.
  `ConsentGate` mounts it, so it runs only on marketing pages where the
  CookieYes banner shows. Never on a signed-in page, /auth or in the desktop
  app.
- `visitorIdentificationMayLoad` in `lib/analytics/visitor-identification.ts`
  decides for both: host `kortix.com` or `www.kortix.com`, and the CookieYes
  `advertisement` category granted. GTM's consent defaults grant it in the US
  and deny it elsewhere until the visitor accepts. Dev, staging and previews
  never load them.
- One run of the RB2B script sends one page view, ~3 s after it loads. A
  client-side route change replaces the script element. Leaving the marketing
  pages calls `window._rb2bCleanup()`, so an unsent visit never carries the
  next page's URL.
- Leadfeeder loads once and counts every URL change by itself (its SPA
  tracking). Leaving the marketing pages, or withdrawing consent, calls
  `ldfdr.optOut()`: it sends nothing while its `ldfdr_opt_out=1` cookie is
  set. Back on a marketing page with consent, the loader calls `optIn()` and
  `pageview()` (`leadfeederStep`).
- `LEADFEEDER_TRACKER_ID` holds the tracker id of the Leadfeeder account
  (created 2026-12-17 with Google sign-in, website `kortix.com`; a 14-day
  trial, then the free plan: 100 companies, 7 days of history). `null` turns
  Leadfeeder off. The id is the argument at the end of its tracker snippet.
  "Track form submissions" stays OFF: it names the person who sends a form,
  and the privacy policy says Leadfeeder never learns who you are. Under
  Traffic filtering, the hostname rules list `kortix.com` and
  `www.kortix.com`. Leave its consent mode off: the script loads only after
  consent anyway. Its
  Slack integration posts new companies to a channel; its API
  (api.leadfeeder.com, an `X-Api-Key`) lists them for a later research step.
  The key is a secret: never in this repository.
- The CSP `script-src` lists `ddwl4m2hdecbv.cloudfront.net` (RB2B),
  `b-code.liadm.com` (LiveIntent, which RB2B loads) and `sc.lfeeder.com`
  (Leadfeeder). Their other calls are `fetch` and images, which the CSP does
  not restrict. A blocked host shows as a `[csp-report]` warning in the web
  logs.
- The privacy policy (`/legal?tab=privacy`, section Cookies and analytics)
  names RB2B with its opt-out link and Leadfeeder. Change both together.
- Test the loaders locally with `NEXT_PUBLIC_VISITOR_ID_LOCAL=true` in
  `apps/web/.env.local`, then set the banner cookie by hand:
  `document.cookie = 'cookieyes-consent=' + encodeURIComponent('consent:yes,action:yes,advertisement:yes')`
  and dispatch `cookieyes_consent_update`. RB2B counts only hosts that
  contain kortix.com and Leadfeeder only the hosts of its hostname rules, so
  a local visit reaches neither account.
- In production, "Test script on website" on RB2B's Script page opens
  kortix.com with `?verifyge=true`; the script reports back and closes the
  popup. Outside the US, accept advertising cookies on kortix.com in that
  browser first, or the script never loads and the test fails. Leadfeeder's
  tracker settings show "Receiving data" within an hour of the first visits
  (the next day on the Lite plan).

Tag every link we publish. Lowercase, `_` between words, no spaces:

| Parameter | Meaning | Example values |
|---|---|---|
| `utm_source` | where the link sits | `youtube`, `x`, `linkedin`, `instagram`, `tiktok`, `newsletter`, `podcast`, `producthunt` |
| `utm_medium` | the kind of placement | `video`, `social`, `paid_social`, `cpc`, `email`, `partner` |
| `utm_campaign` | the launch or campaign | `launch_2026_11`, `promo_video_1` |
| `utm_content` | the variant, when there are several | `cut_30s`, `thumbnail_b`, `pinned_comment` |

Examples:

- YouTube video description:
  `https://kortix.com/?utm_source=youtube&utm_medium=video&utm_campaign=promo_video_1`
- The same video's pinned comment:
  `…&utm_content=pinned_comment`
- A paid Meta ad: `?utm_source=meta&utm_medium=paid_social&utm_campaign=launch_2026_11&utm_content=cut_30s`

A viewer who types `kortix.com` by hand arrives as `$direct`. The sign-up
question "How did you hear about Kortix?" catches them. Every new person sees
it first, before "What will you use Kortix for?" and the rest of the setup
(`apps/web/src/features/workspace/new/signup-questions.tsx`), and can skip
both. The answers are `signup_question_answered` events; the use case is also
saved on the workspace (`onboarding.use_case`). The "Kortix · Acquisition"
dashboard shows both, and how many people per source put in a card.

It replaces the PostHog popover survey "Acquisition: how did you hear about
us" (`survey sent`, 2026-10 to 2026-11-15). That survey waited for an URL with
`/projects` and for the workspace chooser. The app moved to `/workspaces` and
new people stopped seeing the chooser, so it got 0 answers from about 1,500
sign-ups in four weeks, and nothing reported it. Surveys are off in the web
app (`disable_surveys` in `posthog-client.ts`): a question we depend on is a
screen in the product, not a popover with a URL condition.

### Session speed records

Every prompt and every boot has one row in `kortix.session_timings`
(`apps/api/src/projects/speed/session-timings.ts`), kept 90 days. Each writer
adds its own steps to the row; the row goes to PostHog once, as
`reply_started` or `session_started`, when it is complete. All steps are
milliseconds.

| Prompt step (`reply_started`) | From | Is |
|---|---|---|
| `client_send_ms` | web, desktop | Send → the prompt request left (uploads, the session create) |
| `client_post_ms` | web, desktop | the prompt request → its answer |
| `queue_ms` | API | the prompt row stored → its delivery starts (burst window, the turn ahead of it, the boot claim) |
| `sandbox_wait_ms` | API | admitted → the box was ready (0 on a running box). A first prompt sent with the create waits from the create until the box claims it |
| `handoff_ms` | API | settings sync and the hand-off, until the box accepted the turn |
| `box_queue_ms`, `box_prep_ms` | box | the box accepted the turn → it started running → the model request left (config, attachments, context) |
| `box_model_wait_ms` | box | the model request left → the response headers |
| `gateway_prep_ms`, `model_first_byte_ms` | gateway | inside `box_model_wait_ms`: the gateway's own work, then the provider until its first byte |
| `first_output_ms` | box | response headers → the first text, thinking or tool call |
| `server_first_output_ms` | derived | the prompt row stored → the first output: `queue_ms` through `first_output_ms`, sent when the box's steps are in |
| `client_visible_ms` | web, desktop | Send → the reply's first content on screen |
| `network_and_render_ms` | derived | `client_visible_ms` minus every step above it on the path |

| Boot step (`session_started`) | From | Is |
|---|---|---|
| `row_ms`, `image_ms`, `volume_open_ms`, `rows_ms` | API | the sandbox row and tokens, the image check, the workspace volume, the rows after create |
| `platinum_ms` (`platinum_vm_ms`, `platinum_expose_ms` inside) | API | Platinum's create (new box) or start (wake) call, until the box runs; `platinum_running_ms` (wake) is the wait after the start call answered |
| `box_until_daemon_ms` | API and box clocks | the create answered → the daemon started |
| `box_daemon_start_ms`, `box_config_ms`, `box_runtime_start_ms`, `box_ready_ms` | box | the daemon's own boot marks, until the runtime is ready; `box_daemon_ms` is their total |
| `ready_seen_ms` | API | the box reported ready → a person's `/start` saw it |

Two facts split `box_config_ms`. `path_access`: the box holds its agent's view
of the config (Drive-style access), not the whole config. `config_source`:
`published` (the release the API signed at session create, no API call) or
`route` (the box asked the API). The time from a config or access change to the
box that applied it is `ms_since_change` on the API log line `[projects]
triggered config convergence finished`; `context` names the change
(`iam:assignment` is an access change).

- The web and desktop apps report their three steps through `POST
  /v1/workspaces/:id/sessions/:sid/prompt-timings` (`reportPromptTiming`,
  `startReplyTiming` and `observeReplyTiming` in `@kortix/sdk`). Only the
  person who sent the prompt may add to its row.
- `delivery` names how the API handed the prompt over: `drain` (the inbox
  delivered it to a running or woken box), `boot_claim` (the box took a web
  first prompt at boot), `initial_claim` (the box took the create's
  `initial_prompt` at boot: the CLI, a trigger, an eval).
- A web or desktop prompt waits up to 60 s for those steps; the worker sweep
  (`worker/jobs/session-timings.ts`) sends it without them after that. A CLI,
  mobile, trigger or channel prompt goes at its turn end.
- A boot nobody opens (a trigger, a channel, a CLI prompt without `/start`)
  keeps its steps in Postgres and sends no event: `session_started` means a
  person saw the session ready.
- Ids, the person and clocks stay in the row (`UNSENT_FACTS`); they are never
  event properties.

## Where to look

The dashboards are code: `infra/posthog/` (Terraform, state in S3; see its
README). They follow the design of the closed PR #7144.

| Question | Dashboard |
|---|---|
| Do new users reach a completed turn, and how fast? Self-serve and invited apart | Kortix · Activation |
| DAU/WAU/MAU, retention, stickiness, surface mix | Kortix · Engagement |
| Providers, key checks, prompts by model | Kortix · Providers & models |
| Boot time, active time, turn outcomes | Kortix · Sessions |
| How workspaces use triggers, connectors, apps and artifacts, and who does the work (person, agent, automation); secrets, flags, billing gates | Kortix · Setup & adoption |
| How long screens take to show their data, by continent, country and screen (`screen_ready`) | Kortix · Speed |
| Where a prompt's wait and a boot's time go, step by step (`reply_started`, `session_started`) | Kortix · Session speed |
| Visitors, referrers, UTM, landing pages, first-touch signups, sign-up question answers | Kortix · Acquisition |
| Each scroll story: visitors, how far they scroll (all, phone vs desktop), which button they press, demo opened → requested → booked, signups | Kortix · Stories |
| Cards connected (the number to move: last 7 days, per day, by sign-up source), card → first charge, first charges declined (`payment_failed`), trials that ended unpaid, card page reminder emails (sent → clicked → card, and per day); goals, visitor → paid, signup → paid, time to paid, billing gate → paid (by workspace), billing modal → paid (by trigger) | Kortix · Conversion |
| Does the setup prompt end in working loops, which coding agent ran it, where onboard stops | Kortix · Setup |
| One person's journey | PostHog → People → the person → Events |

Every insight sets `filterTestAccounts`: `environment = production`, and the
person is not in the cohort "Internal / Test users" (311084). Dev and
staging events go to the Kortix Dev project and never reach these charts.

### Kortix staff are out of every chart

- The cohort holds every person with `$internal_or_test_user = true`. Persons
  carry no email (rule 1), so the filter's email conditions match nobody: the
  flag is what excludes staff.
- The API sets the flag (`flagStaffOnce` in `shared/product-analytics.ts`): the
  first event of a person in each API process reads their email from
  `auth.users`, and a `@kortix.ai` or `@kortix.com` address sends one `$set`.
  PostHog gets the flag, never the email. Web events land on the same person,
  so they drop out too.
- Cohort membership is read when a chart runs, so a flag also hides the
  person's earlier events. The cohort is dynamic: a new flag counts after its
  next recalculation (hours).
- A teammate who uses a personal email: set `$internal_or_test_user = true` on
  their person by hand (PostHog → People → the person → Properties).
- 2026-11-19: 23 staff persons were flagged once by hand (prod `auth.users`
  ids on the two domains that PostHog knew, plus one personal account).

## PostHog project settings (set 2026-11-04, replay 2026-11-19)

- Session replay on. Recording domain `https://kortix.com`, 2 s minimum,
  console and network capture off, 30-day retention, no sample rate and no URL
  blocklist: the web client decides which sessions record and what they hide
  (rule 7). The project switch alone records nothing: the client starts
  every recording itself.
- Surveys on. Authorized URL `https://kortix.com` (toolbar, heatmaps).
- IP anonymization on; GeoIP country and city still resolve.
- Free plan hard limits: 1 M events a month. Past it PostHog drops events until
  the next cycle; nothing is billed. Add a card and a billing limit before
  traffic approaches it.
- A survey created through the API with `start_date` keeps its targeting flag
  inactive. Activate the flag (`PATCH /api/projects/334925/feature_flags/<id>/
  {"active": true}`) or launch from the UI.
- Data pipelines → Transformations: "Drop non-production events" drops every
  event whose `environment` is `dev`, `staging`, `local` or `preview` before
  it is stored (set 2026-12-07). It is the second guard behind rule 4.

## Kortix Dev project settings (set 2026-12-07)

- Organization "Kortix Dev", project 387053, EU Cloud, free plan: its own
  1 M events and 5,000 recordings a month, apart from production's.
- Session replay on: recording domains `https://dev.kortix.com`,
  `https://staging.kortix.com` and `http://localhost` (every port), the same
  minimum, masking and capture settings as production.
- Authorized URLs: the same three.
- Data pipelines → Transformations: "Drop production events" drops every
  event whose `environment` is `production` or `prod`, so the project agents
  read never holds a customer event.
- IP anonymization on.
- No dashboards. Query events directly (Verify an event, step 1).

## Where the key lives

- Web: `POSTHOG_PRODUCTION_KEY` and `POSTHOG_DEV_KEY` in
  `packages/shared/src/posthog-projects.ts`; `posthog-config.ts` maps each
  host to one of them. No hosting setting is involved.
- Mobile: the same key in `apps/mobile/lib/analytics/config.ts`, used only by
  a release build on `api.kortix.com`.
- API: `POSTHOG_PROJECT_KEY` in the Secrets Manager blobs (eu-central-1),
  mirrored in `apps/api/.env.<env>` (the dotenvx-secrets skill). `kortix-prod-env`
  holds the production key; `kortix-dev-env` and `kortix-staging-env` hold
  the dev key (added 2026-12-07). Unset = no server events.
- Agents: `POSTHOG_DEV_PROJECT_API_KEY` in `apps/api/.env` (the local profile)
  is a read key of the Kortix Dev project only. It cannot read production.

## PostHog MCP

`claude mcp add --transport http posthog https://mcp.posthog.com/mcp -s user`,
then `/mcp` in Claude Code to log in (OAuth, picks the EU region). It answers
analytics questions and edits insights, dashboards and surveys directly.

## Verify an event

Never point a test at the Kortix project. Test on dev or staging (they report
to Kortix Dev), on a local run with the dev key, or against a local capture
sink that logs what the API sends.

1. Dev or staging: do the action on `dev.kortix.com` or against
   `dev-api.kortix.com`, then read the event from the Kortix Dev project:

   ```sh
   KEY=$(dotenvx get POSTHOG_DEV_PROJECT_API_KEY -f apps/api/.env)
   curl -s https://eu.posthog.com/api/projects/387053/query/ \
     -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
     -d '{"query":{"kind":"HogQLQuery","query":"select event, timestamp, properties.environment, properties.$lib from events where timestamp > now() - interval 1 hour order by timestamp desc limit 20"}}'
   ```

   Web events take ~1 min to show. Replays: PostHog → Kortix Dev → Session
   replay, or `GET /api/projects/387053/session_recordings/`. A headless
   browser uploads no replay snapshots: test replay with
   `agent-browser --headed` (it uploads `/ingest/s/`) or a real Chrome.

2. Web, local: put the dev key (`POSTHOG_DEV_KEY`) or your own project's key
   as `NEXT_PUBLIC_POSTHOG_KEY=phc_…` in `apps/web/.env.local`. A localhost run
   reports only with this variable, as `environment=local`, and keeps bot
   traffic (scripted browsers) tagged `$browser_type: bot`. The production
   key is refused.
3. In the browser console run `localStorage.setItem('ph_debug', 'true')` and
   reload: posthog-js logs every event with its properties before it sends it.
4. Web, local, with a sink: also set `POSTHOG_INGEST_ORIGIN=http://127.0.0.1:<port>`
   in `apps/web/.env.local`. The `/ingest` rewrite then sends there. The sink
   answers `/array/<key>/config` and `/flags/` with
   `{"sessionRecording": {"endpoint": "/s/"}, "supportedCompression": ["gzip-js"]}`
   and logs every POST body (gzip; snapshot fields inside are gzip strings
   too). To prove replay masking, sign in as a user whose email, name and
   workspace name are unique strings, then search the logged `/s/` bodies for
   them: the count must be 0.
5. API, local: set `POSTHOG_PROJECT_KEY` (the dev key, your project, or any
   `phc_` value; never the production key) in `apps/api/.env.local`. Add
   `POSTHOG_HOST=http://localhost:<port>` (a sink that logs each `/batch/`
   body) to read what it sends without PostHog.
6. Mobile, without a device: `bun test lib/analytics/` in `apps/mobile` runs
   the real posthog-react-native against a sink and asserts every body. With
   the app: put `EXPO_PUBLIC_POSTHOG_KEY=phc_…` (your project) and
   `EXPO_PUBLIC_POSTHOG_HOST=http://127.0.0.1:<port>` in `apps/mobile/.env`;
   a dev build then reports as `local` to that host.
7. Desktop: the web client tags `platform: desktop` when the user agent holds
   `KortixDesktop`; a browser with that user agent against the local stack
   sends `X-Kortix-Client-Version: desktop/…`, and the API sink shows
   `source: desktop`.
8. Production: PostHog → Activity, filter `environment = production`. The
   dashboards apply the project's test-account filter by default.
