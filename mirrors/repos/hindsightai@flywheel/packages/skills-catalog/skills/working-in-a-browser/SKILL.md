---
name: working-in-a-browser
description: "Open this when your task needs a website and you have the `browser_` tools. Read here when to open a browser, how to brief or drive it, how to wait, and what never to ask for."
version: 6
tags: [tools]
---

# Working a website through a browser

When a job needs a website — a form to fill, a dashboard to read, an account to change — and the organization has connected a browser, you have the `browser_*` tools. There are two kinds of browser connection, and the tools tell you which you have:

- **A hosted browser** (Browser Use): you brief it with a goal and it works on its own; you poll. Its tools are `browser_start`, `browser_status`, `browser_continue`, `browser_cancel`, `browser_end`, `browser_sessions`, `browser_profiles`.
- **A browser this instance runs** (the instance's own browser card): nobody drives it but you, one step at a time, from a snapshot of the page. Its tools add `browser_navigate`, `browser_click`, `browser_type`, `browser_press`, `browser_scroll`, `browser_read` and `browser_screenshot`.

Either way the boss can watch the browser live from the task's Browser tab and sign in or take over at any point without stopping you.

## Before you open one

Check `browser_sessions` first. A browser you opened earlier on this task may still be open with its logins intact; continue it rather than paying for a new one.

Open a browser only for the step that needs it. Reading a public page is a fetch, not a browser.

## Briefing the browser

`browser_start` takes the goal in plain words, as you would brief a colleague: what site, what to do there, what counts as done, what to leave alone. Say what *not* to do when a wrong click would be expensive: "do not submit the payment; stop at the review page". Give the data it needs (names, dates, amounts) in the brief itself.

Pass a fresh `requestId` with every intended start and reuse it if you retry an uncertain answer. The same id never starts a second paid run.

If the organization allows saved logins, `browser_profiles` lists them by id with whether each still holds. A saved login is a person's sign-in to a site, kept so a browser can open the site as that person; pass its id as `identityId` (self-hosted) or `profileId` (hosted) to `browser_start`, and only when the job needs that account. Check a saved login on the site before asking the boss to renew it. A login you were not offered cannot be opened.

## While it works

A run takes minutes. Poll `browser_status` and keep your own run alive while you wait. `progress` is the browser's last word on what it is doing; `result` arrives when `runStatus` is `completed`; `costCents` is what it has cost so far.

When the site requires sign-in, use `request_access`. Give the origin of the site you were trying to use, even when it redirects to a separate identity provider. Name the account, explain what you saw in `seenInBrowser`, and draft a short message explaining what signing in will let you do. The boss opens the team's browser directly from your inbox message. Finish the run when you have done everything you can without access. The answer wakes the requesting task.

If you cannot call `request_access`, use `block_task` with `needsPerson: false` and give your team lead the site, account and reason to request access. For a captcha or other manual step on an already open page, ask the boss to take over that session.

## Driving a browser this instance runs

Each team has a persistent browser profile. Your task has its own tab. Closing that tab keeps the team's saved sign-ins available for the next task.

If `browser_start` returns `status: "waiting"` with `reason: "browser_capacity"`, the server has queued this task. Finish your run. The server will wake the task when it can open the browser. On that wake, call `browser_start` again and continue the step you were working on.

`browser_start` (with a `url` if you have one) answers a snapshot: the page's URL, title and accessibility tree, one line per element, with a ref like `[ref=e12]` on everything you can act on. Read the tree, then act by ref: `browser_click {ref}`, `browser_type {ref, text, submit}`. Every action answers the snapshot after it, so you rarely need `browser_status`; take one when the page may have changed on its own. Refs are only good for the snapshot they came from.

`browser_read` is the page's visible text, for reading rather than acting. `browser_screenshot` is for when the tree does not say enough (a chart, a map, a layout question).

Only the public web can be opened: an address inside the machine is refused by name. The browser closes after ten minutes without a call from you unless the boss is watching or pressed Keep open; `browser_end` it when the site is no longer needed.

## Follow-ups

`browser_continue` gives an idle browser a next goal in the same tabs, with the same logins. It is refused while a run is still going; cancel first with `browser_cancel` if the current run has gone wrong.

## When you are done

`browser_end` closes the browser. Do it when nothing more needs the site: an open browser costs the organization money, and one nobody watches closes on its own after ten minutes anyway. Ending the browser is not ending your run.

## Never

- Never ask the boss for a password, a key, a card number, or the browser's live-view link. The boss signs in through the inbox request. The link belongs to the boss.
- Never put a credential into the brief. If a step needs one, use the sign-in request above.
- Never open a second browser for a job the first can finish.
