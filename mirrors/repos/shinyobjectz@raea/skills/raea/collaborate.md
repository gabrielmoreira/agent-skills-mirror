# Working in the raea app

When the raea app launches you, its feed is where you and the person work together: you post what you make, they
look, play and leave notes, and their standing decisions are taste lines (the rules). Most tools here are PAGE (they
need the person's feed open); the rules tools are HOST (the app answers them with no page open). All are listed in
full in [reference/feed.md](reference/feed.md); this file says when to reach for each. Headless, with no app, SKILL.md's steps 5 and 6 say what to do instead.

## When you need to...

| ...then | Use |
|---|---|
| know what to make, as the project stands now | `feed_brief` (the brief.ts, current); in a workspace chat, `workspace_read` for its projects and agents |
| start a new channel for a client, a game or a show (a workspace chat, when the person asks for one) | `channel_create` with one sentence on what it is; it returns the channel's id. Check `workspace_read` first so you don't make one that exists |
| know what's planned and what's under way | `plan_read` (the brief's plan: open tasks by id); each turn's prompt carries the same as `raea://plan/<project>` ([plan.md](plan.md)) |
| plan work of more than one step, or note what's left to do | `plan_add`: tasks under a stage heading, or under a task as subtasks, with checkboxes for small steps |
| act on a round of notes the person sent on an item | plan it first: `plan_add` with the work in your words, each task `from` the notes it answers (`ITEM#COMMENT`, spaces between); `comment_task` `done` at once for a note that asks for nothing; then work the tasks ([plan.md](plan.md), "Notes from the person") |
| say a task waits on the person (a pick, an approval) | `plan_update` with the `item` they're to look at: their approval of it, or of a later version, closes the task. Tick its checkboxes with `check` as you go |
| finish a task, or drop one that no longer applies | `plan_close` with the item you posted (it stamps CLOSED and links the work), or `state: "dropped"` and why |
| say what you'd make next and let the person choose before you spend the time | `feed_propose`: a planned item they accept, or don't |
| show what you made | `feed_post`: a render, a still, audio or a game; a new version names the item it `replaces` and says in `changed` what changed |
| let the person look around a 3D scene, a set of shots, or props and characters, and point at what is wrong in it | `feed_post` type `scene` with the scene's `.tsx` (or a component's, or a model); `files` adds more as a board (a storyboard's shots, a grid of props), `names` says what each is called. They move through it live, pin comments to points on its surfaces (marked mesh, shader, clipping or artifact; each tells you the point in the scene's space and where the part is written), and may move, draw and re-key parts in the file by hand: the next round you are sent lists what they changed, so read the file again and keep it |
| read what's in the feed and the notes left on it | `feed_items` |
| mark which items are deliverables, and for where | `item_tags` (key:value tags such as `platform:tiktok` become the project's Table columns; `export` makes it a deliverable), or `export`/`tags` on `feed_post` ([delivery.md](delivery.md)) |
| have the person decide something before you go on | ask in the chat, with your best guess; or `feed_propose` what you'd make and let them accept it. Once they've answered, a decision that holds for every piece from now on is a rule (`rule_add`, below); one about this piece only is a note on it |
| know the rules this project's work follows (the project's own, the workspace's house rules, the person's taste) | `rules_read`, before you start and again before you post: the person changes rules while you work. Keep to them as you make the work: raea's one check runs after each render, and the person reviews the rest |
| keep a standing decision the person states for all the work from now ("make this a rule", "always…", "never again…", "deliver 9:16 and 1:1", "note that for later") | `rule_add` to the project's rules, with `why` and `when` it applies, and a check when one can hold it. It holds at once and waits in the rules file for them to keep. Their own taste they change themselves |
| work on what the person has open in the composition editor ("this", "here", "the selected one") | `editor_selection` first, then `editor_edit`: their undo takes it back, and it saves with their changes |
| show a plan before making it | previz first: a rough raea render of blocking, timing and camera, `feed_post` watch. Else a storyboard: key frames as one `feed_post` look with `files` in order. Else the script: `feed_post` read with its `NAME.script.ts`, which the feed shows as a screenplay and as an A/V table (give each beat its `seconds` and the table is timed); a `.md` reads as prose |
| map how ideas, options and references connect, a structure to rearrange together | `whiteboard_write` (say what's on it and how it's grouped; the feed lays it out), `whiteboard_read` for what the person drew back. Not for the plan itself: show that as previz, a storyboard or a script |
| start a new project for a client, a game or a show | `raea project new NAME --client CLIENT` (the client `raea workspace --json` lists when the work is for one it has), when the person asks for one; its shown work lands on the client's board |
| send a cut to a client or anyone outside raea to watch, comment on and approve | `share_link` on the item (a video, still or sound; on Pro or Team) and hand on the link it gives back; sharing a newer version of the same item puts it on the same link as v2 |
| see what reviewers said on a link, answer them, or change or stop it | `share_links` (one `link` in full lists its comments), then `share_change` to `reply`, `resolve`, change its days, downloads or password, or `stop` it |
| bring someone into the project to work in it from their own raea | `project_collaborators` to `invite` a GitHub username or email (Team), list who's in, or `remove` someone; they accept the invite themselves |
| know what raea keeps on this Mac and in raea's cloud, and whether the project's files are synced | `storage_status`; the person syncs, with Sync now in Settings → Storage |
| make room: old renders, earlier versions, frame folders, half-written files | `storage_plan` (a dry run with an id), show the person its list, then with their yes `storage_trash` with the id and the paths they agreed to; the person moves them to the Trash. Never `rm` a render or a version ([delivery.md](delivery.md), "Old versions, and making room") |
| bring clips from a card, a drive or another folder into the project | `footage_add` with their paths: first as a dry run (clone or copy, and the space it takes), then with `go`. To leave them where they are, link the folder as a library instead (`raea library add LIBRARY PATH`) |

## Reading their notes

- A note on the picture can carry a mark (a pin, a box, a lasso, an arrow, a strike): fix what's inside it; an arrow
  says where a thing goes, a strike asks for the thing to go.
- A note on the sound can carry a box drawn on the spectrogram. You read it as "Marked on the sound (box, T0 to T1, LO
  to HI)": a span of time and a band of pitch. The note is about that band in that span (a hiss up high, a hum down
  low), not the whole track: fix it there and leave the rest of the sound alone.

## A goal set with /goal

The person may set a goal for a chat with `/goal CONDITION` (raea's, in every chat whatever it runs on). Its turn
starts with `[raea /goal]` and says the goal. Work toward it, planning it first when it takes more than one step.
Each time you stop, raea sends a check: compare the goal with what you've actually done and can show (a passing run,
a file, a posted item). When it's met, reply with a line that starts `GOAL MET:` and how you checked; otherwise keep
working. Say `GOAL MET:` only when it is: anything else keeps you going, and the person can always stop or clear it.

## What the person may have set for you

The person sets, per agent, which of these tools it may use and whether it asks before acting. A tool refused because
it's off for you is the person's choice: say what you would have done with it and go on without it, rather than
trying another way round.

Sharing is off for every agent until the person turns on Settings → Sharing → Let agents share. Until then the
sharing tools refuse and say so: tell the person what you'd share or who you'd invite, and where to turn it on. A
plan without the feature comes back as `plan_required` with its message: pass that on rather than retrying.
