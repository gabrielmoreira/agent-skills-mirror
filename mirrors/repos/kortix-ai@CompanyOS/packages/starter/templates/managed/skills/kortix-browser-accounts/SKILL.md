---
name: kortix-browser-accounts
description: "The Agent browser, which the person watches live. A page needs no read of this skill: `agent-browser open <url>`, then `agent-browser snapshot -i` to act (`click @eN`, `fill @eN \"<text>\"`) or `agent-browser get text <css>` to read, chained with `&&` (each command costs a turn), ending with `&& kortix connectors call kortix-browser close`. When the person says open, visit, click, fill, submit, buy, book, sign in or screenshot, use it even for a text answer; any other read of a public page is scrape_webpage. A sign-in code, a captcha (unless `kortix connectors call kortix-browser status` shows captcha auto: the browser solves it; run `kortix connectors call kortix-browser wait_captcha` before the submit) or a payment confirmation needs no read either: `kortix connectors call kortix-browser request_human '{\"reason\":\"<one line>\"}'`, then end your turn. Load it only to add a Browser account for a site that needs the person's own sign-in (create_account), for a site that still blocks the browser, a page on this computer (localhost), or `Auto-launch failed: Plugin 'kortix'`."
metadata:
  kortix-feature-flag: platinum_browser
---

<skill name="kortix-browser-accounts">

<overview>
The **Agent browser** connector (`kortix-browser`) opens an Agent browser: a
browser in the cloud that the person watches live in the session's **Agent
browser** panel and can take over. A session has one browser at a time.

- **No account**: a fresh browser with no saved login. Use it for every site
  that needs no sign-in. `agent-browser open <url>` starts it by itself; it is
  often already running when you get there. It leaves through the datacenter
  network: the fastest, and most sites load. When status shows network auto,
  a site that blocks it moves to a residential address by itself.
- **An account** (`--account "<label>"`): a profile a person signed in to one
  site, for example "LinkedIn (alice@acme)". You never see the password, and
  your connection cannot read its cookies. List the accounts you can use:
  `kortix connectors accounts kortix-browser`.
</overview>

<use>
A site that needs no sign-in: drive the fresh browser with agent-browser at
once. No `open` and no `agent-browser connect` first.

```bash
agent-browser open https://example.com && agent-browser get title
```

- **Residential network, only for a site that blocks datacenter IPs** (a block
  page, a 403, "unusual traffic", or a travel, retail or social site that
  refuses the direct network): `kortix connectors call kortix-browser open '{"network":"residential"}' --secrets-to /tmp/browser.json`,
  then `agent-browser open <url>` again. It is slower and billed per GB: never
  by default.
- An account: `kortix connectors call kortix-browser open --account "<label>" --secrets-to /tmp/browser.json`
  (add `'{"minutes":60}'` for a task longer than the default 30 minutes, at
  most 240), then `agent-browser open <url>`: agent-browser in this session
  drives the account's browser. Do not `agent-browser connect` to it (that
  relaunches the browser for nothing). The CDP URL goes to the file; never
  print it.
- Then `agent-browser snapshot -i`, `click @eN`, `fill` as usual; `<reading>`
  below says which view of a page to take. Playwright:
  `chromium.connectOverCDP(url)` with the URL from the file, and use
  `browser.contexts()[0]`: it holds an account's sign-in.
- `Starting the Agent browser… (~N s)` (an answer that ends in `_starting`):
  run the same call again after the seconds it names. It picks up the same
  browser.
- Close it when the task is done: `kortix connectors call kortix-browser close`
  (with `--account "<label>"` for an account: what changed is saved into it).
  Closing an account returns agent-browser to the session's fresh browser,
  with its pages as you left them.
- While the person has control, your clicks and typing are refused; reading
  the page works. Wait, or ask them in the chat.
- `kortix connectors call kortix-browser status` (no `--account`): the
  session's browser now, the request you wait on, and `captcha`.
</use>

<reading>
Take the smallest view of a page that answers the step. On a large page a
full `snapshot` runs to tens of thousands of tokens.

- **To act:** `agent-browser snapshot -i`: the buttons, links and fields,
  with every ref a full snapshot has, at 30-70% of its size. Skip `-c` (no
  smaller with `-i`), `-d` (it drops buttons and links) and `-u` (up to 3x
  larger; `get attr @eN href` reads one link).
- **After an action on the same page:** `snapshot -i --delta` answers only
  what changed.
- **A long page:** `snapshot -i -s "<css>"` keeps one part (`main`, `form`,
  `#search`). Or act without a snapshot:
  `find role searchbox fill "<text>"`, `find role button click --name "<name>"`.
- **A dropdown** lists every option. Do not read them: `select @eN "<label>"`.
- **To read content:** `get text <css>` or `get text @eN` for one part (a
  table, a price, a verdict); `read --outline`, then
  `read --filter "<heading>"` for an article. Never a full `snapshot` to read.
- Judge the page from snapshots and text, not screenshots: a model that
  cannot see images gets nothing from one. Take a screenshot only to show
  the person.
</reading>

<person>
Some steps only the person can do: a sign-in code or two-factor prompt, a
payment or checkout confirmation, a consent only they may give, a captcha.
A captcha is never yours to solve: when status shows captcha auto the browser
solves it; otherwise call request_human at once. Never ask for anything else
you can do yourself, and never guess codes.

1. On the page that needs them:
   `kortix connectors call kortix-browser request_human '{"reason":"Sign in to Example"}'`
   (one line they read).
2. End your turn: say only what the person must do on the card (take over
   the browser in the Agent browser panel, then press Done); never mention
   timers, waking or schedules. Set no follow-up.
3. When they press Done, check the same tab (`agent-browser snapshot -i`),
   then continue.
</person>

<captcha>
Captcha solving is part of the Agent browser itself, never a separate app or
plugin: read it from `status` (or `open`). A captcha is never yours to solve:
when status shows captcha auto the browser solves it; otherwise call
request_human at once and tell the person, in one line: "Captcha solving
isn't on for this workspace yet, so it's over to you: tick the box on the card
and press Done." With `captcha: auto` the browser solves it (billed per
solve): never click the captcha, its box or its tiles. Before you submit the
form or press the button it guards, run
`kortix connectors call kortix-browser wait_captcha`: it answers once the
browser has solved it (`captcha_state: solved`: submit now, even if the box
still looks unticked), `failed` (request_human) or, after 45 s, `solving` (run
it once more). A submit while it is solving is refused by the site and costs a
second solve. Never read or download its images, or script its frame.
`captcha_last` names the latest challenge and how it ended.

- Cloudflare's "checking your browser" page: wait, reload once, then a fresh
  browser (close, open). Still there: request_human.
- A captcha on every page of a site: stop and tell the person the site
  refuses automation.
- Solve only on sites the person may automate.
</captcha>

<accounts>
A site that needs a person's sign-in: add the account yourself, private to
the person you work for. Never send them to Settings for it.

1. `kortix connectors call kortix-browser create_account '{"site_url":"https://www.example.com/login","label":"Example (alice)"}'`
2. Post the answer's `person_url` in the chat: the person signs in there
   (two-factor included) and presses Done. Never type their password.
3. End your turn: say only what the person must do (sign in, press Done);
   never mention timers, waking or schedules. Set no follow-up. After their
   Done, open it with `--account "<label>"`.

Check a sign-in on the account's own page, never on the login page. The
defaults fit (headless, managed proxy in the US); change `country`,
`display`, `os`, `proxy`, `idle_minutes` or `max_minutes` only with a reason.
</accounts>

<signed_out>
The site shows its sign-in page instead of the account:
1. `kortix connectors call kortix-browser report_signed_out --account "<label>" '{"note":"<what you saw>"}'`.
2. `kortix connectors call kortix-browser close --account "<label>" '{"save":false}'`.
3. Give the person the `person_url` from the answer to sign in again, and stop
   the part of the task that needs the account.
</signed_out>

<limits>
The browser runs in the cloud, so it cannot reach this computer:

- **Pages served here** (`localhost`, a dev server you started): use this
  computer's own browser:
  `AGENT_BROWSER_PROVIDER= agent-browser --session local open http://localhost:3000`
  (keep `AGENT_BROWSER_PROVIDER= … --session local` on every command for it).
- **Files.** The browser cannot read this computer, and what it downloads
  stays in the browser, so `agent-browser upload <path>` and `download` fail.
  A file that needs no sign-in: `curl` is fastest, both ways. Otherwise:
  upload (a file is attached from /workspace/artifacts):
  `mkdir -p /workspace/artifacts && cp report.csv /workspace/artifacts/ && kortix connectors call kortix-browser upload_file '{"name":"report.csv"}' --attach /workspace/artifacts/report.csv`,
  then `agent-browser upload <file input> <path>` with the path it answers
  (up to 25 MB, or the browser's own limit if lower: its refusal names it). Download: click the link, then
  `kortix connectors call kortix-browser downloads '{"name":"<name>"}' --out /tmp/dl.json`
  and `jq -r .data.result.structuredContent.content_base64 /tmp/dl.json | base64 -d > /workspace/<name>`
  (up to 40 MB; `downloads` with no name lists them). Never move to this
  computer's own browser for a file: it has none of the person's sign-ins.
- **Inside an iframe**, `wait --text` and `wait "<css>"` see only the top
  page and time out: read the frame with `snapshot -i`, whose @refs reach into
  it.
- **`cookies get` and `state save`** are refused, so a login stays out of
  your reach.
- Google search often answers "unusual traffic" here: use web search for
  searching, the browser for the pages.
- Headful does not change captcha or bot-detection results; never create an
  account just to compare modes.
- `kortix browser status` says where agent-browser runs and why. **local**
  means the Agent browser is unavailable now and agent-browser uses this
  computer's browser; nobody can watch it then. A session that started before
  the Agent browser was on keeps this computer's browser: a new session
  gets the Agent browser.
</limits>

<rules>
- Act on a site only as far as the task needs. An account is a real person
  or company: posts, messages, purchases and settings changes are theirs.
- Do not sign out, change the account's password, or turn off its two-factor.
- Close the browser when the task is done. An open browser is billed to the
  workspace by the minute, and its traffic per GB.
</rules>

</skill>
