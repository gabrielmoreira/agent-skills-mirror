---
name: publishing-a-search-page
description: "Open this when your task is the Published stage of a page for a search term. Read here how the page reaches the site with a tool or without one, and what to record before the done."
version: 4
tags: [solution, search, stage]
requires: []
---

# Publishing a search page

The Published stage puts the page on the site. It adds the address and the day to the article, and 1 line to the
publish record. The boss approved the page before this stage.

## Find how the page reaches the site

Read the delivery scope for this revision. It names the destination, account, responsible actor and action.
Do not ask the boss which tool the boss uses. Use the approved connector or team browser for that action. If the route is blocked, keep the task open and record the blocker.
Use `hand_over` when the owner selected manual handoff. A saved draft can be opened at its draft reference.
Public release requires its own authorization.

## Record what reached the site

Record the verified remote reference on the work product. Set `url` and `published-on` only after confirming public release.
For a manual handoff or draft upload, leave the publication fields empty.

Add 1 line for the page to the document `publish-record`. The document says what the line holds.
Add the line with `edit_document`. Give the `documentId` that the section "Your business function" of your prompt
lists for the document, and give the line as `append`.

## When the task came back

The section "The work product" of your prompt gives each send-back with its note. Read each note first. Do what
the notes ask for. Do not change the text of the page: the boss approved that version.

## The task after this one

Published is the last stage, so it has no next task. Mark your task done with a resolution. Give the address, or
say that you handed the page over.
