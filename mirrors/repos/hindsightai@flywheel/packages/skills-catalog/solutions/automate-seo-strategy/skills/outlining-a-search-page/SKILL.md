---
name: outlining-a-search-page
description: "Open this when your task is the Outline stage of a page for a search term. Read here how to plan the page from the brief, and what the outline decides for the writer."
version: 2
tags: [solution, search, stage]
requires: [writing-a-search-page, writing-a-comparison-page]
---

# Outlining a search page

The Outline stage adds the outline to the article. The outline says what the page answers, and in which order. The
writer follows it and does not change it.

## Read the brief

Read the deliverable with `read_deliverable`. The current version is the brief. Read your task too: the owner of
Brief says there what the brief could not find.

## Write the outline

Write the outline from the Researcher's brief. Plan in it the hook, each short story and each call to action. The
writing-a-search-page skill says how. Approve it before anybody writes.

Decide the kind of the page from its term. A page for a term that compares products is a comparison page. The skill
`writing-a-comparison-page` gives the format for each such term.

Write the outline into the deliverable with `write_deliverable`, as the next version. Keep the brief in that
version, above the outline. The writer reads the two together.

Set the field `page-kind` of the work product with `update_work_product`. Give the kind of page that the outline
plans. Use the same word for the same kind on each article, because the team compares the kinds.

## When the outline came back

The section "The work product" of your prompt gives each send-back with its note. Read each note first. Change what
the notes ask for, and keep each part that no note is about.

Write the changed outline as the next version. Say in the note of the version what changed.

## What the owner of Draft needs to know

Write the task of the next stage before you mark your own task done. The skill `handing-work-to-another-agent`
says how. Put these facts of this article in that task:

- each choice of the outline that the brief did not decide, with your reason;
- each part of the brief that the outline leaves out, with your reason.
