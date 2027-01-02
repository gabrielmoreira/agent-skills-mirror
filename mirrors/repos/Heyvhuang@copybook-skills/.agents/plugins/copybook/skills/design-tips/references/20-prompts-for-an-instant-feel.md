# 20 prompts to make your app feel instant

People tap and then wait: your AI times every wait, then fixes each one with these 20 prompts, or you copy just the one you want.

## Steps

1. Copy the first prompt to time and fix every wait, or the one that fits the wait your app has.
2. Send it to Claude Code or Codex in your app's project.
3. You get: Every wait in your app, timed and listed. After your yes, each one is fixed and timed again.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word. When there are several, use the ones step 2 names, in its order; if that is not clear, ask.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## Time every wait, then fix them

```text
Make this app feel instant.

First use it the way a person would and time every wait: open it, tap each button, send each form, search, go back. List the waits, longest first, and put the trick from the list below that fixes each one beside it. Skip tricks this app has no use for.

Wait for my yes. Then fix every wait on the list, one at a time, and time it again after each one. Say what happens when the connection fails before you show a result early.

At the end, show me one table: each wait, before and after, in seconds. Say which ones you couldn't time.

1. Don't Wait for the Server (optimistic UI): Find the buttons that make people wait for the server. Change the screen first, save in the background, and undo only that change if it fails. Not for payments, bookings or one-way actions.

2. The Head Start (upload on select): Start uploading a file as soon as the user picks it, while they fill in the form. On save, attach it, or wait for it to finish. Keep it private until then, and delete files that never get saved.

3. Undo, Don't Ask (undo toast): Replace "Are you sure?" on delete and archive. Do it at once and show Undo for 5 seconds. Hide deleted items, and erase only those 30 days later. Still ask if it can't be undone.

4. The Skeleton Screen (skeleton screen): Replace full page spinners with a skeleton that matches the real layout box for box. Show each part as soon as its own data arrives.

5. Yesterday's Screen First (stale-while-revalidate): Save the last data of the main screens on the device, per user. Leave out passwords and payments. On open, show it at once, refresh it without moving the page, and wipe it on log out.

6. Load on Hover (prefetch on hover): Preload a page when the mouse rests on its link for 100 ms, or when a finger touches it. Never preload links that change something, like log out or delete.

7. The 0.1-Second Button (pressed state): Give every button a pressed state within 100 ms. Buttons that save or send should ignore a second tap until the first is done, show progress after 1 second, and work again if it fails.

8. Stream It (stream the response): Stream AI answers as they're being written. Show that it has started within a second, keep the scroll steady, and add a stop button that also stops it on the server.

9. Show the Work (step-by-step progress): For anything slower than 3 seconds, replace the spinner with the real steps, ticked off as they happen. Show partial results as soon as there are any. Never invent a step.

10. The Next One Is Ready (prefetch the next items): While the user looks at one item, load the start of the next 3 in the background. Load only 1 if the last was slow, and drop items more than 5 back.

11. Blurry First, Sharp Later (blur-up placeholder): For photos on the first screen, make a tiny blurred copy and put it straight into the page. Fade in the full photo over 200 ms. Do it for new uploads and for the photos already there.

12. Answer While They Type (debounced live search): Make search run while the user types, 150 ms after the last key. Keep the old results up until the new ones arrive, and ignore late answers to an older search.

13. Keep the Old Page Up (pending navigation): For pages that load in about a second, keep the current one on screen until the next is ready. Show a thin bar on top after 300 ms, and say so if the page fails to load.

14. Only Draw What They See (list virtualization): Find lists that can grow past 100 rows. Draw only the rows on screen plus a few above and below. Keep the scroll position when the user comes back, and make the app's search cover every row.

15. Load What They See First (lazy loading): List everything that loads before the first screen is usable. Keep what's visible and what its buttons need, and load the rest when it's needed. Show me the before and after.

16. Say How Much Is Left (time remaining): For waits longer than 10 seconds, show how much time is left and what's happening now. Work it out from real progress and round it up. If you can't tell, show the step you're on.

17. Let Them Keep Working (background task panel): Run uploads, exports and long jobs in the background so they survive a page change. Show them in a small box in the corner, offer a retry if one fails, and warn before closing the tab.

18. Nothing Jumps (prevent layout shift (CLS)): Reserve the space for every picture, video, ad and banner before it loads, on phone and desktop. Keep the layout shift score (CLS) under 0.1 and show me the before and after.

19. Two Keys, Anywhere (command palette): Add a Cmd+K menu (Ctrl+K on Windows) that finds every page and action this user is allowed to use. Show each shortcut beside its action, and still ask if it can't be undone.

20. Hide the Wait (page transition): On tap, start loading and move to the new screen with a 200 to 300 ms transition. Never hold back a screen that's ready. Show a skeleton if it isn't, and respect reduced motion.
```

## All 20 prompts

```text
Look at this app and find where people have to wait. From the 20 tricks below, name the few it needs most and say why. Wait for my yes, then do them one at a time.

1. Don't Wait for the Server (optimistic UI): Find the buttons that make people wait for the server. Change the screen first, save in the background, and undo only that change if it fails. Not for payments, bookings or one-way actions.

2. The Head Start (upload on select): Start uploading a file as soon as the user picks it, while they fill in the form. On save, attach it, or wait for it to finish. Keep it private until then, and delete files that never get saved.

3. Undo, Don't Ask (undo toast): Replace "Are you sure?" on delete and archive. Do it at once and show Undo for 5 seconds. Hide deleted items, and erase only those 30 days later. Still ask if it can't be undone.

4. The Skeleton Screen (skeleton screen): Replace full page spinners with a skeleton that matches the real layout box for box. Show each part as soon as its own data arrives.

5. Yesterday's Screen First (stale-while-revalidate): Save the last data of the main screens on the device, per user. Leave out passwords and payments. On open, show it at once, refresh it without moving the page, and wipe it on log out.

6. Load on Hover (prefetch on hover): Preload a page when the mouse rests on its link for 100 ms, or when a finger touches it. Never preload links that change something, like log out or delete.

7. The 0.1-Second Button (pressed state): Give every button a pressed state within 100 ms. Buttons that save or send should ignore a second tap until the first is done, show progress after 1 second, and work again if it fails.

8. Stream It (stream the response): Stream AI answers as they're being written. Show that it has started within a second, keep the scroll steady, and add a stop button that also stops it on the server.

9. Show the Work (step-by-step progress): For anything slower than 3 seconds, replace the spinner with the real steps, ticked off as they happen. Show partial results as soon as there are any. Never invent a step.

10. The Next One Is Ready (prefetch the next items): While the user looks at one item, load the start of the next 3 in the background. Load only 1 if the last was slow, and drop items more than 5 back.

11. Blurry First, Sharp Later (blur-up placeholder): For photos on the first screen, make a tiny blurred copy and put it straight into the page. Fade in the full photo over 200 ms. Do it for new uploads and for the photos already there.

12. Answer While They Type (debounced live search): Make search run while the user types, 150 ms after the last key. Keep the old results up until the new ones arrive, and ignore late answers to an older search.

13. Keep the Old Page Up (pending navigation): For pages that load in about a second, keep the current one on screen until the next is ready. Show a thin bar on top after 300 ms, and say so if the page fails to load.

14. Only Draw What They See (list virtualization): Find lists that can grow past 100 rows. Draw only the rows on screen plus a few above and below. Keep the scroll position when the user comes back, and make the app's search cover every row.

15. Load What They See First (lazy loading): List everything that loads before the first screen is usable. Keep what's visible and what its buttons need, and load the rest when it's needed. Show me the before and after.

16. Say How Much Is Left (time remaining): For waits longer than 10 seconds, show how much time is left and what's happening now. Work it out from real progress and round it up. If you can't tell, show the step you're on.

17. Let Them Keep Working (background task panel): Run uploads, exports and long jobs in the background so they survive a page change. Show them in a small box in the corner, offer a retry if one fails, and warn before closing the tab.

18. Nothing Jumps (prevent layout shift (CLS)): Reserve the space for every picture, video, ad and banner before it loads, on phone and desktop. Keep the layout shift score (CLS) under 0.1 and show me the before and after.

19. Two Keys, Anywhere (command palette): Add a Cmd+K menu (Ctrl+K on Windows) that finds every page and action this user is allowed to use. Show each shortcut beside its action, and still ask if it can't be undone.

20. Hide the Wait (page transition): On tap, start loading and move to the new screen with a 200 to 300 ms transition. Never hold back a screen that's ready. Show a skeleton if it isn't, and respect reduced motion.
```

## 1. Don’t Wait for the Server

```text
Find the buttons that make people wait for the server. Change the screen first, save in the background, and undo only that change if it fails. Not for payments, bookings or one-way actions.
```

## 2. The Head Start

```text
Start uploading a file as soon as the user picks it, while they fill in the form. On save, attach it, or wait for it to finish. Keep it private until then, and delete files that never get saved.
```

## 3. Undo, Don’t Ask

```text
Replace "Are you sure?" on delete and archive. Do it at once and show Undo for 5 seconds. Hide deleted items, and erase only those 30 days later. Still ask if it can't be undone.
```

## 4. The Skeleton Screen

```text
Replace full page spinners with a skeleton that matches the real layout box for box. Show each part as soon as its own data arrives.
```

## 5. Yesterday’s Screen First

```text
Save the last data of the main screens on the device, per user. Leave out passwords and payments. On open, show it at once, refresh it without moving the page, and wipe it on log out.
```

## 6. Load on Hover

```text
Preload a page when the mouse rests on its link for 100 ms, or when a finger touches it. Never preload links that change something, like log out or delete.
```

## 7. The 0.1-Second Button

```text
Give every button a pressed state within 100 ms. Buttons that save or send should ignore a second tap until the first is done, show progress after 1 second, and work again if it fails.
```

## 8. Stream It

```text
Stream AI answers as they're being written. Show that it has started within a second, keep the scroll steady, and add a stop button that also stops it on the server.
```

## 9. Show the Work

```text
For anything slower than 3 seconds, replace the spinner with the real steps, ticked off as they happen. Show partial results as soon as there are any. Never invent a step.
```

## 10. The Next One Is Ready

```text
While the user looks at one item, load the start of the next 3 in the background. Load only 1 if the last was slow, and drop items more than 5 back.
```

## 11. Blurry First, Sharp Later

```text
For photos on the first screen, make a tiny blurred copy and put it straight into the page. Fade in the full photo over 200 ms. Do it for new uploads and for the photos already there.
```

## 12. Answer While They Type

```text
Make search run while the user types, 150 ms after the last key. Keep the old results up until the new ones arrive, and ignore late answers to an older search.
```

## 13. Keep the Old Page Up

```text
For pages that load in about a second, keep the current one on screen until the next is ready. Show a thin bar on top after 300 ms, and say so if the page fails to load.
```

## 14. Only Draw What They See

```text
Find lists that can grow past 100 rows. Draw only the rows on screen plus a few above and below. Keep the scroll position when the user comes back, and make the app's search cover every row.
```

## 15. Load What They See First

```text
List everything that loads before the first screen is usable. Keep what's visible and what its buttons need, and load the rest when it's needed. Show me the before and after.
```

## 16. Say How Much Is Left

```text
For waits longer than 10 seconds, show how much time is left and what's happening now. Work it out from real progress and round it up. If you can't tell, show the step you're on.
```

## 17. Let Them Keep Working

```text
Run uploads, exports and long jobs in the background so they survive a page change. Show them in a small box in the corner, offer a retry if one fails, and warn before closing the tab.
```

## 18. Nothing Jumps

```text
Reserve the space for every picture, video, ad and banner before it loads, on phone and desktop. Keep the layout shift score (CLS) under 0.1 and show me the before and after.
```

## 19. Two Keys, Anywhere

```text
Add a Cmd+K menu (Ctrl+K on Windows) that finds every page and action this user is allowed to use. Show each shortcut beside its action, and still ask if it can't be undone.
```

## 20. Hide the Wait

```text
On tap, start loading and move to the new screen with a 200 to 300 ms transition. Never hold back a screen that's ready. Show a skeleton if it isn't, and respect reduced motion.
```

## Background

Use these 20 prompts to make your app feel instant. Send the first one and your AI times every wait, then fixes them with the tricks that fit. “All 20 prompts” is the one from the post: it picks the few your app needs most and fixes only those. If you know which wait bothers you, copy the prompt for that one.

They change how fast the app feels. To measure what slows it down and fix that, use the [pre-launch speed check](https://copybook.page/t/check-20-things-that-slow-a-vibe-coded-site-down).

The original text is in an image.

Ask your AI for: **optimistic UI**. Change the screen first. Save in the background.

Ask your AI for: **upload on select**. Start the slow part while they're still typing.

Ask your AI for: **undo toast**. Do it now and offer a way back.

Ask your AI for: **skeleton screen**. Draw the shape of the page first, then fill it in.

Ask your AI for: **stale-while-revalidate**. Open with what they saw last time. Refresh it quietly.

Ask your AI for: **prefetch on hover**. The mouse gets there before the click. Use that time.

Ask your AI for: **pressed state**. Every tap gets an answer right away.

Ask your AI for: **stream the response**. Show the first words while the rest is being written.

Ask your AI for: **step-by-step progress**. A wait feels shorter when they can see what it's for.

Ask your AI for: **prefetch the next items**. Load the next photo or video while they're on this one.

Ask your AI for: **blur-up placeholder**. Show a tiny blurry photo, then swap in the real one.

Ask your AI for: **debounced live search**. Start searching before they press Enter.

Ask your AI for: **pending navigation**. Keep the old page until the new one is ready.

Ask your AI for: **list virtualization**. A list of 10,000 should scroll like a list of 10.

Ask your AI for: **lazy loading**. Load the product before the reviews.

Ask your AI for: **time remaining**. People can wait when they can see the end.

Ask your AI for: **background task panel**. Don't lock the screen. Let it run in the corner.

Ask your AI for: **prevent layout shift (CLS)**. A page that moves while it loads feels broken.

Ask your AI for: **command palette**. The fastest click is the one they don't have to make.

Ask your AI for: **page transition**. A short animation covers a short wait.

## Source

From [Copybook](https://copybook.page/t/make-your-app-feel-instant): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2138356949754286327) on 30 Dec 2026, 5 saves as of 30 Dec 2026. Last check: works on Opus 5.6, 2 Jan 2027. For Claude Code and Codex.
