# brief.ts: the brief as code

A project's brief.ts is a module whose default export is `brief({...})` from `raea/brief`. raea runs it, `raea goal
check` holds the work to its `goal`, and tsc checks it against the same types raea reads. Everything you need to write
one is on this page, so you don't need to open the SDK.

## The shape

```ts
import { brief, cut, rules } from "raea/brief"

export default brief({
  title: string,              // the project as people name it
  for?: string,               // the client or person it's for
  audience?: string,          // who watches, and where
  believe?: string,           // the one thing they should think afterwards
  voice?: string, look?: string, sound?: string,
  notDoing?: string[],        // the anti-goals
  assumed?: string[],         // facts you wrote that the person hasn't confirmed, by key ("audience")
  sections?: { heading: string, text: string }[],
  goal?: Goal | Goal[],       // what the work is held to: cut(), rules(), scene(), kit(), shot(), playable()
  plan?: PlanFile,            // tasks (raea/task plan()), inline or imported
})
```

A goal made with `cut({...})` or `rules({...})` takes these fields:

| Field | What it is |
| --- | --- |
| `aim` | what the goal is, in the person's words |
| `rules` | `{ id, run?, timeout?, file? }[]`: what must hold before you stop (below) |
| `cut` | a cut job's contract, the brief as rules (below) |
| `deliverables` | files that must exist when it's done, relative to brief.ts (a cut goal lists its own) |
| `previews` | what it shows but never delivers (`review/` and `previews/` when left out) |
| `checks` | the project's own `check()`s from raea/check, imported into brief.ts |
| `name`, `after`, `step` | for several goals in order: a goal's name, the goals before it, its workflow step |

## A cut job's contract (`cut: {...}`)

Every `from` is the brief's own words, copied from its text file as they are, so a person can find the line the
rule came from. raea refuses a `from` it can't find.

| Field | Type | What it holds |
| --- | --- | --- |
| `brief` | `string` | the brief as text, relative to brief.ts (`pdftotext -layout brief.pdf brief_docs/brief.txt`) |
| `count` | `{ value: number, from }` | how many cuts the brief asks for. Fewer planned stays open until a person answers an `open` item about `"count"` |
| `seconds` | `[least, most]` | a cut's length when the cut doesn't give its own |
| `formats` | `string[]` | `"9:16"`, `"16:9"`, `"1:1"`, `"4:5"`: every cut's formats when the cut doesn't give its own |
| `cuts` | `CutPlan[]` | one per cut: `{ id, angle?, kind?, hook?, text?, formats?, seconds?, beats? }` |
| `say` | `{ text, from, every? }[]` | what is said or shown in every cut (`every: false`: one cut is enough) |
| `never` | `{ text, from }[]` | what no cut says or shows: a banned claim, a word, a name |
| `cta` | `{ text, from, also?, within? }` | the line every cut ends on, heard or shown in its last `within` seconds (8 by default); `also` lists other lines the brief rotates |
| `open` | `{ question, from, about?, answer?, by? }[]` | the brief's open items (TBD, to confirm). Each holds the job open until a person's answer is written in, with who gave it |
| `frames` | `boolean` | every face whole and every text big enough, in every frame (true by default) |

A cut's `id` is `[a-z0-9_]` and unique. Each format lands as `out/cuts/<id>_<format with x>.mp4`, for example
`out/cuts/a1_s1_9x16.mp4`. `text` is `"captions"`, `"hook"` or `"none"`. `kind` is `"solo"` or `"mashup"`. `hook` is
one of the brief's hook types, as the brief names it.

A playable is `goal: playable({ aim, playable: { game: "game.tsx", orientation?, networks? } })`. It's held to both
orientations and every network unless brief.ts says otherwise, so a brief that asks for one shape writes it:
`orientation: "portrait"` for 9:16, `"landscape"` for 16:9. A brief that names its networks lists them in `networks`.

A cut's beats are yours, never the brief's: plan them in your own notes, never in brief.ts. Nothing grades a plan
against itself.

## Rules

| Kind | Example | How it's checked |
| --- | --- | --- |
| `run` | `{ id: "tests", run: "bun test" }` | the command must exit 0 in brief.ts's folder (300 s unless `timeout` says otherwise) |
| `file` | `{ id: "sheet", file: "review/sheet.png" }` | the file must exist (`a\|b`: either one; `dir/`: three or more pictures in it) |
Nothing else is a rule: a sentence that must be true of the work ("the wordmark is on screen at the end") is how you
build it, not something a model grades after (raea docs/check.feature). Where it can be measured, make it a `run`
rule or a `file`; otherwise leave it to the person's review.

## An example

```ts
// brief.ts
import { brief, cut } from "raea/brief"

export default brief({
  title: "Juniper Tea · street interviews, round 1",
  for: "Juniper Tea",
  audience: "TikTok and Reels, 25-40, already buying loose-leaf",
  believe: "Juniper tastes like the tea shop, at home",
  goal: cut({
    aim: "Ten 9:16 cuts from the street interviews, each ending on the free-trial line",
    cut: {
      brief: "brief_docs/brief.txt",
      count: { value: 10, from: "10 unique cuts total" },
      seconds: [20, 40],
      formats: ["9:16"],
      cuts: [
        { id: "a1_s1", angle: "Angle 1", kind: "solo", hook: "Direct Problem", text: "captions" },
        { id: "a1_s2", angle: "Angle 1", kind: "mashup", hook: "Reaction", text: "captions" },
      ],
      say: [{ text: "free shipping over $35", from: "Mention: free shipping over $35", every: false }],
      never: [{ text: "cures", from: "Never claim the tea cures or treats anything" }],
      cta: { text: "Try Juniper free for 30 days", from: "CTA: \"Try Juniper free for 30 days\"" },
      open: [
        {
          question: "The footage holds 4 usable interviews, not 10: deliver 4 this round?",
          from: "10 unique cuts total", about: "count",
          // left out until a person answers at a stop (ask it there as a [TO CONFIRM] line); then their words and who
          // gave them. Never an answer you write in a person's name: raea cloud refuses one no person gave
          answer: "Yes, 4 now and the rest after the reshoot", by: "the client's producer",
        },
      ],
    },
  }),
})
```

Write it, then run `raea check`. It names each rule that doesn't hold and the line of the brief it came from.
