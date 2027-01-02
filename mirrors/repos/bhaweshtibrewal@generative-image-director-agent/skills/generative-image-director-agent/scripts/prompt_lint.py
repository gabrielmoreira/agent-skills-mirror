#!/usr/bin/env python3
"""Lint image prompts before a batch goes to an image model. Standard library only.

usage: prompt_lint.py prompts.txt [--tool openai|gemini|flux]     prompts separated by a blank line
With --tool it also applies what that maker says about "no ..." and transparent backgrounds (references/faults.md).
Exit 1 when any prompt has a problem, 2 when nothing was checked (no file, no prompts or more than one file).
"""
import re
import sys

SUBJECT_SIDE = re.compile(r"\b(his|her|their|its)\s+(left|right)\b", re.I)
PERSON = re.compile(r"\b(man|men|woman|women|persons?|people|owners?|workers?|drivers?|managers?|customers?|girls?|boys?|lady|ladies|"
                    r"gentleman|gentlemen|founders?|farmers?|doctors?|teachers?|students?|couples?|family|families)\b", re.I)
AGE = re.compile(r"\b(\d{2}s|\d{1,2}\s*(years?|yrs?)\s*old|aged|teen|twenties|thirties|forties|fifties|sixties|"
                 r"seventies|middle-aged|elderly|older|senior|young adult|mid-career|in (his|her|their) (early|mid|late)?\s*\w+ies)\b", re.I)
BACKGROUND = re.compile(r"\b(background|backdrop|wall|walls|setting|office|studio|outdoors|street|room|kitchen|shop)\b", re.I)
TEXT_WORDS = re.compile(r"\b(headline|text|copy|words)\b", re.I)
TEXT_CLEAR = re.compile(r"\b(empty|clear|plain|blank|no objects|nothing)\b", re.I)
LIKENESS = re.compile(r"\b(looks? like|lookalike|in the style of|celebrity|famous|logo of|photo of [A-Z][a-z]+ [A-Z][a-z]+)", re.I)
MOOD_WALL = re.compile(r"\b(warm|cosy|cozy|pastel|soft-toned)\b[^.]{0,30}\bwalls?\b|\bwalls?\b[^.]{0,30}\b(warm|cosy|cozy|pastel)\b", re.I)


# "A plumber smiling", "an electrician at a van": a job name after an article, with something only a person does or wears.
WORKER = re.compile(r"\b(?:an?|the|two|three|four|some)\s+(?:[\w-]+\s+){0,2}?[a-z]+(?:er|or|ist|ian|eer|ef|se|man|woman|ant)s?\b[^.]{0,30}?\b(?:smil|"
                    r"stand|sit|hold|look|work|walk|wear|lean|talk|laugh|kneel|cook|repair|fix)(?:s|ing|es)\b", re.I)
THINGS = re.compile(r"\b(?:container|counter|computer|printer|poster|paper|water|flower|mirror|door|floor|tower|trailer|hammer|letter|corner|"
                    r"banner|motor|tractor|monitor|toaster|mixer|speaker|charger|plant|house|horse|vase|nose)s?\b", re.I)
NEGATIVE = re.compile(r"\b(?:no|without|don't|do not|never|avoid|not)\s+\w+", re.I)
CLEAR_BACK = re.compile(r"\btransparent\b", re.I)
SOLID_BACK = re.compile(r"\b(?:white|black|solid)\s+background\b", re.I)


def is_worker(prompt):
    return any(not THINGS.search(m.group(0)) for m in WORKER.finditer(prompt))


def lint(prompt, tool=None):
    prompt = " ".join(prompt.split())  # a phrase can wrap over a line
    probs = []
    if SUBJECT_SIDE.search(prompt):
        probs.append("side named from the subject: say 'on the left of the picture' instead")
    if (PERSON.search(prompt) or is_worker(prompt)) and not AGE.search(prompt):
        probs.append("person with no age cue: state an age band so they read as the real buyer")
    if not BACKGROUND.search(prompt):
        probs.append("no background stated: say it plainly, for example plain white")
    if TEXT_WORDS.search(prompt) and not TEXT_CLEAR.search(prompt):
        probs.append("text mentioned but no clear zone named: say which half stays empty")
    if LIKENESS.search(prompt):
        probs.append("likeness or third-party mark: needs written consent or must be removed")
    if MOOD_WALL.search(prompt):
        probs.append("mood word next to the wall: name the wall colour instead")
    if tool == "flux" and NEGATIVE.search(prompt):
        probs.append(f"'{NEGATIVE.search(prompt).group(0)}': FLUX.2 has no negative prompts. Say what is there instead")
    if tool == "gemini" and CLEAR_BACK.search(prompt) and SOLID_BACK.search(prompt):
        probs.append("transparent and a solid background in one prompt: Google says to leave the solid one out")
    return probs


def split(text):
    return [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]


def main(argv):
    if not argv:
        print(__doc__)
        return 2
    argv, tool = list(argv), None
    if "--tool" in argv:
        at = argv.index("--tool")
        tool = argv[at + 1].lower() if at + 1 < len(argv) else ""
        if tool not in ("openai", "gemini", "flux"):
            print("prompt_lint: nothing was checked: --tool is openai, gemini or flux")
            return 2
        del argv[at:at + 2]
    try:
        if len(argv) != 1:
            raise ValueError("give one file at a time")
        with open(argv[0], "rb") as fh:
            raw = fh.read()
        prompts = split(raw.decode("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig"))
        if not prompts:
            raise ValueError(f"{argv[0]} holds no prompts")
    except (OSError, ValueError) as e:
        print(f"prompt_lint: nothing was checked: {e}")
        return 2
    bad = 0
    for i, p in enumerate(prompts, 1):
        for msg in lint(p, tool):
            bad += 1
            print(f"prompt {i}: {msg}")
    print(f"prompt_lint: {len(prompts)} prompt(s), {bad} problem(s)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
