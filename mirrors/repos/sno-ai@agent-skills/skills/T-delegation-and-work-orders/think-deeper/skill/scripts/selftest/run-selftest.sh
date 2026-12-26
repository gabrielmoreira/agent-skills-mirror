#!/usr/bin/env bash
# Text contract: the load-bearing rules must still be present in this skill's SKILL.md.
# Only files shipped inside this payload are read.
set -Eeuo pipefail

# Python must not write bytecode here: a generated __pycache__ would leave stray
# files inside the skill directory.
export PYTHONDONTWRITEBYTECODE=1

selftest_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
skill_dir="$(cd "$selftest_dir/../.." && pwd)"
source_skill="$skill_dir/SKILL.md"

[[ -f "$source_skill" ]] || { printf 'missing source skill: %s\n' "$source_skill" >&2; exit 1; }

python3 - "$source_skill" <<'PY'
import pathlib
import sys

text = " ".join(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8").split())
rules = {
    "purpose stays; the question and the answer are replaced": "The owner's purpose stays. The question and the answer are what get replaced.",
    "purpose is never asked or invented": "Never ask for it and never invent it.",
    "answers point to something opened or run": "points to something you opened or ran in this session",
    "missing material is said, not remembered": "written `not available`. Nothing is filled from memory.",
    "the straight answer is drafted and not shown": "Answer the request as asked, from what you opened, and do not show it.",
    "the draft is pressed, not the owner": "Put each follow-up below to your draft, and answer it from something you open now. Not to the owner.",
    "follow-up: what kind of thing is this": "**What kind of thing is this?**",
    "follow-up: what is it for": "**What is it for?**",
    "follow-up: and then what": "**And then what?**",
    "follow-up: who reacts": "**Who reacts?**",
    "follow-up: is it required": "**Is it required?**",
    "follow-up: says who": "**Says who?**",
    "follow-up: what works against it": "**What works against it?**",
    "follow-up: what will he ask next": "**What will he ask next?**",
    "the next follow-ups are answered now": "and the one he should ask and will not know to. Answer all four now.",
    "pressing follows what was read": "when an answer raises a new question, that question comes next",
    "a generic finding is deleted": "A finding that would read the same under a different request is deleted.",
    "a belief may simply hold": "`holds` is an ordinary result; do not hunt for a failure.",
    "readers read the draft": "**Have independent readers read the draft.**",
    "readers work alone": "sees neither another reader's answer nor your step 4",
    "another vendor is looked for by command": "check which agent commands are installed",
    "another vendor gets a seat": "give it at least one seat, the decider or the other side first",
    "a belief is never settled for a reader": "decisions only: a belief is never settled",
    "readers keep to big things": "big things only; a remark on citation form, wording, layout or hedging makes the answer useless",
    "one round and no odds": "One round. No reader answers another, and no one is asked for a probability.",
    "a reader's fact is a claim": "is a claim until a text or the record confirms it; agreement among readers is not confirmation.",
    "a simulated reaction is no forecast": "is something to prepare for, never a forecast.",
    "bigger work is left out": "goes on a `Left out` list with a one-line reason, and is not done.",
    "nothing-changed exit line": "`Nothing to change; answering it as asked.`",
    "missing material never takes the nothing-changed exit": "Material you could not find is not a reason to take this exit",
    "any change is shown before it is answered": "Something changed: show the lines and the better question as below, and stop. Do not give the",
    "the stop is the ordinary exit": "revised answer yet. This is the ordinary exit.",
    "a failed belief is said in the block": "has no answer because a belief under it failed: the block says so.",
    "the answer comes only after approval": "After approval, give the answer in a form a person outside the field can act on and check:",
    "at most five lines are shown": "At most five numbered lines, the one that changes most first, each one or two sentences.",
    "the answer says what would make it wrong": "Would make this wrong: <the fact that, if it turns out otherwise, reverses the answer>",
    "the answer says what checked it": "Checked by: <the outside check and what it returned | no outside check available>",
    "the shown block stays short": "Everything above the better question stays under fifteen lines.",
    "better question stands alone": "a person or a model that never saw this conversation can act on it",
    "original wording stays beside it": "As you asked it: <the original, word for word>",
    "open points stay open": "written as open and not guessed",
    "answer in a form a non-expert can check": "what to do next and by when, what would make this wrong, and what to confirm with a named person, office or source",
    "struck line leaves the better question": "is taken out of the whole text before it is used, including where another line relies on it; what another line or the original request asks for on its own stays.",
    "outside check can come out the other way": "a check that would pass whether the result were right or wrong is not one",
    "own judgment is no outside check": "`no outside check available`; your own judgment is not a substitute.",
    "approval stop on a changed question": "Work on the better question starts only after the owner approves; silence is not approval.",
    "original limits survive approval": "every limit in the original still holds.",
    "no question answered silently in place of another": "never a different question answered silently in its place.",
    "check result reported on every exit": "On every exit, when the work is done, run the outside check and report what it actually returned",
    "answer does not grow at report time": "Anything else you noticed gets one closing line at most and is never worked on.",
    "work never waits on the owner": "the work never waits on it.",
    "caution is not a finding": "**Caution is not a finding.**",
    "methods not vocabulary": "Change methods, not vocabulary.",
    "never judge your own result": "do not replace it with an assessment of your own work.",
}
missing = [name for name, phrase in rules.items() if phrase not in text]
if missing:
    raise SystemExit(f"missing think-deeper rules: {', '.join(missing)}")
PY

printf 'think-deeper text contract passed\n'
