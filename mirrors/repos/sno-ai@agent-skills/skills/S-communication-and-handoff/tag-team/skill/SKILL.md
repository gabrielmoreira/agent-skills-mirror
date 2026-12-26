---
name: tag-team
description: "Put two agents on one task: one builds, the other reviews, and they settle the findings between themselves. Use when asked to pair agents, check the result of their task, or continue their interrupted work. Use peer-review to review unrelated existing work and handoff to pass on other tasks."
requires:
  programs:
    - {name: reach, min_version: "2.12"}
  harness:
    - {slot: 4.shell, need: required}
---

# tag-team

One command starts two new agents on the same task in the current project folder. The first
implements. The second reads the result and the changed files and answers with concrete
defects or an explicit no-defect result. Their assignments tell them to keep exchanging fixes
and reviews through Reach, the messaging layer between agents (see the `reach` skill). The
command returns a task reference. Use it to find the result or continue from saved progress in another conversation.

Needs: Sno Station with Reach 2.12 or later, tmux, and two signed-in agents from different
model vendors. Reach picks them from `${XDG_CONFIG_HOME:-~/.config}/sno/agent-harness-routing.toml`. The routing ids are
`claude-code`, `codex`, `agy`, `grok`, `hermes`, and `opencode`.

## Before you start

1. Check that `sno reach pair --help` lists `--status` and starts nothing. If the
   `sno` command itself is missing, Sno Station is not installed: stop and
   point the person to its install instructions at https://github.com/sno-ai/agent-skills#all-skills-with-sno-station. If
   `sno` runs but the help does not list `--status`, its Reach program is older than required and
   `sno setup` updates it. In both cases do not imitate the pair by hand.
2. Both agents run with approval prompts off. Start a pair only when the person asked for
   one. If you are proposing it yourself, say that the two agents will act without asking
   and wait for a yes.
3. Write the task as one self-contained string. The two agents are new: they have none of
   this conversation. Name the goal, the files or area, and how to tell it is done.
4. Run it from the folder the work belongs to. Both agents start there.

## Start the pair

```bash
sno reach pair "Fix the login redirect so a signed-out visitor returns to the page they asked for"
```

The command takes exactly one nonblank task string, and the string must not begin with `-`: a
task copied from a list as `- fix the login` is read as an option and refused. Start it with a
word.

## Read what it prints

- `Agents use <a> (<vendor>) and <b> (<vendor>).` This run has one agent from each of two
  vendors, so the review comes from the other vendor.
- `Task: <task-reference>` names the task for both roles. Save it with the user's work.
- `Implementer: <address>; view: tmux attach-session -t <name>` and the same line for
  `Reviewer`. Pass both lines to the person unchanged: that is how they watch.
- `Review returned by <address>:` followed by the review that closed the review assignment.

The command waits a few minutes for a terminal review answer and then returns. A final line saying
`no verified review result` means only that no review reached this command before it
returned; the two assignments stay stored. It does not show that the pair failed, and it does
not show that both agents are still working. Check before you report: `sno reach seats --json`
for the two addresses, then read each window with `tmux capture-pane -pt <name>`, the name in its
`view:` line (`sno reach watch` prints nothing for a window that stands still). Tell
the person what you saw and give the two `view:` lines. Do not start the pair again.

One exception: a window that has closed, or stands at a folder-trust, sign-in or first-run
question, never took its task. That question is the person's to answer: ask them to open that
agent once in this folder, answer it and exit. Then end both windows with
`tmux kill-session -t <name>` and start the pair once more.

## Check progress or retrieve the result

Run `sno reach pair --status <task-reference>` from any conversation on this computer. Read
the latest saved reports from the implementer and reviewer. `running` with findings means
the review is open. `failed` is a failure. Report the task complete only when the current
assignments show completion and give the deliverable paths. A later handoff can leave an
older assignment in the history; use `sno squad` to identify the current owner. If status
shows a missing report, say which result is still unknown.

## Continue interrupted work

When the user asks to continue this task with another agent, read `sno reach pair --status`
for its task reference and open the saved progress file for the interrupted role. Check
`sno squad` for the current owner and whether its conversation has exited. If the owner is
still active, use the live transfer in the `handoff` skill. If it exited, use that skill's
sender-gone procedure with the agent the user chose. For a named replacement, use a fresh
receiver and create its transfer card before release. Carry the original work, card and reply destination
into the receiver assignment. Keep the paired roles separate when completing a review. The receiving
agent updates the same task progress and reports the actual result on its own transfer card. After release,
tell the other member of the pair the new address before it sends any new review request or fix. The receiver
reads the latest reports through `sno reach pair --status <task-reference>`, including replies addressed to
the previous agent.

## While they work

- The pair is self-contained. Do not start a third reviewer and do not run `peer-review` on
  the same change while the pair is still exchanging fixes.
- To look without interrupting: `sno reach watch <address> --timeout 60 --idle 10`.
- To say something to one of them: `sno reach call <address> "<text>" --timeout 120`.
- The two agents edit the same checkout you are in. Leave the files they are changing alone
  until the review is clean.

## When it refuses

- `pair requires one nonblank task string`: pass the whole task as one quoted argument.
- The usage line is printed and nothing starts: the task began with `-`. Reword it to start
  with a word.
- `no different-vendor pair available; no agents started`: report the agents and reasons
  printed by the command.
- `no implementer started`: the first agent could not be launched; nothing is running. Report
  the line as printed.
- `pair assign <address>: delivery failed`: both agents started but one of them did not get
  its assignment, and the command stops without waiting for a review. Report the line as
  printed, check both addresses with `sno reach seats --json` and `sno reach watch`, and do
  not start the pair again.
- `reviewer launch failed ... only implementer started`: one agent is working without a
  reviewer. Tell the person, and offer `peer-review` on the result once it is finished.
