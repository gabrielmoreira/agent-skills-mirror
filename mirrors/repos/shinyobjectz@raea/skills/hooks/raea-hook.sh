#!/bin/sh
# The raea plugin's hooks. Claude Code hands this script the tool call on stdin, before a Bash command, after every
# tool and as a turn ends, and `raea hook claude` answers it: media opened in the Mac's viewer is pointed at `raea show`
# once, a turn about to end runs `raea check --at done` on the brief's goals (nothing is checked after a save: a render
# checks its own output), and what the person sent from the raea app (the session's inbox) is handed over at the next
# step, a turn about to end going on to take it up; what waited while the
# session was closed is handed over as it starts again (SessionStart) or when the person next writes to it.
#
# It does nothing when raea isn't installed, and nothing when `raea skills install` has already put the same hooks
# in ~/.claude/settings.json, so they never run twice.
command -v raea >/dev/null 2>&1 || exit 0
grep -qs 'raea hook' ~/.claude/settings.json && exit 0
exec raea hook claude
