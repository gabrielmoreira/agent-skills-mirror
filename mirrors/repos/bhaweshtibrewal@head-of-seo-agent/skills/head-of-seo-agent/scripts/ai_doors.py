#!/usr/bin/env python3
"""Which AI assistants can use your site, and which setting of yours shuts one out?

  ai_doors.py --robots robots.txt [--page home.html] [--headers headers.txt] [--log access.log] [--path /pricing]
  ai_doors.py --no-robots --page home.html          the site has no robots.txt (it answers 404)

--robots   your live robots.txt, saved from the browser (https://yoursite/robots.txt), not the file in the repo
--page     the source of one page, saved from the browser: finds nosnippet, noarchive and noindex tags
--headers  the output of: curl -sI https://yoursite/   finds the same words in the X-Robots-Tag header
--log      a server or CDN log. Three formats: combined, JSON (one object for each line) and CSV with a status and a user agent.
           Finds bots that robots.txt invites and the server turns away.

It does NOT see the switch "Search generative AI" in Google Search Console. It does NOT see firewall rules that left no trace in
the log. It cannot tell if a bot in the log is real (anybody can send a bot's name). An open door is not a ranking.
What each bot does comes from its owner's page: references/crawler-policy.md, read on 31 December 2026.
Standard library only, no network. Exit code: 0 every answer door open, 1 something shut or odd, 2 nothing could be read.
"""
import argparse
import csv
import io
import json
import re
import sys
import unicodedata
from html.parser import HTMLParser

# assistant, the bots whose door must be open, the page words that shut it as well
ASSISTANTS = [
    ("ChatGPT search", ["OAI-SearchBot"], []),
    ("Google AI Overviews, AI Mode", ["Googlebot"], ["noindex", "nosnippet"]),
    ("Gemini app", ["Googlebot", "Google-Extended"], ["noindex"]),
    ("Copilot and Bing", ["Bingbot"], ["noindex", "noarchive"]),
    ("Claude", ["Claude-SearchBot", "Claude-User"], []),
    ("Perplexity", ["PerplexityBot"], []),
    ("Siri and Safari", ["Applebot"], ["nosnippet"]),
    ("Alexa", ["Amzn-SearchBot"], ["noindex"]),
    ("Mistral Vibe", ["MistralAI-Index", "MistralAI-User"], []),
    ("DuckDuckGo answers", ["DuckAssistBot"], []),
]
TRAINING = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "Amazonbot", "MistralAI-Training", "CCBot"]
IGNORE_ROBOTS = ["ChatGPT-User", "Perplexity-User", "Amzn-User"]  # their owners say robots.txt may not apply
FALLBACK = {"applebot": "googlebot", "amzn-searchbot": "googlebot"}  # said by Apple and Amazon
NOT_LISTED = {"anthropic-ai": "Anthropic", "claude-web": "Anthropic", "claude-search": "Anthropic", "openai": "OpenAI",
              "chatgpt": "OpenAI", "oai-search": "OpenAI", "searchbot": "OpenAI", "perplexity": "Perplexity",
              "gemini": "Google", "google-ai": "Google", "bard": "Google", "mistral": "Mistral", "mistralai": "Mistral"}
LOG_BOTS = sorted({b for _, bots, _ in ASSISTANTS for b in bots} | set(TRAINING) | set(IGNORE_ROBOTS), key=len, reverse=True)
NO_AGENT = {"Google-Extended", "Applebot-Extended"}  # names for robots.txt only: they never show in a log
REFUSED = {401, 403, 405, 406, 418, 429, 503}


def die(message):
    print("ai_doors: " + message, file=sys.stderr)
    sys.exit(2)


def read(path):
    try:
        raw = open(path, "rb").read()
    except OSError as exc:
        die(f"cannot read {path} ({type(exc).__name__})")
    if raw[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return raw.decode("utf-16", "replace")
    return raw.decode("utf-8-sig", "replace")


def show(text, most=2000):
    """Text from a file, safe on a screen: one line, no control codes, no hidden characters, not endless."""
    flat = "".join(c for c in " ".join(str(text).split()) if unicodedata.category(c) not in ("Cc", "Cf"))
    return flat[:most]


def parse_robots(text):
    """[(agents, [(kind, path, line number)])] and the number of lines with a rule nobody can read."""
    groups, odd, agents, rules = [], [], [], []
    for n, line in enumerate(text.splitlines(), 1):
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        m = re.match(r"([A-Za-z-]+)\s*:\s*(.*)$", line)
        if not m:
            odd.append((n, "this line is not 'name: value', so bots skip it"))
            continue
        key, value = m.group(1).lower(), m.group(2).strip()
        if key == "user-agent":
            if rules or not agents:
                agents, rules = [], []
                groups.append((agents, rules))
            agents.append(value.split("/")[0].strip().lower())
            if len(value.split()) > 1:
                odd.append((n, "more than one name on a User-agent line: write one line for each bot"))
        elif key in ("allow", "disallow"):
            if not agents:
                odd.append((n, f"{key} stands before any User-agent line, so no bot reads it"))
            else:
                rules.append((key, value, n))
                if value and value[0] not in "/*":
                    odd.append((n, f"the path '{value}' does not start with /"))
            if len(re.findall(r"(?i)\b(?:dis)?allow\s*:", line)) > 1:
                odd.append((n, "two rules on one line: bots read only the first"))
    return groups, odd


def rules_for(groups, bot):
    """The rules a bot obeys and the name they stand under. All groups with its name count together (RFC 9309, 2.2.1)."""
    names = [bot.lower()] + ([FALLBACK[bot.lower()]] if bot.lower() in FALLBACK else []) + ["*"]
    for name in names:
        found = [rules for agents, rules in groups if name in agents]
        if found:
            return [r for rules in found for r in rules], name
    return [], None


def matches(pattern, path):
    """Does the path fit the rule? A * is any text and a $ at the end means that the path stops there. The pieces between
    the stars are looked for one after the other, so a rule with many stars costs no extra time."""
    end = pattern.endswith("$")
    first, *rest = (pattern[:-1] if end else pattern).split("*")
    if not path.startswith(first):
        return False
    if end and not rest:
        return path == first
    last, at = rest.pop() if end else "", len(first)
    for piece in rest:
        found = path.find(piece, at)
        if found < 0:
            return False
        at = found + len(piece)
    return path.endswith(last) and len(path) - len(last) >= at


def verdict(groups, bot, path):
    """(open?, reason). The longest matching path wins, and allow wins a tie."""
    rules, name = rules_for(groups, bot)
    best = None
    for kind, pattern, n in rules:
        if pattern and matches(pattern, path) and (
                best is None or len(pattern) > len(best[1]) or (len(pattern) == len(best[1]) and kind == "allow")):
            best = (kind, pattern, n)
    if best and best[0] == "disallow":
        return False, f"robots.txt line {best[2]}: Disallow: {best[1]} (group '{name}')"
    return True, ""


class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.found, self.tags = {}, 0

    def handle_starttag(self, tag, attrs):
        self.tags += 1
        a = {k: (v or "") for k, v in attrs}
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot", "bingbot", "applebot", "oai-searchbot"):
            note(self.found, a["name"].lower(), a.get("content", ""), "meta tag")


def note(found, who, content, where):
    for word in re.split(r"[,\s]+", content.lower()):
        if word == "none":
            found.setdefault("noindex", []).append((who, where))
        elif word in ("noindex", "nosnippet", "noarchive", "nocache") or word == "max-snippet:0":
            found.setdefault("nosnippet" if word.startswith("max") else word, []).append((who, where))


def page_words(args):
    found = {}
    if args.page:
        tags = Tags()
        tags.feed(read(args.page))
        if tags.tags < 5:
            die(f"{args.page} is not the source of a page ({tags.tags} tags). Save it with View source.")
        found = tags.found
    if args.headers:
        text = read(args.headers)
        if not re.search(r"(?im)^(HTTP/|[\w-]+:\s)", text):
            die(f"{args.headers} holds no headers. Use the output of curl -sI")
        for value in re.findall(r"(?im)^x-robots-tag:\s*(.+)$", text):
            m = re.match(r"\s*([\w-]+)\s*:\s*(?!0)(.+)", value)
            who, words = (m.group(1).lower(), m.group(2)) if m and m.group(1).lower() != "max-snippet" else ("robots", value)
            note(found, who, words, "X-Robots-Tag header")
    return found


def log_rows(text):
    """Yield (agent, status, path) for each readable line and None for each other line."""
    lines = [line for line in text.splitlines() if line.strip()]
    head = lines[0].lower() if lines else ""
    if not head.startswith("{") and "status" in head and "agent" in head.replace("_", "").replace("-", ""):
        for row in csv.DictReader(io.StringIO(text), delimiter=";" if head.count(";") > head.count(",") else ","):
            yield pick(row)
        return
    for line in lines:
        if line.lstrip().startswith("{"):
            try:
                yield pick(json.loads(line))
            except ValueError:
                yield None
            continue
        m = re.search(r'"(?:[A-Z]+) (\S+)[^"]*" (\d{3}) ', line)
        yield (line, int(m.group(2)), m.group(1)) if m else None


def pick(row):
    """A row with any column names: the agent, the status and the path."""
    flat, stack = {}, [row]
    while stack:
        for k, v in stack.pop().items():
            if isinstance(v, dict):
                stack.append(v)
            elif k:
                flat[re.sub(r"[^a-z]", "", str(k).lower())] = v
    agent = next((v for k, v in flat.items() if "useragent" in k or k == "agent"), None)
    codes = [v for k, v in flat.items() if "status" in k and re.fullmatch(r"\s*[1-5]\d\d\s*", str(v))]
    edge = [v for k, v in flat.items() if k.startswith(("edge", "proxy")) and v in codes]
    path = next((v for k, v in flat.items() if k in ("path", "uri", "url", "requestpath", "clientrequesturi", "clientrequestpath")), "")
    return (str(agent), int((edge or codes)[0]), str(path or "")) if agent and codes else None


def read_log(path):
    seen, lines, bad = {}, 0, 0
    for row in log_rows(read(path)):
        lines += 1
        if row is None:
            bad += 1
            continue
        agent, status, url = row
        low = agent.lower()
        bot = next((b for b in LOG_BOTS if b not in NO_AGENT and b.lower() in low), None)
        if bot:
            s = seen.setdefault(bot, {"ok": 0, "refused": 0, "other": 0, "robots": 0, "codes": {}})
            if re.search(r"/robots\.txt(\?|$)", url):
                s["robots"] += 1
                continue
            kind = "ok" if status < 400 else "refused" if status in REFUSED else "other"
            s[kind] += 1
            if kind == "refused":
                s["codes"][status] = s["codes"].get(status, 0) + 1
    if lines == bad:
        die(f"{path}: no line with a status and a user agent ({lines} lines). Nothing was checked.")
    return seen, lines, bad


def turned_away(s):
    return s["refused"] and s["refused"] * 2 >= s["ok"] + s["refused"]


def private_paths(groups):
    """Paths shut for everybody that a named group forgets. A named bot does not read the * group at all."""
    rules, _ = rules_for(groups, "*")
    shut = [p for kind, p, _ in rules if kind == "disallow" and p not in ("", "/", "/*")]
    out = []
    for agents, _ in groups:
        for name in agents:
            if name == "*":
                continue
            own = rules_for(groups, name)[0]
            lost = [p for p in shut if not any(k == "disallow" and matches(q, p.replace("*", "x").rstrip("$")) for k, q, _ in own if q)]
            if lost and (name, lost) not in out:
                out.append((name, lost))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--robots")
    ap.add_argument("--no-robots", action="store_true")
    ap.add_argument("--page")
    ap.add_argument("--headers")
    ap.add_argument("--log")
    ap.add_argument("--path", default="/")
    args = ap.parse_args(argv)
    if bool(args.robots) == args.no_robots:
        die("give --robots FILE, or --no-robots when the address answers 404")
    if not args.path.startswith("/"):
        die("--path starts with /, for example /pricing")
    groups, odd = [], []
    if args.robots:
        text = read(args.robots)
        if re.search(r"(?i)<html|<!doctype", text[:2000]):
            die(f"{args.robots} is a web page, not a robots.txt. If the address shows your home page, the site has no robots.txt.")
        groups, odd = parse_robots(text)
        if not groups and text.strip() and not re.search(r"(?im)^\s*(#|sitemap\s*:|content-signal\s*:)", text):
            die(f"{args.robots}: no User-agent line found, nothing was checked")
    words = page_words(args)
    seen, lines, bad = read_log(args.log) if args.log else ({}, 0, 0)

    shut = 0
    print(f"{'ASSISTANT':<30}{'DOOR':<10}WHY")
    for name, bots, tags in ASSISTANTS:
        why = [f"{b}: {reason}" for b in bots for ok, reason in [verdict(groups, b, args.path)] if not ok]
        for tag in tags:
            for who, where in words.get(tag, []):
                if tag == "noarchive" and "nocache" in words:
                    continue  # Bing: both together count as nocache, which keeps the answer and the link
                if who == "robots" or any(who == b.lower() for b in bots):
                    why.append(f"{tag} in a {where} for '{who}'")
        door = "SHUT" if why else "open"
        for b in bots:
            if b in seen and turned_away(seen[b]):
                door = "REFUSED" if not why else door
                codes = ", ".join(f"{c} x{n}" for c, n in sorted(seen[b]["codes"].items()))
                why.append(f"{b}: the server turned away {seen[b]['refused']} of {seen[b]['ok'] + seen[b]['refused']} requests ({codes})")
        shut += door != "open"
        print(f"{name:<30}{door:<10}{show('; '.join(dict.fromkeys(why)))}")

    trained = [b for b in TRAINING if verdict(groups, b, args.path)[0]]
    print(f"\nTRAINING  allowed: {', '.join(trained) or 'none'} | refused: {', '.join(b for b in TRAINING if b not in trained) or 'none'}")
    notes = [f"line {n}: {what}" for n, what in odd]
    for agents, _ in groups:
        notes += [f"'{a}' is not a name on the page {NOT_LISTED[a]} publishes. The rule may do nothing." for a in agents if a in NOT_LISTED]
    notes += [f"'{name}' has its own group, so it does not read the group for *. It may open: {', '.join(lost)}" for name, lost in private_paths(groups)]
    for bot, s in sorted(seen.items()):
        ok = verdict(groups, bot, args.path)[0]
        if not ok and s["ok"] and bot not in IGNORE_ROBOTS:
            notes.append(f"{bot} got {s['ok']} page(s) although robots.txt shuts '{args.path}' for it. Another path, or a fake name")
        if bot in IGNORE_ROBOTS + TRAINING and turned_away(s):
            notes.append(f"{bot}: the server turned away {s['refused']} of {s['ok'] + s['refused']} requests")
    if notes:
        print("\nLOOK AT")
        print("\n".join("  " + show(n) for n in dict.fromkeys(notes)))
    if args.log:
        quiet = [b for _, bots, _ in ASSISTANTS for b in bots if b not in seen and b not in NO_AGENT]
        print(f"\nLOG  {lines} lines, {bad} not readable. Never seen: {', '.join(dict.fromkeys(quiet)) or 'none'}. "
              "Not seen proves nothing: the log may be short.")
    unread = [f for f, v in (("--page", args.page), ("--headers", args.headers), ("--log", args.log)) if not v]
    print(f"\n{len(ASSISTANTS)} assistants checked for {args.path}: {shut} not open."
          + (f" Not looked at: {', '.join(unread)}." if unread else "")
          + " Search Console's generative AI switch is yours to look at.")
    return 1 if shut or notes else 0


if __name__ == "__main__":
    sys.exit(main())
