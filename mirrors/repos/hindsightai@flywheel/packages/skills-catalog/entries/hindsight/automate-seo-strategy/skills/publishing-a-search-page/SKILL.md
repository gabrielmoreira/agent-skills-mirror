---
name: publishing-a-search-page
description: "Open this when your task is the Published stage of a page for a search term. Read here how the page reaches the site with a tool or without one, and what to record before the done."
version: 3
tags: [solution, search, stage]
requires: []
---

# Publishing a search page

The Published stage puts the page on the site. It adds the address and the day to the article, and 1 line to the
publish record. The boss approved the page before this stage.

## Find how the page reaches the site

The section "Tools you can reach" of your prompt gives each connection with its kind. Publish the version that the
section "The work product" gives as approved.

With a connection of the kind `website` or `code`, publish the page through it. While the site builds, book a check
with `schedule_wake`. Read the result of the build at the wake. Open the page at its address before you record it.

When the organization connects no tool for the site, hand over the finished page with `hand_over`.
The boss pastes or publishes it. Do not ask the boss which tool the boss uses.
Suggest a tool for the site with `suggest_connection`, and add the page to the publish record.

## Record the page before the done

Set the fields `url` and `published-on` of the work product with `update_work_product`. Do this before you mark the
task done. The done sends the article out, and the server refuses a change of the fields after that.

After a handover the page has no address yet. Set `published-on` to the day of the handover, and leave `url` empty.

Add 1 line for the page to the document `publish-record`. The document says what the line holds.
Add the line with `edit_document`. Give the `documentId` that the section "Your business function" of your prompt
lists for the document, and give the line as `append`.

## When the task came back

The section "The work product" of your prompt gives each send-back with its note. Read each note first. Do what
the notes ask for. Do not change the text of the page: the boss approved that version.

## The task after this one

Published is the last stage, so it has no next task. Mark your task done with a resolution. Give the address, or
say that you handed the page over.
