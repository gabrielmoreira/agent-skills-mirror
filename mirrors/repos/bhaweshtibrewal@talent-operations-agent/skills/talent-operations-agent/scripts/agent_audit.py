#!/usr/bin/env python3
"""Which of your Claude Code subagents earn their place? Checks any agents folder against what really ran. Reads only.

Usage:
    python3 -I agent_audit.py                                  # .claude/agents and ~/.claude/agents
    python3 -I agent_audit.py --agents DIR [--agents DIR2] [--transcripts DIR] [--days 30] [--ignore-age]
    python3 -I agent_audit.py --fix changes.diff               # also writes the tools lines as one diff, changes no agent
    python3 -I agent_audit.py --repeats                        # the three jobs you hand to a general agent most
    python3 -I agent_audit.py --repeats --draft new.md         # also writes the first of them as a draft of an agent file

For each agent: what its description costs in every session, how often it ran, tools it may use and never used, a file
that Claude Code skips, an agent that reads outside text and may act on it, two agents that ask for the same work and one
pick: KEEP, PARK, MERGE, NEW or FIX. --repeats needs no agent file: it groups the short titles of your general-purpose runs by what is done to
what, such as "review pull request". English titles only. The same job under two names counts as two.

Runs come from the session transcripts on this machine (default ~/.claude/projects). Claude Code deletes them after 30
days unless cleanupPeriodDays says otherwise, so the script prints how far back they go and never calls an agent unused
when it has no history. It prints names and counts, never a word of a prompt; --repeats prints one short title for each job.
It does not see how good an agent's work is, runs on another machine or a tool an agent needs once a year. No network. No
agent file is changed, moved or deleted; --fix and --draft write one new file each. Exit code 0 when it ran, 2 when it found nothing.
"""
import argparse
import collections
import datetime as dt
import difflib
import json
import os
import pathlib
import re
import statistics
import sys
import unicodedata

TOOL = "agent_audit"
ENOUGH_RUNS = 3  # below this many runs a tool that was not used says nothing (a rule of thumb)
OUTSIDE = re.compile(r"^(WebFetch|WebSearch)$|^mcp__.*(mail|slack|teams|chrome|browser|playwright|fetch|scrape|intercom|zendesk|telegram|whatsapp)", re.I)
ACTS = re.compile(r"^(Bash|PowerShell|Write|Edit|NotebookEdit)$|^mcp__.*(send|create|update|delete|post|write|execute|deploy|merge|forward|trash)", re.I)
HARNESS = {"SubagentHandback", "StructuredOutput"}  # handed out by the program itself, never written in a tools line
GENERAL = {"general-purpose", "claude", "fork"}
WARN_TOKENS = 15000  # Claude Code warns at start when all descriptions together pass this
SMALL = set("""a about after all an and any are as at be before by can do does each for from has have how if in into is it its
no not of on one only or other out so than that the their them then these they this to under up use used user when where which
while who will with you your agent agents task tasks work works ask asks asked proactively should must also using via""".split())


VERBS = set("""review fix build check find write draft test deploy update research read verify audit port compare translate summarize summarise count
clean merge install migrate refactor rewrite edit record render export import sort collect fetch search design plan debug trace measure score proofread
reconcile answer reply prepare create make add remove convert document monitor investigate analyze analyse explain polish publish release""".split())
FILLER = SMALL | set("""round rounds finish independent continue next final last first second third new old again more another part batch wave group step phase
run rerun try redo retry leftover leftovers remaining rest quick small big full whole version open his her my our now then two three four five six seven eight nine ten
january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday today""".split())
NOT_IN_DRAFT = HARNESS | {"ToolSearch", "TaskStop", "TaskOutput", "Monitor", "SendMessage", "Agent", "Task"}


def fail(message):
    print(f"{TOOL}: {message}", file=sys.stderr)
    raise SystemExit(2)


def plain(text):
    """Without control codes and hidden characters: this text comes from files other people may have written and goes to the screen."""
    return "".join(c for c in text.replace("\t", " ") if unicodedata.category(c)[0] != "C")


def frontmatter(text):
    """The simple keys of a file header: plain, quoted, folded (>- or |) and list values. None when there is no header."""
    lines = [plain(x) for x in text.splitlines()]
    if not lines or lines[0].strip() != "---":
        return None
    data, key = {}, None
    for line in lines[1:]:
        if line.strip() == "---":
            return {k: " ".join(v).strip() for k, v in data.items()}
        m = re.match(r"^([A-Za-z_-]+):\s*(.*)$", line)
        if m:
            key, value = m[1], m[2].strip()
            data[key] = [] if re.fullmatch(r"[>|][+-]?\d*", value) else [value.strip("\"'")]
        elif key and line.strip():
            part = line.strip()
            data[key].append(part[2:].strip("\"'") + "," if part.startswith("- ") else part)
    return None


def tool_names(value):
    names = re.findall(r"[A-Za-z_][\w-]*(?:\([^)]*\))?", value.strip("[]"))
    return sorted({n.split("(")[0] for n in names})


def read_agents(folders):
    agents, broken = [], []
    for folder in folders:
        for path in sorted(pathlib.Path(folder).rglob("*.md")):
            try:
                text = path.read_text(encoding="utf-8")
                age = dt.date.fromtimestamp(path.stat().st_mtime)
            except (OSError, UnicodeDecodeError):
                broken.append((plain(path.name), "cannot be read as text"))
                continue
            head = frontmatter(text)
            if head is None:
                broken.append((plain(path.name), "no closed --- header, so it is not loaded as an agent"))
            elif not head.get("name"):
                broken.append((plain(path.name), "no name, so Claude Code treats it as a note and skips it"))
            elif not head.get("description"):
                broken.append((plain(path.name), "no description, so Claude Code skips it"))
            else:
                agents.append(dict(name=head["name"], desc=head["description"], tools=tool_names(head["tools"]) if head.get("tools") else None,
                                   file=plain(path.name), path=path, folder=str(folder), changed=age))
    return agents, broken


def day_of(stamp):
    try:
        return dt.date.fromisoformat(str(stamp)[:10])
    except ValueError:
        return None


def read_runs(root, start, today):
    """(runs by agent, tools used by agent, runs whose tools were seen, oldest day in the transcripts, unreadable lines)."""
    runs, used, seen_runs, oldest, odd, ids = collections.Counter(), collections.defaultdict(set), collections.Counter(), None, 0, set()
    general = []  # (title words, tools) of each run of a general agent
    for path in sorted(pathlib.Path(root).rglob("*.jsonl")):
        kind, title, mine = None, "", set()
        if path.parent.name == "subagents":
            try:
                meta = json.loads(path.with_suffix(".meta.json").read_text(encoding="utf-8"))
                kind, title = meta.get("agentType"), str(meta.get("description") or "")
            except (OSError, ValueError, AttributeError):
                kind = None
        inside = False
        try:
            with open(path, encoding="utf-8", errors="replace") as fh:
                for line in fh:
                    if '"timestamp"' not in line:
                        continue
                    if '"tool_use"' not in line and oldest is not None and '"timestamp":"' + str(oldest) <= line[line.find('"timestamp"'):][:23]:
                        continue
                    try:
                        entry = json.loads(line)
                    except ValueError:
                        odd += 1
                        continue
                    if not isinstance(entry, dict):
                        continue
                    day = day_of(entry.get("timestamp"))
                    if day is None:
                        continue
                    oldest = day if oldest is None else min(oldest, day)
                    if not start <= day <= today:
                        continue
                    message = entry.get("message")
                    content = message.get("content") if isinstance(message, dict) else None
                    for block in content if isinstance(content, list) else []:
                        if not isinstance(block, dict) or block.get("type") != "tool_use":
                            continue
                        name, given = str(block.get("name")), block.get("input")
                        if kind:
                            if name not in HARNESS:
                                used[kind].add(name)
                                mine.add(name)
                            inside = True
                        if name in ("Agent", "Task") and isinstance(given, dict) and given.get("subagent_type"):
                            if block.get("id") not in ids:
                                ids.add(block.get("id"))
                                runs[str(given["subagent_type"])] += 1
        except OSError:
            odd += 1
        if kind and inside:
            seen_runs[kind] += 1
            if kind in GENERAL:
                general.append((title, mine, path))
    return runs, used, seen_runs, oldest, odd, general


def tokens_of(path):
    """New tokens of one run: input, cache writes and output. What was only read again from the cache is left out. None when nothing is written there."""
    seen = {}
    try:
        with open(path, encoding="utf-8", errors="replace") as fh:
            for line in fh:
                if '"usage"' not in line:
                    continue
                try:
                    message = json.loads(line).get("message")
                    use = message["usage"]
                    seen[message.get("id")] = sum(int(use.get(k) or 0) for k in ("input_tokens", "cache_creation_input_tokens", "output_tokens"))
                except (ValueError, KeyError, TypeError, AttributeError):
                    continue
    except OSError:
        return None
    return sum(seen.values()) or None


def repeats(general):
    """Jobs handed out three times or more, most runs first: [(name, titles, tools, paths)]. A job is a verb and the words it goes with."""
    groups, written = collections.defaultdict(list), {}
    for title, tools, path in general:
        title = plain(re.sub(r"\[[^\]]*\]", " ", title)).strip()
        words = [w for w in re.findall(r"[^\W\d_]{3,}", title.lower()) if w not in FILLER]
        for i, w in enumerate(words):
            if w.endswith("s") and not w.endswith("ss") and len(w) > 4:  # invoice and invoices are one thing
                words[i] = w[:-1]
            written.setdefault(words[i], w)
        verb = next((w for w in words if w in VERBS), words[0] if words else None)
        if verb:
            groups[verb].append((title, [w for w in words if w != verb], tools, path))
    out = []
    for verb, found in groups.items():
        while len(found) >= ENOUGH_RUNS:
            often = collections.Counter(w for _, words, _, _ in found for w in dict.fromkeys(words) if w not in VERBS)
            if not often or often.most_common(1)[0][1] < ENOUGH_RUNS:
                break
            thing = often.most_common(1)[0][0]
            mine = [f for f in found if thing in f[1]]
            found = [f for f in found if thing not in f[1]]
            both = collections.Counter(w for _, words, _, _ in mine for w in dict.fromkeys(words) if w not in VERBS)
            order = [w for w in mine[0][1] if both[w] == len(mine)]  # words that stand in every title of the job, in their order
            name = " ".join(written[w] for w in [verb] + list(dict.fromkeys(order or [thing]))[:3])
            out.append((name, [f[0] for f in mine], collections.Counter(t for f in mine for t in f[2]), [f[3] for f in mine]))
    return sorted(out, key=lambda g: (-len(g[1]), g[0]))


def write_draft(path, job):
    """A new agent file for one job. What the runs cannot tell stands in square brackets for a person to fill."""
    name, titles, tools, _ = job
    keep = sorted(t for t, n in tools.items() if 2 * n >= len(titles) and t not in NOT_IN_DRAFT)
    verb, _, thing = name.partition(" ")
    asks = " or ".join(f"'{t[:60]}'" for t in sorted(dict.fromkeys(x.replace("'", "").replace(":", "").strip() for x in titles), key=len)[:2])
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "new-agent"
    body = [f"---\nname: {slug}", f"description: Use when somebody asks to {verb} {thing}, such as {asks}. Gives back [what comes out]. Not for [the nearest other job].",
            f"tools: {', '.join(keep) or 'Read'}\n---\n", f"You {verb} {thing}. One job for each run.\n", "Read first: [files or places].", "Write only: [files, or nothing].\n",
            "Steps\n1. [first step]\n2. [second step]\n", "Finished when: [something you can check in a minute].", "Stop and ask when: [the case that needs a person].",
            "Give back: [the short result]. Nothing else.\n"]
    try:
        with open(path, "x", encoding="utf-8", newline="") as fh:
            fh.write("\n".join(body))
    except OSError as err:
        fail(f"cannot write {path}: {err.strerror}")
    print(f"\nWrote {path}, a draft for \"{name}\". Its tools are the ones at least half of the runs used. Fill what stands in square brackets, then move it to .claude/agents")
    outside, acts = [t for t in keep if OUTSIDE.search(t)], [t for t in keep if ACTS.search(t)]
    if outside and acts:
        print(f"RISK      it would read text from outside ({', '.join(outside)}) and may act on it ({', '.join(acts)}). Take one side out")


def with_tools(text, keep, used):
    """The file with a tools line of `used` (when it had none) or without the tools never used. Limits like Bash(git *) stay."""
    lines = text.splitlines(keepends=True)
    end = next(i for i, l in enumerate(lines) if i and l.strip() == "---")
    at = next((i for i in range(1, end) if re.match(r"tools:", lines[i])), None)
    if at is None:
        return "".join(lines[:end] + ["tools: " + ", ".join(sorted(used)) + "\n"] + lines[end:])
    stop = at + 1
    while stop < end and re.match(r"\s+\S|- ", lines[stop]):
        stop += 1
    block = "".join(lines[at:stop])[len("tools:"):]
    names = re.findall(r"[A-Za-z_][\w-]*(?:\([^)]*\))?", block)
    return "".join(lines[:at] + ["tools: " + ", ".join(n for n in names if n.split("(")[0] in keep) + "\n"] + lines[stop:])


def key_words(text):
    words = (w.rstrip("s") for w in re.findall(r"[a-z][a-z-]{2,}", text.lower()))
    return {w for w in words if w not in SMALL and len(w) > 2}


def similar(agents):
    """Pairs whose descriptions ask for the same work: half of the shorter one's own words, five at least."""
    bags = {a["name"]: key_words(a["desc"]) for a in agents}
    common = collections.Counter(w for bag in bags.values() for w in bag)
    if len(bags) >= 6:
        bags = {n: {w for w in bag if common[w] <= max(2, len(bags) // 3)} for n, bag in bags.items()}
    names, pairs = sorted(bags), []
    for i, one in enumerate(names):
        for two in names[i + 1:]:
            both = bags[one] & bags[two]
            least = min(len(bags[one]), len(bags[two]))
            if len(both) >= 5 and len(both) / least >= 0.5:
                pairs.append((len(both) / least, one, two, sorted(both)))
    return sorted(pairs, reverse=True)


def main(argv=None):
    home = pathlib.Path.home()
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--agents", action="append", help="a folder of agent files (repeat for more; default .claude/agents and ~/.claude/agents)")
    ap.add_argument("--transcripts", default=str(home / ".claude" / "projects"))
    ap.add_argument("--days", type=int, default=30, help="how far back to count runs (default 30)")
    ap.add_argument("--today", type=dt.date.fromisoformat, default=None, help="a date like 2026-12-31")
    ap.add_argument("--ignore-age", action="store_true", help="judge files that changed inside the window too (after a fresh clone)")
    ap.add_argument("--fix", metavar="NEW.diff", help="write the tools lines as one diff to this new file")
    ap.add_argument("--repeats", action="store_true", help="show the jobs you hand to a general agent again and again")
    ap.add_argument("--draft", metavar="NEW.md", help="with --repeats: write the first job as a draft of an agent file to this new file")
    args = ap.parse_args(argv)
    if args.draft and not args.repeats:
        fail("--draft goes with --repeats")
    if args.draft and os.path.exists(args.draft):
        fail(f"{args.draft} exists. Name a new file; this script never writes over one")
    if args.fix and os.path.exists(args.fix):
        fail(f"{args.fix} exists. Name a new file; this script never writes over one")
    if args.days < 1:
        fail("--days must be 1 or more")
    today = args.today or dt.date.today()
    start = today - dt.timedelta(days=args.days)
    wanted = args.agents or [".claude/agents", str(home / ".claude" / "agents")]
    folders = [f for f in wanted if os.path.isdir(f)]
    if args.agents and len(folders) < len(wanted):
        fail(f"no folder at {next(f for f in wanted if f not in folders)}")
    if args.repeats:
        return show_repeats(args.transcripts, start, today, args.draft)
    if not folders:
        fail("no .claude/agents here and no ~/.claude/agents. Name a folder with --agents")
    agents, broken = read_agents(folders)
    if not agents and not broken:
        fail(f"no .md files in {', '.join(folders)}")
    has_history = os.path.isdir(args.transcripts)
    runs, used, seen_runs, oldest, odd, _ = read_runs(args.transcripts, start, today) if has_history else ({}, {}, {}, None, 0, [])
    known = oldest is not None
    full = known and oldest <= start
    cost = {id(a): max(1, round(len(a["desc"]) / 4)) for a in agents}
    total = sum(cost.values())
    print(f"{len(agents)} agents, about {total:,} tokens of descriptions in every session (4 characters a token, an estimate)")
    if total > WARN_TOKENS:
        print(f"TOO MUCH  Claude Code warns above {WARN_TOKENS:,} tokens. Shorten or park the longest first")
    if not known:
        print(f"NO RUNS   nothing readable in {args.transcripts}, so nobody is called unused. Name the folder with --transcripts")
    elif not full:
        print(f"SHORT     the transcripts start on {oldest}, later than the {args.days} days you asked for. A rare agent may be missing")
    pairs = similar(agents)
    count = {a["name"]: (runs.get(a["name"], 0) if known else 0) for a in agents}
    merge = {}
    for _, one, two, _ in pairs:
        low, high = sorted((one, two), key=lambda n: count[n])
        if known and count[low] == 0 and count[high] > 0:
            merge.setdefault(low, high)
    names = collections.Counter(a["name"] for a in agents)
    groups = collections.defaultdict(list)
    for a in sorted(agents, key=lambda a: (-count[a["name"]], -cost[id(a)], a["name"])):
        name, n = a["name"], count[a["name"]]
        fresh = a["changed"] > start and not args.ignore_age
        pick = ("KEEP" if n else "UNKNOWN" if not known else "NEW" if fresh else "MERGE" if name in merge else "PARK")
        groups[pick].append(a)
        what = f"ran {n} times" if n != 1 else "ran once"
        if pick == "MERGE":
            what += f", asks for the same work as {merge[name]}"
        if pick == "NEW":
            what += f", but the file changed on {a['changed']}: too young to judge"
        print(f"{pick:<9} {name}: {what if known else 'no history to judge by'}, about {cost[id(a)]} tokens a session")
    leaving = {id(a) for a in groups["PARK"] + groups["MERGE"]}
    diff = []
    for a in agents:
        name = a["name"]
        if id(a) not in leaving and seen_runs.get(name, 0) >= ENOUGH_RUNS and used.get(name):
            if a["tools"] is None or (set(a["tools"]) - used[name] and set(a["tools"]) & used[name]):
                old = a["path"].read_text(encoding="utf-8")
                new = with_tools(old, used[name], used[name])
                where = os.path.relpath(a["path"]).replace(os.sep, "/")
                diff += difflib.unified_diff(old.splitlines(True), new.splitlines(True), where, where)
        outside = [t for t in a["tools"] or () if OUTSIDE.search(t)]
        acts = [t for t in a["tools"] or () if ACTS.search(t)]
        if outside and acts:
            print(f"RISK      {name}: reads text from outside ({', '.join(outside)}) and may act on it ({', '.join(acts)}). A page or mail can carry an order. Take one side out")
        if a["tools"] is None:
            seen = sorted(used.get(name, ()))
            hint = f" It used only: {', '.join(seen)}" if seen and seen_runs.get(name, 0) >= ENOUGH_RUNS else ""
            print(f"ALL TOOLS {name}: no tools line, so it may use every tool you have.{hint}")
        elif seen_runs.get(name, 0) >= ENOUGH_RUNS:
            idle = [t for t in a["tools"] if t not in used[name]]
            if idle:
                print(f"IDLE TOOL {name}: never used {', '.join(idle)} in {seen_runs[name]} runs. Take them out")
    for name, times in sorted(names.items()):
        if times > 1:
            print(f"TWO FILES {name}: {times} files have this name. Only one loads; the project folder wins over your own")
    for share, one, two, words in pairs:
        print(f"SAME ASK  {one} and {two}: {share:.0%} of the words match ({', '.join(words[:6])}). Which one should Claude pick?")
    for file, why in broken:
        print(f"FIX       {file}: {why}")
    idle = groups["PARK"] + groups["MERGE"]
    if known:
        print(f"{len(groups['KEEP'])} ran, {len(idle)} did not. Parking those saves about {sum(cost[id(a)] for a in idle):,} tokens in every session")
    if odd:
        print(f"NOT READ  {odd} transcript lines or files. The run counts may be too low")
    if args.fix:
        write_fix(args.fix, diff, groups)
    return 0


def write_fix(path, diff, groups):
    if diff:
        try:
            with open(path, "x", encoding="utf-8", newline="") as fh:
                fh.writelines(diff)
        except OSError as err:
            fail(f"cannot write {path}: {err.strerror}")
        far = any(l.startswith(("--- ..", "--- /")) for l in diff)
        how = "some files lie outside this folder, so make those edits one by one" if far else f"from this folder: patch -p0 < {path}"
        print(f"\nWrote {path}: {sum(l.startswith('--- ') for l in diff)} file(s). Read it first, then {how}")
    else:
        print(f"\nNo tools line to change, so {path} was not written")
    for a in groups["PARK"] + groups["MERGE"]:
        home = a["path"].parent
        root = home if home.name != "agents" else home.parent / "agents-parked"
        root = root if root != home else home.parent / (home.name + "-parked")
        q = lambda p: "'" + os.path.relpath(p).replace(os.sep, "/").replace("'", "'\\''") + "'"
        if plain(str(a["path"])) != str(a["path"]):
            print(f"To park {a['name']}: move the file by hand, its name holds hidden characters")
            continue
        print(f"To park {a['name']}: mkdir -p {q(root)} && mv {q(a['path'])} {q(root)}/")


def show_repeats(folder, start, today, draft=None):
    if not os.path.isdir(folder):
        fail(f"no transcripts at {folder}. Name the folder with --transcripts")
    _, _, _, oldest, odd, general = read_runs(folder, start, today)
    if oldest is None:
        fail(f"nothing readable in {folder}")
    print(f"{len(general)} runs of a general agent since {max(oldest, start)}")
    found = repeats(general)
    for at, (name, titles, tools, paths) in enumerate(found[:3], 1):
        cost = [c for c in map(tokens_of, paths) if c]
        half = f", half of them over {statistics.median_low(cost):,} tokens" if cost else ""
        print(f"REPEAT {at}  {name}: {len(titles)} runs{half}. Example: \"{min(titles, key=len)[:70]}\"")
        print("          tools: " + ", ".join(f"{t} in {c}" for t, c in tools.most_common(6)))
    if len(found) > 3:
        print(f"{len(found) - 3} more came back three times or more. These three come first")
    if not found:
        print(f"No job came back {ENOUGH_RUNS} times, so nothing here needs its own agent" + (" and no draft was written" if draft else ""))
    else:
        print("A job that comes back may earn its own file with only these tools. The table in references/lean-agent-file.md decides")
        if draft:
            write_draft(draft, found[0])
    if odd:
        print(f"NOT READ  {odd} transcript lines or files. The counts may be too low")
    return 0


if __name__ == "__main__":
    sys.exit(main())
