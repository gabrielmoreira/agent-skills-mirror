# Previews

Read this when the diff has a visual change to show: UI, styles, copy, emails, generated images, or CLI output.

## What to capture

Start with one before/after row for the screen, state, email, or command that best shows the change. Add a row only when it shows a different effect the reviewer needs to see, such as a layout change visible only on mobile.

- **Interaction or motion**: a short video, when the tool records one.
- **Terminal output**: a `diff` block, before `-`, after `+`.
- **New or removed screen**: `—` in the missing cell.

## Capture

1. **Base beside branch**: `git worktree add <scratch>/base origin/<base>`, with dependencies installed the project's way. When the checkout has uncommitted changes, capture the branch from a worktree too, `git worktree add --detach <scratch>/head HEAD`, since the PR holds only what is committed.
2. **Start both** with the project's run command, on different ports.
3. **Same conditions** on both sides (seed data, viewport, theme, locale, role), so every difference is the PR's.
4. **Tool**, first that works: the harness's browser or preview tool; `playwright-cli`, `browser-use`, `agent-browser`; headless Chrome, `"<chrome>" --headless=new --window-size=1280,800 --screenshot=<file> <url>` (it won't go narrower than about 500 px; use a browser CLI for phone widths). Mobile apps: the harness's simulator or device tools. Ask before installing a tool.
5. **Clean up**: stop the servers, and `git worktree remove` each worktree you added.

Name files `before-<state>.png` and `after-<state>.png`, beside the body file.

## Check before attaching

Attaching publishes. Open each capture and confirm it shows fixture data only: no secrets or tokens, real names, emails, customer data, internal hostnames, or other apps' notifications. Recapture or crop; hold back what you can't make safe and say so in the reply.

## Attach to GitHub

Write the body beside the preview files. Pass each image or video with `--attach '<file>#<alt text>'`, repeated per file, on `gh pr create`, `gh pr edit`, or `gh pr comment`:

```bash
gh pr create --base <base> --title "<title>" --body-file <dir>/body.md \
  --attach '<dir>/before-checkout.png#Checkout with an expired coupon, before' \
  --attach '<dir>/after-checkout.png#Checkout with an expired coupon, after' [--draft]
```

`--attach` uploads images and video only, up to 50 per command. A body reference such as `![…](./before-checkout.png)`, resolved from the body file's directory, is rewritten to the upload and keeps its own alt text; an unreferenced file is appended to the end. Video has no alt text. Put other files, such as logs or traces, on a prerelease asset or the repository's approved artifact store, and link them.

## Blocked

Missing credentials or services, a failing build, or no working tool: tell the user what blocked it and ask whether they'll send media or want the PR without previews. Without them, note what's missing and why under Evidence or the template's preview field.

## Layout

| State | Before | After |
| --- | --- | --- |
| Expired coupon | ![Checkout with an expired coupon, before](./before-expired.png) | ![Checkout with an expired coupon, after](./after-expired.png) |
| Mobile, 375 px | ![Checkout on mobile, before](./before-mobile.png) | ![Checkout on mobile, after](./after-mobile.png) |

Drop the State column for one row. Alt text describes the image. Videos go below the table, each on its own line under **Before** or **After**, since GitHub plays a video only on a line of its own.
