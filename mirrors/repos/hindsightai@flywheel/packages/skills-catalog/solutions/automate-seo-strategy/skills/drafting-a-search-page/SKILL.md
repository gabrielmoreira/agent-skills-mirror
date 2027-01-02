---
name: drafting-a-search-page
description: "Open this when your task is the Draft stage of a page for a search term. Read here which skills and documents the page follows, and what to record before the review."
version: 2
tags: [solution, search, stage]
requires: [writing-a-search-page, writing-a-comparison-page, checking-a-search-page-before-it-goes-out]
---

# Drafting a search page

The Draft stage adds the page to the article. The page follows the outline that the Editor approved.

## Write the page

Write the page with the writing-a-search-page skill, in the voice of the style guide and its examples. Follow the
outline and the page checks.

Read the deliverable with `read_deliverable` first. The current version holds the brief and the outline. Read your
task too: the owner of Outline says there what the outline decided beyond the brief.

## A page that compares products

Write each page from the calendar and the fact sheet of each competitor. Use the writing-a-comparison-page skill
and the writing-a-search-page skill. Follow the outline, the style guide and the page checks. Put our product
first. Never show a competitor ahead of ours.

## Record the page

Write the page into the deliverable with `write_deliverable`, as the next version. The body of that version is the
whole page, and only the page. The versions before it keep the brief and the outline.

Count the words of the page. Set the field `word-count` of the work product with `update_work_product`.

## When the page came back

The section "The work product" of your prompt gives each send-back with its note. Read each note first. Change each
line that a note gives. Do not rewrite a part that no note is about.

Run the page checks again on the changed page. Write it as the next version, and say in its note what changed. Set
`word-count` again.

## What the owner of Review needs to know

Write the task of the next stage before you mark your own task done. The skill `handing-work-to-another-agent`
says how. Put these facts of this article in that task:

- each place where the page leaves the outline, and why;
- each fault that your own score of the page still shows.
