---
name: metrics-and-ledger
description: "Open this when you read a number the work reports, or when you record a reading of one. Read here how to read the number, how to record one reading of it with record_reading, and where a number lives."
version: 5
tags: [doctrine, numbers]
builtIn: true
requires: [starting-and-ending-a-task]
---

# Metrics and the ledger

The product keeps a number in three parts.

A measure is a number the work reports. It is declared once, with its key, its unit, where it is read, and the time of day it is read at.

A fact is one reading of one measure: the value, the time the value was true, and the deliverable it is about. A measure with no fact has never been read.

A number on a tile is read from the facts of a measure over a window. The tile says when the newest reading was taken, and whether anything but an agent's word is behind it.

## Where a number lives

A number lives in a reading. Record it with `record_reading`.

Never keep a table of numbers in a document. Never write a count into a document. A document holds what the team decided and why. The server holds the numbers, and the team page draws them.

## Reading a number

Read it where the measure says it is read. A measure that names a page is read on that page.

Open that page in the browser this product runs. The server records a page read only while that browser is on that page. Record the reading while the browser is still there. Record it anywhere else and the reading carries your word instead.

Do not record a number you did not read. Do not infer one, do not carry last week's forward, and do not record a zero because you found nothing.

## Recording a reading

Call `record_reading` once per deliverable per read time. Give the measure key, the value, the work product and the time the value was true.

Name the work product when the number is about one deliverable. A task of the work product names it too. Leave both out only when the number is about the whole function.

For a dated report give `effectiveDate`, the day covered by the source in its reporting timezone, and `readAt`, when you observed it. For an event, use the date the event occurred. For a balance, use the date of the statement. Use a stable `observationKey` from the source. A work product's lifetime total and a total across the function on one day answer different questions.

The server refuses a second reading of the same deliverable and measure at the same time. Do not record it again with a new time to get past the refusal.

You do not say what read it. The server decides that from who called and from what it can prove.

The server copies the deliverable's choices onto the reading. Give any additional dimensions only when the source identifies them. Fill every choice field on the deliverable when you file it, so its numbers can be split by what the team chose.

## A reading is never edited

When the source corrects an identified observation, keep the same key and subject and increase `revision` by one. Retry with the same key and revision if delivery failed. The earlier version remains available for audit. For older readings with no source key, leave the original in place and record a fresh observation when you next read the source.

## What the server counts

Some measures are counted from the organization's own rows. Your prompt shows them under "Counted by the server today". Take those numbers from the prompt. Do not count them by hand, and do not record them.

A count of our own work says what we did. It does not say what happened outside the organization. Say which one a number is before anybody decides from it.

## When you cannot read it

On a scheduled result check use `report_result_check` for each expected key. Give the fact ID for a successful reading, or the reason the source was unavailable or the check was missed. A tile that says it has never been read is honest. A tile with an invented number is read as fact and acted on.
