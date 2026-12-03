#!/usr/bin/env python3
# Turns agent session transcripts (JSONL) into one small digest per session: what the user typed,
# the agent text each message answered, skill loads, interrupts, rejected tool calls, and linked PRs.
# Tool output, system reminders, and notifications are dropped, so gigabytes shrink to kilobytes.
# Reads the ~/.claude/projects and ~/.codex/sessions layouts; pass --root for other folders.
# Usage: sessions.py --out DIR [--days 14] [--match SUBSTR ...] [--root DIR ...]
# Prints one tab-separated index row per session: file, start, user turns, skills, interrupts,
# rejections, PRs, cwd, opening message. Subagent sessions are skipped. --match keeps sessions whose cwd contains any SUBSTR.
import argparse, glob, json, os, re, sys, time

ROOTS = ["~/.claude/projects", "~/.codex/sessions"]
NOISE = ("<task-notification>", "<agent-message", "<local-command", "Update on pull request",
         "This session is being continued", "Caveat: The messages below", "<environment_context>",
         "# AGENTS.md instructions", "<user_instructions>", "<turn_aborted>", "SessionStart:",
         "UserPromptSubmit", "[T3 Code:")
REJECTED = "doesn't want to proceed with this tool use"
CLIP_USER, CLIP_AGENT = 1500, 400


def clip(text, n):
    text = re.sub(r"<system-reminder>.*?</system-reminder>", "", text, flags=re.S).strip()
    return text if len(text) <= n else text[:n] + " […]"


def texts(content):
    if isinstance(content, str):
        return [content]
    return [b.get("text", "") for b in content or [] if b.get("type") in ("text", "input_text", "output_text")]


class Session:
    def __init__(self, path):
        self.path, self.lines, self.cwd, self.start = path, [], "", ""
        self.turns = self.interrupts = self.rejects = 0
        self.skills, self.prs, self.last_agent, self.subagent = [], [], "", False

    def stamp(self, ts):
        if ts and not self.start:
            self.start = ts[:16].replace("T", " ")

    def user(self, text):
        if text.lstrip().startswith(NOISE):
            return
        m = re.search(r"<command-name>/?([^<]+)</command-name>", text)
        if m:
            self.skill(m.group(1).strip(), typed=True)
            args = re.search(r"<command-args>(.*?)</command-args>", text, re.S)
            text = args.group(1) if args else ""
        if "[Request interrupted by user" in text:
            self.interrupts += 1
            return self.say("INTERRUPTED by user")
        text = clip(text, CLIP_USER)
        if text:
            self.turns += 1
            self.say(f"USER: {text}")

    def say(self, line):
        # Shows the agent text the user was answering right above the user's line.
        if self.last_agent:
            self.lines.append(f"  agent> {self.last_agent}")
            self.last_agent = ""
        self.lines.append(line)

    def agent(self, text):
        text = clip(text, CLIP_AGENT)
        if text:
            self.last_agent = text.replace("\n", " ")

    def skill(self, name, typed=False):
        self.skills.append(name)
        self.lines.append(f"SKILL {name}" + (" (typed by user)" if typed else ""))

    def reject(self, result):
        self.rejects += 1
        reason = result.split("the user said:", 1)[1].strip() if "the user said:" in result else ""
        self.say("REJECTED tool call" + (f": {clip(reason, CLIP_USER)}" if reason else ""))



def read_claude(s, r):
    if r.get("type") == "pr-link" and r.get("prUrl") not in s.prs:
        s.prs.append(r.get("prUrl"))
    if r.get("type") not in ("user", "assistant") or r.get("isSidechain") or r.get("isMeta") \
            or r.get("isCompactSummary") or r.get("promptSource") == "system":
        return
    if r.get("cwd"):
        s.cwd = r["cwd"]
    s.stamp(r.get("timestamp"))
    content = (r.get("message") or {}).get("content")
    if r.get("type") == "assistant":
        for b in content or []:
            if b.get("type") == "tool_use" and b.get("name") == "Skill":
                s.skill(str((b.get("input") or {}).get("skill", "?")))
        return s.agent("\n".join(texts(content)))
    if isinstance(content, list) and any(b.get("type") == "tool_result" for b in content):
        for b in content:
            result = "\n".join(texts(b.get("content"))) if b.get("type") == "tool_result" else ""
            if REJECTED in result:
                s.reject(result)
            elif "[Request interrupted by user" in result:
                s.user("[Request interrupted by user]")
        return
    s.user("\n".join(texts(content)))


def read_codex(s, r):
    p, kind = r.get("payload") or {}, r.get("type")
    s.stamp(r.get("timestamp"))
    if kind == "session_meta":
        s.cwd = p.get("cwd", "")
        s.subagent = bool(p.get("parent_thread_id") or p.get("agent_path") or "subagent" in str(p.get("source")))
    elif kind == "event_msg" and p.get("type") == "user_message":
        s.user(p.get("message", ""))
    elif kind == "event_msg" and p.get("type") in ("turn_aborted", "thread_rolled_back"):
        s.user("[Request interrupted by user]")
    elif kind == "response_item" and p.get("type") == "message" and p.get("role") == "assistant":
        s.agent("\n".join(texts(p.get("content"))))
    elif kind == "response_item" and p.get("type") in ("function_call", "custom_tool_call"):
        # Skills load by reading their SKILL.md through the shell.
        m = re.search(r"\b(?:cat|sed|head)\b[^|;]*/([a-z0-9][a-z0-9-]+)/SKILL\.md", str(p.get("arguments") or p.get("input")))
        if m:
            s.skill(m.group(1))


def digest(path):
    s = Session(path)
    with open(path, errors="replace") as f:
        for line in f:
            try:
                r = json.loads(line)
            except ValueError:
                continue
            if not isinstance(r, dict):
                continue
            (read_codex if "payload" in r else read_claude)(s, r)
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--days", type=float, default=14)
    ap.add_argument("--match", action="append", default=[])
    ap.add_argument("--root", action="append", default=[])
    a = ap.parse_args()
    cutoff = time.time() - a.days * 86400
    os.makedirs(a.out, exist_ok=True)
    files = []
    for root in a.root or ROOTS:
        root = os.path.expanduser(root)
        files += [f for f in glob.glob(os.path.join(root, "**", "*.jsonl"), recursive=True)
                  if "/subagents/" not in f and os.path.getmtime(f) >= cutoff]
    print("file\tstart\tturns\tskills\tinterrupts\trejects\tprs\tcwd\topening")
    for path in sorted(files, key=os.path.getmtime):
        s = digest(path)
        if not s.turns or s.subagent or (a.match and not any(m in s.cwd for m in a.match)):
            continue
        name = os.path.splitext(os.path.basename(path))[0] + ".md"
        with open(os.path.join(a.out, name), "w") as f:
            f.write(f"# {s.start} · {s.cwd}\nsource: {path}\n\n" + "\n".join(s.lines) + "\n")
        opening = next((l[6:80] for l in s.lines if l.startswith("USER: ")), "").replace("\t", " ").replace("\n", " ")
        print("\t".join(map(str, [name, s.start, s.turns, ",".join(sorted(set(s.skills))), s.interrupts,
                                  s.rejects, " ".join(s.prs), s.cwd, opening])))


if __name__ == "__main__":
    sys.exit(main())
