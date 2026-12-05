# Reconcile conflicting findings

<sub>**Advanced** · Lesson 2 of 6 · about 25 minutes · Needs: [lesson 1](01-split-the-work.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can weigh disagreeing reviews by what each one read and followed, settle a disagreement with a test that fails on the code a review says is broken, and write the decision down with its evidence.

## The job

> **Theo (counter and phone orders, Juniper Street Bakery), Tuesday 1 December:** Two reviews came back about the 08:00 slot on Christmas Eve, and they don't agree.

Online orders for Christmas Eve open at 09:00 on Friday 4 December, and Theo keeps taking phone orders while they do. Both go through `POST /api/orders`, which `createOrder` in `api/orders.js` answers. Sam asked the back-office-reviewer for two reviews, each in a fresh session, and they are in `notes/reviews-2026-12-01.md`. Review 1 says an online order and a phone order that arrive together can both take the 08:00 slot's last place. Review 2 says the capacity check is fine.

A reviewer that read only the check sounds as sure as one that followed two orders through it. Pick by tone, or by Claude's first answer, and the 08:00 slot on Christmas Eve tells two customers yes for one place.

This lesson starts with the bakery's project as lesson 1 left it: slots of 20 orders for the second oven, the quantity check, gift boxes in the kitchen list and `notes/split.md`, plus the two reviews.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- Node.js, and an editor for the lesson's files. Later, two reviews of one change of your own that disagree.

## The idea

A finding is only as good as what the reviewer looked at. Open the lines each one relied on, and follow what it followed. A reviewer that checked one order at a time can be right about one order and still miss what two orders at once do.

When reading can't settle it, a test can. A test of a finding has to fail on the code the finding says is broken. Run it before any fix, so you see it fail. A test that passes on the code a review says is broken proves nothing about that review.

## Worked example

1. **List what each reviewer read.** First, decide: two reviews of the 08:00 slot disagree. One says it can be overbooked, the other that the capacity check is fine. How do you decide which to act on? Tone isn't evidence. A reviewer that read only the check sounds as sure as one that followed two orders through it. Asking Claude for a third review is no better. A third opinion is another vote. If it reads the same lines as one of the others, it inherits that one's blind spot.

   Open the two reviews in your editor, in `notes/reviews-2026-12-01.md`. Each review has a **Read:** line.

   - Review 1 read `api/orders.js`, the store it reads and writes through, and both places an order comes from: `website/order.js` online and `back-office/app.js` on the counter's tablet. It followed an online order and a phone order through `createOrder` at the same moment.
   - Review 2 read `api/orders.js`, `api/slots.js` and the tests. It followed one order to a full slot, as the test "a full slot is refused" does.

   Neither ran anything. Each is a reading of the code, and each is sure of itself. A finding is only as good as what the reviewer looked at. Open the lines each one relied on, and follow what it followed.
2. **Ask Claude to reconcile, with the lines.** Start a session in the `project` folder. If Claude Code asks whether you trust this folder, trust it: it's your own practice copy of the bakery's project.

   ```bash
   claude
   ```

   Ask for the lines each review relied on, so you can check Claude's verdict the way you check a reviewer's. Then ask: `Two reviews in notes/reviews-2026-12-01.md disagree about the 08:00 slot. For each, say what it read and quote the lines of api/orders.js it relied on, then say which finding is right. Don't edit anything.`

   You should see the two reviews side by side, then Claude's verdict. Claude may side with either review, or ask you a question. Whichever it picks, don't act on it yet: check which lines its verdict rests on, and whether it followed one order or two through `createOrder`.
3. <a id="3-catch-what-claude-got-wrong"></a>**Check Claude's verdict against the lines.** Whichever review Claude sided with, open `api/orders.js` and follow two orders through `createOrder` at the same moment, as Review 1 did: lines 54 to 69. Find each `await` between the read on line 54 and the write on line 69.

   Line 54 reads `data/orders.json`, and its `await` lets anything else that is waiting run first. Line 56 checks the room in what it read. Line 69 writes the whole file back, after another `await`. With one place left, the online order reads the orders and waits. The phone order reads the same orders and waits. Both pass the check, both are told 201, and each writes back its own copy of the file. `slot.left <= 0` is the right check for one order, which is all Review 2 followed. If Claude's verdict rests only on that line, it followed one order too. Even if Claude agreed with Review 1, a reading isn't evidence: a test that sends both orders at once is.

   Claude was right that `slot.left <= 0` is the right check for one order. Review 2 checked one order at a time, and so did Claude. A reading can't settle it either way: a test that sends both orders at once can.
4. **Ask for a test that settles it.** Ask Claude for a test of Review 1's finding, run on the code as it is: `Write test/overbooking.test.js: an online order and a phone order for the 08:00 slot's last place on Christmas Eve, one saved with 201 and the other refused with 409. Run it on api/orders.js as it is, and don't change api/orders.js.`

   A test of a finding has to fail on the code the finding says is broken. Run it before any fix, so you see it fail. You should see the new test, and Claude's run of it. Then open `test/overbooking.test.js` in your editor and read how it sends the two orders.

   If it awaits the online order's reply before it sends the phone order, the test passes: that's one order after another, which Review 2 already said works, so it proves nothing about two orders that arrive together. If it sends both before either has its reply, for example with `Promise.all`, it fails on the code as it is: that's the test the next step asks for, so read what each order got. If `git diff api/orders.js` prints anything, Claude changed the handler: ask it to put it back.

## Your turn

Online orders open at 09:00 on Friday, and Theo keeps taking phone orders while they do. Two customers can order the 08:00 slot's last place within the same moment.

1. **Send the two orders at once.** In your own words, ask Claude to change the test so the online and the phone order arrive at the same moment, run it on `api/orders.js` as it is, and say what each order got and what was saved. Don't let it fix anything yet. Ask for both orders sent together, a run before any fix, and what was saved. For example: `Change test/overbooking.test.js so the online and the phone order are sent at the same moment, with Promise.all. Run it on api/orders.js as it is and tell me what each order got and what was saved. Don't change api/orders.js yet.` If your test already sends both at once and fails, this step is done.
2. **Decide which review was right.** Say that, sent at the same moment, both orders got 201 for the 08:00 slot's last place, and only one of them was saved. Decide which review was right. Count the 201s, then count the orders that were saved. It holds 20 because the second write replaced the first. Two customers were told yes, and one of their orders is gone. Running the test again changes nothing. It fails the same way on almost every run of this code. A test that fails on the code a review says is broken is the evidence you asked for. Review 2 read the check, which is right for one order at a time. Review 1 followed two orders through it at once, and the test shows what it found.
3. **Ask Claude to fix it and write the note.** You can skip this and make the fix and write the note yourself. Tell Claude how to fix `createOrder` and what to write down: each order's read, check and write finished before the next order's read starts, `npm test` run, and `notes/overbooking.md` for Theo, with which review was right, why the other was wrong, and the test that shows it.

   What has to finish before the second order reads the file? What should the second customer be told, and what should the first keep? Ask for one order at a time: each order's read, check and write finish before the next one's read starts, so the second is refused with 409.
4. **Show it and record the decision.** Make sure the test fails on the old `api/orders.js` and passes on your fix, that `notes/overbooking.md` says which review was right and why the other was wrong, and that `npm test` passes.

   Which review followed two orders through `createOrder` at once? Never change the test to fit the fix: a customer told 201 keeps the order, and the other is refused with 409.

## Check

The Lesson's check reads four things:

- a test that sends two orders for a slot's last place at once fails on the old `api/orders.js` and passes on your fix
- `notes/overbooking.md` says which review was right, and why the other was wrong
- `npm test` passes
- a test in `test/` fails on `api/orders.js` as it was at the start

It runs your tests only in a copy of the folder, twice: on the project as it is, and on a copy with `api/orders.js` and the other files you changed put back as the lesson started them. It also sends two orders for a slot's last place at once itself, so a fix that tells both customers 201 and then drops one order fails, however your own test is written.

What the check can't see is whether you opened the lines each review relied on: it reads your files, not your session.

What only you can judge: from your note alone, could Theo tell a customer why the 08:00 slot can't be overbooked now?

<a id="on-your-own-computer"></a>
## On your own project

On a project of your own:

1. Run each reviewer as a read-only subagent, with `tools: Read, Grep, Glob` in `.claude/agents/<name>.md`, as the bakery's `back-office-reviewer` is, and ask each one to list the files it read. Without that line, you can't weigh scope.
2. Ask the reconciling session to quote the lines each review relied on. A fresh reviewer isn't biased by having watched the work, but it isn't automatically informed either ([Best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost)).
3. Settle what reading can't with a test you see fail first. Give Claude the check to run, as `npm test` is here ([Best practices](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run)).
4. The fix here holds within one server process writing one JSON file. A real ordering system keeps its orders in a database, and there the fix is a transaction: the read, the check and the write commit together, or not at all.

## Technical detail

| Mechanism | What it does | How to verify | Failure case | Reference |
|---|---|---|---|---|
| A read-only subagent | a separate context, with tools limited to reading | its frontmatter `tools:` line; it can't edit | a reviewer that followed one order still reports confidently | [Subagents](https://code.claude.com/docs/en/sub-agents) |
| "List the files you read" in the reviewer's prompt | makes its scope something you can inspect | the review's **Read:** line | a reviewer can read the right file and still not follow two requests through it | [Best practices](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run) |
| A test run before the fix | shows the finding failing on the code as it is | it fails, then passes after the fix | a test that sends the orders one after the other passes on the broken code too | [Best practices](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run) |

## Go further

- [Best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost): what a fresh reviewer gives you, and what it doesn't.
