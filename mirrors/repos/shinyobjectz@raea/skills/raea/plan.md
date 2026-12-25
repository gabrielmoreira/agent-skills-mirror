# Planning and tasks: the brief's plan

Every raea project keeps its work in one place: the `plan` of its `brief.ts`, written there or in a `plan.ts` the brief
imports. It is plain data in TypeScript, `plan({ tasks })` from "raea/task" (also handed on by "raea/brief"), and it is
the to-do list the person sees in the raea app. It is the only list, and a message from the person isn't a task until
you plan one. You keep it: plan in it before work of more than one step, put on each task the feed item it waits on,
close it with what you made, and add what you find left to do. Do this whether or not the person ever opens it; a plan
nobody maintains is a blank list, and a blank list tells them nothing about where their project stands.

The plan holds tasks, not rules. What the work must pass is the brief's `goal`, checked by `raea check`
([SKILL.md](SKILL.md)); never copy a rule into the plan as a task. An object's build plan (the parts a procedural
object is checked against) is `NAME.parts.ts`, not this.

## Where it is, and how you reach it

- In the raea app (it launched you): the plan tools, `plan_read`, `plan_add`, `plan_update` and `plan_close`
  ([reference/feed.md](reference/feed.md)). Each turn's prompt also carries `raea://plan/<project>`: the open tasks by
  id. Use the tools rather than writing the file yourself, so the person's list changes at once.
- Anywhere else (a terminal in the project's folder, a headless run, a raea cloud agent VM): `raea goal tasks` lists the
  open tasks by id (`--json` the whole plan), and `raea goal tasks --apply EDITS.json` (or `-` for stdin) applies
  edits by id, the same edits the plan tools make: `[{ "op": "state", "ref": "t-k3x9q2ab", "state": "done" }, { "op":
  "add", "title": "Grade the hall", "under": "Look" }]`. It reads the plan by running the brief, and writes each edit
  back into the literal that holds it, keeping every other value and comment. The app reads it again while the
  person's to-do list is open and before each of its agents' turns, so they see your changes.
- A project with no plan gets one on the first edit: `plan.ts`, imported by brief.ts and given to the brief as `plan`.
  You may write it inline in brief.ts instead, or split it across modules the brief imports; every one of them must be
  reached from brief.ts, as every raea file must.
- Write tasks as plain values: objects, arrays, strings, numbers, `true`, `false` and `null`. A task built by code (a
  `.map`, a spread, a variable) can be read but not edited, and `raea goal tasks --apply` refuses it, naming its file
  and line. Keep every `id` as it is, and give a new task one (`t-` and eight lowercase letters and digits); an edit
  gives one to a task that has none.
- Find the folder with `raea project --json` (SKILL.md section 0).

## What a plan looks like

```ts
import { plan } from "raea/task"

export default plan({
  title: "Stay",
  keywords: ["TODO | DONE DROPPED"],
  tasks: [
    {
      title: "Look",
      tags: ["look"],
      tasks: [
        {
          id: "t-k3x9q2ab",
          keyword: "TODO",
          priority: "A",
          title: "Light the oil door",
          deadline: "2026-11-20",
          props: { AGENT: "a-light", ITEM: "i-door-2" },
          notes: ["- [X] warm key from the lamp", "- [ ] cool fill from the window", "- [ ] rim on the handle"],
        },
        {
          id: "t-k3x8m1zz",
          keyword: "DONE",
          title: "Grade the hall",
          closed: "2026-11-14 16:40",
          props: { ITEM: "i-hall-2" },
          notes: ["Graded warm; the window stays cold. [the hall](item:i-hall-2)"],
        },
      ],
    },
    {
      title: "Sound",
      tasks: [{ id: "t-k3xa0c4d", keyword: "TODO", title: "Score the door opening" }],
    },
  ],
})
```

- **Entries without a keyword are stages** (`Look`, `Sound`): they group the tasks under them. A task is an entry with
  a keyword. An entry's own `tasks` are what's under it.
- **Keywords are the file's own.** `keywords` lists the plan's sequences, each with `|` splitting the open words from
  the ones that close a task. A plan the app makes has `TODO | DONE DROPPED`: `TODO` open, `DONE` finished, `DROPPED`
  no longer wanted. A team's plan may have more (`TODO MAKING REVIEW | DONE DROPPED`, or its own words); raea reads any
  of them that way. Use the plan's own words and add none of yours. Where an open task stands (under way, waiting on
  the person) is read from its item and from the work on it, so you needn't mark it as you go.
- **`priority`** `"A"`, `"B"` or `"C"`. Use A for what blocks everything else, sparingly.
- **`tags`**: a list of words. A task inherits its stage's tags, and the plan's own `tags` are every task's. The
  feed's views and an item's tags read them.
- **Dates**: `deadline` when it's due, `scheduled` when to start it, `closed` stamped when a task closes (in the app
  the tools stamp it). A day is `"2026-11-20"`, a time `"2026-11-20 14:02"`, a repeat after it `"2026-11-24 09:00 +1w"`.
- **`props`**: `ITEM` the feed item it stands on or made, `AGENT` who has it by agent id (an `@name` while no agent has
  that name), `FROM` what asked for it (`ITEM#COMMENT` for each note it answers, separated by spaces), `LINK` the same
  task in another tracker (below). Every value is a string. Anything else you add is kept. The task's id is `id`, never
  a property, and it never changes.
- **`notes`**: the lines under a task, one string each: its checkboxes (`"- [ ] x"`, `"- [X] x"`), words, links.
- **Links** by id, never by title, written `[words](target)`: `[the hall](item:i-hall-2)` for a feed item,
  `[](id:t-k3x9q2ab)` for another task.

## When to plan

Planning is part of the work, not a step you may skip: the plan is how the person sees what you're doing, and the
list they act on. Plan before you make anything that takes more than one step, and keep the plan true as you go.

- **Before work of more than one step**: write its steps as tasks under a stage, each one small enough to finish in
  a turn or two. A one-step ask needs no task: do it and answer.
- **When the person sends you notes** (a round of comments on an item, or a list of fixes in a message): plan them
  before you touch anything. See the next section.
- **At the start of a project**: its stages (Look, Script, Make, Sound, Deliver, or what fits), with the first few
  tasks under each. A long plan nobody will reach is noise: plan the next stretch in detail and the rest as stages.
- **When you find more to do** (a fix `raea check` names, a shot you need, a question for the person): add it
  where it belongs, instead of keeping it in your head or in a chat message.

## Notes from the person: plan them first

A round of notes is what the person saw, in their words ("jaw looks broken", "splats here", "approved! looks
good!"). It isn't a plan, and copied into the to-do list it tells nobody what will be done. So before you change
anything:

1. **Read every note in the round**, with where it's pinned and what's on the item there.
2. **Write the work as tasks, in your words**: what you'll change, where, and what done looks like. "Rebuild the jaw
   hinge so the mouth opens without tearing at the corners", not "jaw looks broken". Several notes that are one fix
   are one task (its steps as checkboxes); one note that is several fixes is several tasks.
3. **Link each task to the notes it answers**: `FROM` the item and comment ids as `ITEM#COMMENT`, as many as it
   answers, separated by spaces (`props: { FROM: "i-head-5#c-a1 i-head-5#c-a4" }`). In the app that's `plan_add` with
   `"from": "i-head-5#c-a1 i-head-5#c-a4"`. The person's to-do list then shows your tasks in place of their notes;
   a note no task names stays listed as waiting for you.
4. **A note that asks for nothing** (an approval, a thank-you, a question you answer in a line) gets no task: settle
   it at once (`comment_task` with `state: "done"` and a line; outside the app `raea show --on ITEM --done ID --note
   LINE`).
5. **Then work the tasks in order**: mark the notes each one answers working as you start it (`comment_task`), and
   close both when the version that settles them is posted (`feed_post` with `answers`, or `raea show FILE --replaces
   ITEM --done ID...`).

## As you work

1. **Start**: read the plan (`plan_read`, or the turn's plan block). Find the task you're on, or add it.
2. **As you go**, tick its checkboxes as each step is done (`plan_update` with `check: N`, 0 first).
3. **Waiting on the person** (a pick, an approval, a note): put the item they're to look at on the task (`plan_update`
   with `item`). When they approve that item, or any later version of it, the task closes DONE on its own, stamped
   `closed`, with nobody asked. That's how the storyboard a gate waits on, a cut sent for approval or a question they
   answer closes its task.
4. **Close it** as you finish, in the same turn, when nothing waits on the person: `plan_close` with the item you
   posted (feed_post's answer) and one line on what was done. That stamps `closed` and links the work. Outside the
   app: change `keyword` to the plan's closing word (`"DONE"`), add `closed: "YYYY-MM-DD HH:MM"`, and put the item's id
   in `props.ITEM`.
5. **No longer wanted**: `plan_close` with `state: "dropped"` and why. Remove a task only when it was a mistake; a
   dropped task keeps the record of what was decided.
6. **Before you end the turn**: every task you finished is closed, and every one that waits on the person has its
   item on it.

The calls, as the app's tools take them (every task by its id, from `plan_read` or the turn's plan block):

```text
plan_read   {}                                    or {"full": true} for the whole file
plan_add    {"tasks": [{"title": "Light the oil door", "under": "Look", "checks": ["warm key", "cool fill"]},
                       {"title": "Rim on the handle", "under": "t-k3x9q2ab"}]}
plan_add    {"tasks": [{"title": "Rebuild the jaw hinge so the mouth opens without tearing", "under": "Fixes",
                        "from": "i-head-5#c-a1 i-head-5#c-a4", "checks": ["hinge pivot", "corner weights"]}]}
plan_update {"changes": [{"id": "t-k3x9q2ab", "check": 0}]}
plan_update {"changes": [{"id": "t-k3x9q2ab", "item": "i-door-2"}]}    the person approving i-door-2 closes it
plan_close  {"id": "t-k3x9q2ab", "item": "i-door-3", "note": "Warm key at 3200K, cool fill from the window."}
plan_close  {"id": "t-k3xa0c4d", "state": "dropped", "note": "The person cut the scene."}
```

`under` is a stage's words (made when there's none) or a task's id (a subtask); an id that isn't in the plan is
refused, not made into a stage. Each answer lists the open tasks again, with the new ids.

## Big work: subtasks, checkboxes and progress

- **Subtasks** for steps that each take real work or go to different agents: `plan_add` with `under:` the parent's id.
  raea counts a parent's progress from its closed subtasks; nothing writes a count into the file.
- **Checkboxes** for small steps inside one task (`checks` on `plan_add`, `add_check` on `plan_update`): `"- [ ]"` and
  `"- [X]"` lines in its `notes`. With no subtasks, progress counts these.
- Keep it to two levels under a stage where you can. A plan the person can skim beats a complete one.

## What the person sees

The to-do list in the app (the checkbox in a feed's header, and the Inbox's for every project) is this file: one line
a task with its checkbox, its words and who has it; subtasks under their parents; done tasks folded under a count.
They add, tick, reword, reorder and remove tasks there, and those are edits to the brief's plan too, so read the plan before
you change it rather than trusting what you read earlier. A round of notes sent on an item shows as one line ("6
notes on “Head v5”") until you plan it; then your tasks stand in its place. The notes themselves you mark with
`comment_task` ([collaborate.md](collaborate.md)).

## The same task in another tracker: LINK

A team that also tracks work in Linear, Asana, Jira, GitHub or its own system keeps a task in step with its item
there. Nothing in raea is written per tracker: the file says it all.

```ts
export default plan({
  keywords: ["TODO MAKING REVIEW | DONE DROPPED"],
  trackers: {
    linear: { "In Progress": "MAKING", "In Review": "REVIEW", Done: "DONE", Canceled: "DROPPED" },
  },
  tasks: [{ id: "t-k3xb7e2q", keyword: "REVIEW", title: "Hero cut", props: { LINK: "linear:ENG-12 asana:1209876543" } }],
})
```

- **`LINK`** names the task's item in each other tracker as `SYSTEM:ID`, one per system, separated by spaces. The ID
  is the tracker's own key (`ENG-12`, `acme/site#12`, a Trello short link), never a URL; a URL goes in the task's
  notes. One tracker item is one task. Never change a `LINK` someone else wrote: a sync reads it.
- **`trackers`** maps each system's statuses to the plan's keywords. A status coming in becomes its keyword; a keyword
  going out becomes the first status listed for it. Each keyword must be one of the plan's `keywords` words.
- **Fix what's wrong yourself.** `checkPlan` (below) names each problem with its fix: an entry that isn't
  `SYSTEM:ID`, a URL, a system twice on one task, one tracker item on two tasks, a mapped keyword the plan doesn't
  have. Nothing else is required, so stages that only group, hold notes or hold settings are never flagged.

## Extending it: @raea/task

`@raea/task` (raea's `sdk/task`) is the plan in TypeScript, and what the app itself uses. A plugin or a script can:

```ts
import { readPlan, applyEdits, openTasks, definePlanKind, defineKeywords, defineProperty, checkPlan, trackersOf, keywordFor, statusFor } from "@raea/task"
import { usePlan, PlanOutline, Agenda, BoardLanes } from "@raea/task/react"

defineKeywords({ name: "shots", words: "SHOT LIT GRADED | APPROVED" })
defineProperty({ key: "SHOT", about: "the shot's number", check: (v) => (/^\d+[a-z]?$/.test(v) ? undefined : "a shot number, like 12 or 12a") })
definePlanKind({ name: "shot", keywords: "shots", props: ["SHOT"], defaults: { tags: ["shot"] } })

const plan = readPlan(file)                       // a plan's value (the brief's `plan`): every entry, every task
const { file: next } = applyEdits(file, [         // edits by id; every value it didn't touch is kept
  { op: "add", title: "Shot 12: the door", kind: "shot", props: { SHOT: "12" }, under: "Look" },
  { op: "state", ref: "t-k3x9q2ab", state: "done", item: "i-door-3" },
])
checkPlan(readPlan(next))                         // what's wrong, each with its fix: links, ids, kinds, properties
trackersOf(plan.tasks[0])                         // [{ system: "linear", id: "ENG-12" }]: its LINK entries
keywordFor(plan, "linear", "In Review")           // "REVIEW": a status coming in, by `trackers`
statusFor(plan, "linear", "DONE")                 // "Done": the status a keyword goes out as
```

A word of a plugin's sequence written into a plan adds that sequence to the file's `keywords`. `board`, `agenda` and
`outline` are views of a plan; `defineView` adds one, and `useView(plan, name)` builds it in React. `answerPlanTool`
answers the four plan tools on any plan, for a host of your own; `writeBack` (with `planSpan`) writes a changed plan
into the TypeScript that holds it, as `raea goal tasks --apply` does.
