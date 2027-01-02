---
name: reviewing-a-search-page
description: "Open this when your task is the Review stage of a page for a search term. Read here what to read the page against, and what a pass or a send-back must say."
version: 3
tags: [solution, search, stage]
requires: [checking-a-search-page-before-it-goes-out, asking-for-and-doing-a-review]
---

# Reviewing a search page

The Review stage adds the review record to the article. The result is a pass, or a send-back with the lines to
change. The skill `asking-for-and-doing-a-review` says how to record each one.

## Read the page

Read the page with `read_deliverable`. Read the versions before it for the brief and the outline. Read your task
too: the owner of Draft says there where the page leaves the outline.

Read the page against the outline, the style guide, the sources and the page checks. Score it with the
writing-a-search-page skill. Send back a page that does not sound like the examples in the style guide.

## Record the review

Answer each check of your stage with `record_review` before you decide. The Rules section of your prompt gives the
checks. Answer for the current version only.

## A pass

Write the task of the next stage before you mark your own task done. The skill `handing-work-to-another-agent`
says how. Then mark your task done with a resolution. A rule can hold the done until the boss approves the page.

## A send-back

Send the page back to the stage that must change it. A fault of the text goes to Draft. A fault of the plan of the
page goes to Outline. A fault of the facts in the brief goes to Brief.

Give each line to change, with the rule or the document that it breaks.

## When the page came back to you

The section "The work product" of your prompt gives each send-back with its note. Read your own notes first. Check
each line that you gave. Then read the whole page again, because a change can break another rule.

## What the next reader needs to know

- For a pass, the owner of Published and the boss read your words. Say what the boss must look at before the
  approval: each claim with a weak source, and each place where the page leaves the outline.
- For a send-back, the owner of the earlier stage reads your words. Give each line to change, and nothing that needs
  a question back.
