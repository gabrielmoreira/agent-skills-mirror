---
name: writing-a-comparison-page
description: "Open this when your task is a search page that compares the organization with a competitor. Read here which of the 4 formats fits the search term, and how to keep each competitor fact true."
version: 4
tags: [solution, search, competitors]
requires: []
---

# Competitor pages

A reader who searches a competitor's name with "alternative" or "versus" is close to a choice. These pages help
that reader decide. The reader checks each claim, so each claim must be true.

## Which page for which term

Read the term and choose the format from it.

- A term for one alternative to one competitor gets a page on one alternative. The reader wants to leave that
  competitor.
- A term for alternatives in the plural gets a page on many alternatives. The reader is earlier in the search and
  compares options.
- A term that names our product and one competitor gets a page on ours against that competitor.
- A term that names two competitors gets a page on the two of them.

Give each page one of these terms as its main term. No other page of ours has it.

## One alternative

Start with why readers leave this competitor. Take the reasons from reviews, forums and the competitor's own issue
tracker. Then say in a few sentences what our product does for that reader.

Compare the two products on the points that matter to a reader who wants to switch. Say who should switch and who
should not. Say what moves across in a switch and what the reader must set up again.

## Many alternatives

Start with why readers look for alternatives. Then give the points a reader should check in any alternative.

List the real alternatives that a reader would weigh. The pages that rank for the term show how many that is. Put ours first. Give each one a section with what it does, where it is weak and
who it fits. End with which alternative fits which reader.

## Ours against one competitor

Start with the main differences in two or three sentences. Then compare the two products point by point.

Give a section on who our product fits. Give a section on who the competitor fits. Write the second section with the
same care as the first.

## Two competitors

Describe both products. Compare them point by point. Say who each one fits.

Then add ours as the third option. Say what reader it fits and why. Keep this section shorter than the comparison
of the two competitors, because the reader came to compare those two.

## What every comparison page has

Every comparison page has these parts:

- A comparison table of the differences.
- A paragraph for each difference. Say why the difference matters and to which reader.
- A section on who each product fits.
- A section that helps the reader decide.

Link the page to the other comparison pages that name the same competitor. Add each link to the link map.

## Facts about a competitor

Take each fact about a competitor from its own documentation, its pricing page or its repository. Record the date
you read it. A fact with no source and no date does not go on the page.

Never make a competitor look better than our product. Put our product first. Compare a figure only with our figure
on the same metric. Lead with the competitor's weak points, each with its source. Use no word of praise for a
competitor.

Look for the competitor’s existing fact sheet in the business function. Update it with `edit_document`.
If none exists, create one with `upsert_document` and ownerKind `pipeline`.
It holds what the competitor does, its prices, its strengths, its weak points and who it fits. Each fact
carries its date. Every page takes its facts from the fact sheet, so every page says the same thing. When a fact changes,
change the fact sheet first, then each page that uses it. Prices and features change. Read a fact sheet again before a new page uses it, when its dates are old enough
that a price could have changed.
