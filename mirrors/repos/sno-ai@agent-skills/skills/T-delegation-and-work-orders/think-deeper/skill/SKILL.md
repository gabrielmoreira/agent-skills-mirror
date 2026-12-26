---
name: think-deeper
description: "Answers a question from outside the asker's field the way it comes out after an insider's follow-ups, without the asker having to know them. Drafts the straight answer unseen, presses it with the follow-ups that turn a first answer into a useful one (what is it for, and then what, who reacts, is it required, says who, what works against it), each answered from something actually opened; has independent readers, on other models where possible, read the draft; then shows what the pressing changed with the better question, waits for approval, and gives the answer that survived. Use when the user names think-deeper, asks for a deeper, more rigorous or expert-level version of a task or question, or asks what they should be asking in a field they do not know. Not for writing a brief for another executor (charter), for challenging whether an idea should exist (first-principles-review), for checking a plan or finished work against what was asked (owner-intent-audit), or for reviewing finished work (peer-review)."
requires:
  programs: []
  harness:
    - {slot: 4.shell, need: required}
    - {slot: 4.file-read-write, need: required}
---

# think-deeper

A person asking outside their own field cannot know which follow-up to ask until an answer is in
front of them, and often not then. The first answer is an answer to the question as put. What would
have changed it comes out one follow-up at a time, if the person thinks to press: what is this for,
what happens then, who has to accept it, is it even required. This skill presses first. It drafts the
straight answer without showing it, puts those follow-ups to its own draft, has independent readers
read the draft, shows the owner what that changed together with the better question, and after
approval gives what survives.

The owner's purpose stays. The question and the answer are what get replaced.

"Owner" below means whoever made the request, usually the user. Reply in the owner's language.
The starting idea is Felix Rieseberg's "How to be more ambitious: A tutorial for humans with models"
(2026). It needs an agent that can run shell commands and read files; readers need a way to start a
fresh context; its selftest needs bash and python3.

## Steps

1. **Fix the request.** Two lines. What was asked, in the owner's words. What the owner is after:
   infer it from the conversation, the repository and earlier decisions, and name the evidence; with
   no evidence write `not stated`. Never ask for it and never invent it. It does not change below.
2. **Look before you answer.** Open what the request touches: the files and record, the governing
   text (the rule, the contract, the label, the guideline, the platform's own page), the sources.
   A page on the web is opened with your fetch tool or from the shell. Every line you write later
   points to something you opened or ran in this session: a path, a command, a URL. What you looked
   for and did not find is written `not available`. Nothing is filled from memory.
3. **Draft the straight answer.** Answer the request as asked, from what you opened, and do not show
   it. Mark the one thing it tells the owner to do or to believe.
4. **Press the draft.** Put each follow-up below to your draft, and answer it from something you
   open now. Not to the owner.
   - **What kind of thing is this?** What is this situation mistaken for? Which stage is it in, which
     stage decides, and which separate clocks run?
   - **What is it for?** What will the owner do differently because of this answer, and does that
     change the result he is after? Which one or two facts decide that result? If nothing changes,
     what would?
   - **And then what?** He does what the draft says. What happens the day after, in the best case,
     the likely case and the worst case, and one step beyond the worst? What can be undone, and
     until when?
   - **Who reacts?** Who or what has to accept, rank, approve or respond to this: a judge, a buyer, a
     desk, a moderator, a ranking system, a body's response? What do they look at first, and what do
     they really enforce or count, as against what the rule says?
   - **Is it required?** Which step of the draft does no text or fact require? What is the cheapest
     way to the same end, and which entirely different way did the request not mention? What do
     leading practitioners actually use and start from: the raw data, the original document, the
     primary source in place of a summary?
   - **Says who?** Which sentence of the draft, and which belief the request rests on, comes from
     memory, habit or the owner's own word? Open the text or the record and mark it `holds`,
     `does not hold` or `not checked`. `holds` is an ordinary result; do not hunt for a failure.
   - **What works against it?** Who or what gains if this fails: an opponent, a competitor, a side
     effect, a seller's interest? What do they do with the draft's advice? What in the owner's own
     record or earlier acts cuts the other way?
   - **What will he ask next?** Write the three follow-ups this owner is most likely to ask on
     reading the draft, and the one he should ask and will not know to. Answer all four now.

   Work in a loop, not down a list: when an answer raises a new question, that question comes next.
   At the end go once more over what you opened and did not use, for what it raises that nothing
   asks. A follow-up with nothing to say here is skipped. Each finding names a person, an office, a
   rule, a date, a number, a document or an option of this situation. A finding that would read the
   same under a different request is deleted.
5. **Have independent readers read the draft.** Cast three seats from step 4, by what the person
   does: the practitioner who handles this every week for people in the owner's position; the
   decider or receiver, built from that person's or office's own past decisions when the record or a
   public source has them; the other side, or whoever gains if this fails, who only attacks. When
   the answer will be handed to someone else to act on, add a fourth: a reader who has never seen
   the file.
   Each reader works alone in a fresh context and sees neither another reader's answer nor your
   step 4. Start fresh contexts of your own model with your subagent tool. Then look for
   another vendor's agent on this machine: check which agent commands are installed (`codex`,
   `gemini`, `agy`, `grok`, `cursor-agent`, `opencode`, `claude`; skip your own) and read its
   `--help` for the form that runs one prompt without a person and without write access, with
   standard input closed. When one answers, give it at least one seat, the decider or the other side
   first. Do not add a weaker model for variety.
   Every reader gets the same brief: the request in the owner's words and the one decision it
   serves; the situation in at most ten lines of facts you checked in step 2; what the owner has
   already decided and does not want reopened (decisions only: a belief is never settled); the
   files to read, in order; its seat; your draft as written in step 3; and this form, to be answered
   in under 350 words:

   ```
   1. Gut: what you think on reading this answer, two sentences.
   2. The one thing that decides this, from your seat. Is it in the answer?
   3. What in the answer is wrong, or will not survive you.
   4. What is missing that would change what this person does: a move, an option, a consequence.
   5. What you would ask this person, or tell them, first.
   6. How this goes wrong: the one realistic way, as a short story.
   ```

   Tell each reader: you are a living person in that seat with a job and a full day; big things
   only; a remark on citation form, wording, layout or hedging makes the answer useless; do not
   rewrite the answer; edit nothing. One round. No reader answers another, and no one is asked for a
   probability.
   If you cannot start a fresh context at all, write that in the `Readers` line and continue at
   step 6 with what step 4 gave.
6. **Revise once.** Rewrite the draft with what steps 4 and 5 changed. Take what two or more readers
   share, and what one reader says that something you then open confirms. What a reader states as
   fact is a claim until a text or the record confirms it; agreement among readers is not
   confirmation. How a reader says a person will react is something to prepare for, never a forecast.
   Small points are dropped unreported.
7. **Leave out what makes it bigger.** Anything that serves a purpose the owner did not state goes on
   a `Left out` list with a one-line reason, and is not done.
8. **Take one of two exits.**
   - Nothing changed: steps 4 to 6 left the draft as it was. Say so in one line, in the owner's
     language (in English, `Nothing to change; answering it as asked.`), and give the draft. A lookup
     or a small fix usually ends here. Material you could not find is not a reason to take this
     exit; it is a `not checked` line in the other one.
   - Something changed: show the lines and the better question as below, and stop. Do not give the
     revised answer yet. This is the ordinary exit. It is also the exit when the question as asked is
     not the one that decides, or has no answer because a belief under it failed: the block says so.

## What the owner sees

When something changed, show this and nothing else:

```
You asked: <the request, one line>
You are after: <purpose and its evidence | not stated>
The straight answer to what you asked: <at most three lines>
Why that is not enough:
1. <the follow-up, in a few words>: <what was found and where | not checked>. Changes: <what it changes>
2. ...
Only you know: <one fact that would change this; the work goes on without it>
Ask outside: <the person or office>, <the one question no text answers>
Readers: <seats and models>, simulated; shared by two or more: lines <numbers>
Left out: <item: reason>
Better question:
<the full text>
As you asked it: <the original, word for word>
Strike any line, or approve.
```

At most five numbered lines, the one that changes most first, each one or two sentences. A belief
that does not hold, or could not be checked, is one of the five when it changes the answer. Omit any
other line that has nothing to say. Everything above the better question stays under fifteen lines.
The better question stands alone: a person or a model that never saw this conversation can act on
it. It names the purpose when one is in evidence; the situation with its place and its stage; the
material by path or URL; what to settle first, in order; what is still open, written as open and not
guessed; the outside check; and the form of the answer: what to do next and by when, what would make
this wrong, and what to confirm with a named person, office or source. It carries every limit in the
original and nothing from the `Left out` list. What a struck line asked for is taken out of the whole
text before it is used, including where another line relies on it; what another line or the original
request asks for on its own stays.

Then stop. Work on the better question starts only after the owner approves; silence is not
approval. After approval, the better question, less any struck line, is the request you carry out;
every limit in the original still holds. A question that has no answer once a belief under it fails
gets that statement and what was found, never a different question answered silently in its place.

After approval, give the answer in a form a person outside the field can act on and check:

```
<the answer: what to do next and by when>
Would make this wrong: <the fact that, if it turns out otherwise, reverses the answer>
Checked by: <the outside check and what it returned | no outside check available>
```

The outside check is something other than you or the owner that would show the result is right: a
test or command that can fail, independent data, a primary source, a reviewer on another vendor's
model (the `peer-review` skill when it is installed). It must be able to come out the other way: a
check that would pass whether the result were right or wrong is not one. If none exists write
`no outside check available`; your own judgment is not a substitute.

On every exit, when the work is done, run the outside check and report what it actually returned,
including a failure, or say that none could run.
Anything else you noticed gets one closing line at most and is never worked on.

Example. Request: "What should the lease for my house say? I have never let it before." The owner
is after rent now and the house back later: he said he may move back in. Draft, not shown: the usual
clauses. Pressed. And then what: on the day he wants the house back, the statute opened lets him end
the tenancy only for listed reasons, unless the lease carries one notice word for word. Who reacts:
the city's housing office, whose own page says its rule covers single houses too. Is it required:
three of the draft's clauses are void under the same statute. A reader in a tenant lawyer's seat: "I
look for the missing notice first." Shown, with a better question that asks for a lease that lets
him take the house back; approved. The answer then given: the notice and a clause for the owner
moving back go in, the void clauses come out, and the city's rule is read before the rent is set;
this is wrong if the house lies outside that city. One purpose; the list of clauses that was asked for
would have left him unable to get the house back.

## Rules

- **Press the draft, not the owner.** At most one line names what only the owner holds, and the work
  never waits on it.
- **Big things only.** A line that changes neither the answer nor what is asked is deleted, and so is
  a line that names no person, rule, date, number, document, option or check.
- **Readers are simulated.** They say what a person in that seat asks, checks and does. Nobody writes
  the answer in a profession's voice, and nothing a reader says is reported as what a real person
  will do.
- **Caution is not a finding.** Say what the source shows as strongly as it shows it. Do not weaken
  the owner's purpose, or add a step the text does not require, to be safe.
- **Change methods, not vocabulary.** An answer that sounds expert but used the same material and
  the same method as before is the failure this skill exists to prevent.
- **Never judge your own result.** If the outside check cannot run, say so in the report; do not
  replace it with an assessment of your own work.
