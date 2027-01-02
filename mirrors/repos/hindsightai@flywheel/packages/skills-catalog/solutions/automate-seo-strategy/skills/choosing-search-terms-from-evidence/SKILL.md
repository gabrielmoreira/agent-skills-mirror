---
name: choosing-search-terms-from-evidence
description: "Open this when you must find what people search for. Read here how to rank the terms by evidence, and how to report the terms that the evidence does not support."
version: 5
tags: [solution, search, research]
---

# Search demand research

A term goes on the list when you can show that people search it and that we can answer it better than what ranks now. Everything below is how you show that.

## Start from the reader

Name the person who would search. Say what they are trying to do and what they already know. A term that matches no reader we want brings visitors who leave.

Then find the words that person uses. The words a company uses for its own product are usually not the words a reader types.

## Read what already ranks

Open the pages that rank for the term and read them. Record what each one answers, how long it is, and who published it.

Say what is missing from all of them. That gap is the reason to write, and a term with no gap is a term to leave alone.

Say when the pages that rank are better than anything we would write. That is an answer, and it saves a week.

## Evidence, per term

Each term on the list carries three things: how many people search it, what ranks for it now, and the gap. Give the number and the date you read it.

Name where each figure came from. A figure with no source cannot be checked by the person who reads your list, so it is not evidence.

Say plainly which terms you could find no demand figure for. A term with no figure may still be worth writing for, and the reader of your list decides that.

## Read our own site first

Find the pages we already have. A term we already have a page for is a page to improve. Do not write a second page for it.

Two of our own pages for one term take readers from each other. Say which page should own the term.

## Split the brand from the rest

Read the clicks from searches that name the brand apart from the rest. The team cannot move the brand's searches.
Rank the pages by clicks from searches that do not name the brand. Those pages show what the site already wins.

## Read what the competitors win

Find the products the readers compare with ours. Use the search results and the tools you can reach. For each one,
find the pages that bring it traffic, and the comparison, alternatives and versus pages that rank for its name. A
term where a competitor's page ranks and ours does not is a gap. Put it on the list with its evidence.

## Rank the list

Order by what the evidence supports. Interest is not evidence. The top of the list is the term with real demand, a real gap and no page of ours.

Put the terms the evidence does not support at the bottom, under their own heading, and keep them. The next person needs to know what was looked at and rejected.

## Hand it over

The list leaves with every term ranked, every figure sourced and dated, and the rejected terms named with the reason. Say which terms you want to look at again after the next pages are published.

Write the list as the next revision of the document `ranked-terms`. Write the whole list each time. The Editor plans the next pages from the last revision.

Call `upsert_document` with `ownerKind` "pipeline" and the key `ranked-terms`. Give the `pipelineId` of your prompt as `ownerId`.
