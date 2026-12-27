#!/usr/bin/env python3
"""Tests for sessions.py and waits.py on hand-written transcripts and prs.py with a stand-in for gh: python3 test_scripts.py"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
REJECTION = ("The user doesn't want to proceed with this tool use. The tool use was rejected. "
             "To tell you how to proceed, the user said:\nkeep the version as it is")


def user(content, **extra):
    return {"type": "user", "cwd": "/work/shop", "timestamp": "2026-12-01T09:00:00Z",
            "message": {"role": "user", "content": content}, **extra}


def agent(*blocks):
    return {"type": "assistant", "message": {"role": "assistant", "content": list(blocks)}}


CLAUDE = [
    user("<command-name>/release</command-name><command-args>ship the coupon fix</command-args>"),
    user("Release steps, expanded from the skill.", isMeta=True),
    agent({"type": "text", "text": "Bumping the version to 2.0.0."},
          {"type": "tool_use", "id": "t1", "name": "Skill", "input": {"skill": "release-notes"}}),
    user([{"type": "tool_result", "tool_use_id": "t1", "content": REJECTION}]),
    user("Update on pull request #7: checks passed."),
    user("<task-notification>done</task-notification>", promptSource="system"),
    user("Summary of the earlier conversation.", isCompactSummary=True),
    user("A subagent's brief.", isSidechain=True),
    agent({"type": "text", "text": "Kept 1.4.0 and pushed."}),
    user([{"type": "text", "text": "[Request interrupted by user]"}]),
    user("no, tag it first <system-reminder>hidden</system-reminder>"),
    {"type": "pr-link", "prNumber": 7, "prUrl": "https://git.example.com/shop/pull/7"},
]

CODEX = [
    {"timestamp": "2026-12-01T10:00:00Z", "type": "session_meta", "payload": {"cwd": "/work/api"}},
    {"type": "response_item", "payload": {"type": "message", "role": "user",
                                          "content": [{"type": "input_text", "text": "<environment_context>x"}]}},
    {"type": "event_msg", "payload": {"type": "user_message", "message": "add retries to the fetcher"}},
    {"type": "response_item", "payload": {"type": "function_call", "name": "shell",
                                          "arguments": "{\"command\": \"cat ~/skills/implement/SKILL.md\"}"}},
    {"type": "response_item", "payload": {"type": "message", "role": "assistant",
                                          "content": [{"type": "output_text", "text": "Added retries, no cap."}]}},
    {"type": "event_msg", "payload": {"type": "turn_aborted", "reason": "interrupted"}},
    {"type": "event_msg", "payload": {"type": "user_message", "message": "cap them at 3"}},
]

SUBAGENT = [
    {"type": "session_meta", "payload": {"cwd": "/work/api", "parent_thread_id": "p1"}},
    {"type": "event_msg", "payload": {"type": "user_message", "message": "review this file"}},
]


class SessionsTest(unittest.TestCase):
    def run_script(self, transcripts, *args):
        root = Path(tempfile.mkdtemp()).resolve()
        self.addCleanup(shutil.rmtree, root, True)
        for name, records in transcripts.items():
            path = root / "in" / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("\n".join(json.dumps(r) for r in records) + "\n{cut off mid-line")
        out = subprocess.run([sys.executable, str(HERE / "sessions.py"), "--out", str(root / "out"),
                              "--root", str(root / "in"), *args], capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)
        header, *rows = out.stdout.strip().split("\n")
        keys = header.split("\t")
        index = [dict(zip(keys, row.split("\t"))) for row in rows]
        return index, {r["file"]: (root / "out" / r["file"]).read_text() for r in index}

    def test_claude_digest_keeps_the_users_words_in_context(self):
        index, digests = self.run_script({"proj/s1.jsonl": CLAUDE})
        self.assertEqual(index[0]["skills"], "release,release-notes")
        self.assertEqual((index[0]["turns"], index[0]["interrupts"], index[0]["rejects"]), ("2", "1", "1"))
        self.assertEqual(index[0]["prs"], "https://git.example.com/shop/pull/7")
        body = digests["s1.md"].split("\n\n", 1)[1].strip().split("\n")
        self.assertEqual(body, [
            "SKILL release (typed by user)",
            "USER: ship the coupon fix",
            "SKILL release-notes",
            "  agent> Bumping the version to 2.0.0.",
            "REJECTED tool call: keep the version as it is",
            "  agent> Kept 1.4.0 and pushed.",
            "INTERRUPTED by user",
            "USER: no, tag it first",
        ])

    def test_codex_digest_and_subagent_sessions_skipped(self):
        index, digests = self.run_script({"2026/12/01/rollout-a.jsonl": CODEX, "2026/12/01/rollout-b.jsonl": SUBAGENT})
        self.assertEqual([r["file"] for r in index], ["rollout-a.md"])
        self.assertEqual((index[0]["skills"], index[0]["interrupts"], index[0]["cwd"]), ("implement", "1", "/work/api"))
        body = digests["rollout-a.md"].split("\n\n", 1)[1].strip().split("\n")
        self.assertEqual(body, [
            "USER: add retries to the fetcher",
            "SKILL implement",
            "  agent> Added retries, no cap.",
            "INTERRUPTED by user",
            "USER: cap them at 3",
        ])

    def test_match_keeps_only_sessions_in_matching_folders(self):
        index, _ = self.run_script({"a/s1.jsonl": CLAUDE, "b/rollout-a.jsonl": CODEX}, "--match", "/work/api")
        self.assertEqual([r["cwd"] for r in index], ["/work/api"])


def at(second):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - 3600 + second))


def call(id_, second, command, name="Bash"):
    return {**agent({"type": "tool_use", "id": id_, "name": name, "input": {"command": command}}),
            "cwd": "/work/shop", "timestamp": at(second)}


def result(id_, second, text="ok", error=False):
    return user([{"type": "tool_result", "tool_use_id": id_, "content": text, "is_error": error}], timestamp=at(second))


class WaitsTest(unittest.TestCase):
    def run_script(self, transcripts, *args):
        root = Path(tempfile.mkdtemp()).resolve()
        self.addCleanup(shutil.rmtree, root, True)
        for name, records in transcripts.items():
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("\n".join(json.dumps(r) for r in records) + "\n{cut off mid-line")
        out = subprocess.run([sys.executable, str(HERE / "waits.py"), "--root", str(root), *args],
                             capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)
        header, *rows = out.stdout.strip().split("\n")
        return [dict(zip(header.split("\t"), row.split("\t"))) for row in rows]

    def test_a_subagents_runs_count_for_its_session(self):
        first = [call("a", 0, "cd /work/shop && CI=1 npm run test -- cart"), result("a", 60),
                 call("b", 70, "git status"), result("b", 71)]
        rows = self.run_script({
            "p/s1.jsonl": first,
            "p/s1/subagents/agent-1.jsonl": [call("c", 0, "npm run test"),
                                             result("c", 120, "Exit code 137", error=True)]})
        self.assertEqual([r["command"] for r in rows], ["npm run test", "git status"])
        self.assertEqual([rows[0][k] for k in ("runs", "sessions", "total_s", "median_s", "longest_s", "exhausted")],
                         ["2", "1", "180", "90.0", "120.0", "1"])
        self.assertTrue(rows[0]["longest_file"].endswith("agent-1.jsonl"))

    def test_a_resumed_sessions_copied_records_count_once(self):
        first = [call("a", 0, "npm test"), result("a", 60)]
        rows = self.run_script({"p/s1.jsonl": first,
                                "p/s2.jsonl": first + [call("b", 100, "npm test"), result("b", 130)]})
        self.assertEqual([(r["runs"], r["sessions"], r["total_s"]) for r in rows], [("2", "2", "90")])

    def test_waits_on_people_and_other_folders_are_left_out(self):
        rows = self.run_script({"p/s1.jsonl": [
            call("a", 0, "", name="AskUserQuestion"), result("a", 900),
            call("b", 900, "npm publish"), result("b", 1800, REJECTION, error=True),
            call("c", 1800, "cat build.log"), result("c", 1801, "the job timed out")]}, "--match", "/work/shop")
        self.assertEqual([(r["command"], r["exhausted"]) for r in rows], [("cat build.log", "0")])
        self.assertEqual(self.run_script({"p/s1.jsonl": [call("a", 0, "make"), result("a", 9)]}, "--match", "/work/api"), [])

    def test_codex_calls(self):
        rows = self.run_script({"rollout-a.jsonl": [
            {"timestamp": at(0), "type": "session_meta", "payload": {"cwd": "/work/api"}},
            {"timestamp": at(1), "type": "response_item", "payload": {
                "type": "function_call", "name": "shell", "call_id": "x",
                "arguments": json.dumps({"command": ["bash", "-lc", "cargo build --release"]})}},
            {"timestamp": at(41), "type": "response_item", "payload": {
                "type": "function_call_output", "call_id": "x", "output": "Finished"}}]}, "--match", "/work/api")
        self.assertEqual([(r["command"], r["total_s"]) for r in rows], [("cargo build --release", "40")])

    def test_codex_polls_count_for_the_command_that_started_the_process(self):
        def codex(second, kind, **payload):
            return {"timestamp": at(second), "type": "response_item", "payload": {"type": kind, **payload}}
        rows = self.run_script({"rollout-a.jsonl": [
            codex(0, "function_call", name="exec_command", call_id="a", arguments='{"cmd": "cargo build"}'),
            codex(10, "function_call_output", call_id="a", output="Process running with session ID 7\nOutput:\n"),
            codex(10, "function_call", name="write_stdin", call_id="b", arguments='{"session_id": 7, "chars": ""}'),
            codex(310, "function_call_output", call_id="b", output="Process exited with code 137\nOutput:\nKilled"),
            codex(310, "function_call", name="exec_command", call_id="c", arguments='{"cmd": "rg timeout"}'),
            codex(311, "function_call_output", call_id="c",
                  output="Process exited with code 0\nOutput:\nlog: timed out, exit code 137")]})
        self.assertEqual([(r["command"], r["runs"], r["total_s"], r["exhausted"]) for r in rows],
                         [("cargo build", "1", "310", "1"), ("rg timeout", "1", "1", "0")])

    def test_setup_and_redirections_do_not_change_the_command(self):
        lines = ["npm test", "npm test 2>&1 | tail -50", "npm test > out.log", "npm test &> out.log",
                 "source .venv/bin/activate && npm test", "set -o pipefail; npm test", "export CI=1 && npm test",
                 "# Run tests\nnpm test", "timeout -k 5 60 npm test", 'cd "/work/my shop" && time npm test']
        records = [r for i, line in enumerate(lines) for r in (call(str(i), i, line), result(str(i), i + 1))]
        rows = self.run_script({"p/s1.jsonl": records})
        self.assertEqual([(r["command"], r["runs"]) for r in rows], [("npm test", str(len(lines)))])


# gh for repo o/r, signed in as "me": `pr list` prints $GH_DATA's "prs" by the searched author
# (`author:@me` means "me"), `pr view <n>` that PR's "commits", and
# `api --paginate --slurp .../pulls/<n>/comments` its "inline" comments as one slurped page.
FAKE_GH = """#!/usr/bin/env python3
import json, os, sys
data = json.load(open(os.environ["GH_DATA"]))
args = sys.argv[1:]
if args[:2] == ["repo", "view"]:
    print(json.dumps({"nameWithOwner": "o/r"}))
elif args[:2] == ["pr", "list"]:
    author = args[args.index("--search") + 1].split()[0].removeprefix("author:").replace("@me", "me")
    print(json.dumps([{k: v for k, v in p.items() if k not in ("commits", "inline", "by")}
                      for p in data["prs"] if p["by"] == author]))
elif args[:2] == ["pr", "view"]:
    print(json.dumps({"commits": next(p["commits"] for p in data["prs"] if p["number"] == int(args[2]))}))
else:
    n = int(args[-1].split("/")[-2])
    print(json.dumps([next(p["inline"] for p in data["prs"] if p["number"] == n)]))
"""

AT = "2026-11-20T00:00:00Z"


def pr(number, **extra):
    return {"number": number, "title": f"fix: change {number}", "state": "MERGED",
            "url": f"https://git.example.com/o/r/pull/{number}", "reviews": [], "comments": [],
            "commits": [{"oid": f"{number}" * 8, "messageHeadline": f"fix the bug in change {number}"}],
            "inline": [], "by": "me", **extra}


class PullRequestsTest(unittest.TestCase):
    def run_script(self, prs, *args):
        root = Path(tempfile.mkdtemp()).resolve()
        self.addCleanup(shutil.rmtree, root, True)
        (root / "gh").write_text(FAKE_GH)
        (root / "gh").chmod(0o755)
        (root / "data.json").write_text(json.dumps({"prs": prs}))
        env = dict(os.environ, PATH=f"{root}{os.pathsep}{os.environ['PATH']}", GH_DATA=str(root / "data.json"))
        out = subprocess.run([sys.executable, str(HERE / "prs.py"), "--since", "2026-11-18", "--out", str(root / "out"),
                              *args], env=env, capture_output=True, text=True)
        self.assertEqual(out.returncode, 0, out.stderr)
        *files, counts = out.stdout.strip().split("\n")
        return [Path(f).read_text() for f in files], counts

    def test_each_pr_carries_its_commits_reviews_and_threads(self):
        files, counts = self.run_script([pr(
            7,
            reviews=[{"author": None, "state": "COMMENTED", "submittedAt": AT,
                      "body": "The retry has no cap.<!-- bot metadata -->"},
                     {"author": {"login": "desk-lead"}, "state": "APPROVED", "submittedAt": AT, "body": ""}],
            comments=[{"author": {"login": "review-bot"}, "createdAt": AT, "body": "Fixed in 7777777."}],
            inline=[{"user": {"login": "review-bot"}, "path": "src/fetch.py", "line": 12, "created_at": AT,
                     "body": "This loops forever on a 500."},
                    {"user": {"login": "review-bot"}, "path": "src/fetch.py", "line": None, "original_line": 30,
                     "created_at": AT, "body": "Outdated: the timeout is too short."}])])
        self.assertEqual(counts, "1 PRs, 2 reviews, 1 comments, 2 inline comments")
        self.assertEqual(files[0].strip().split("\n"), [
            "## PR #7 [MERGED] fix: change 7",
            "https://git.example.com/o/r/pull/7",
            "",
            "commits:",
            "- 7777777 fix the bug in change 7",
            "",
            "REVIEW ghost COMMENTED 2026-11-20:",
            "The retry has no cap.",
            "",
            "COMMENT review-bot 2026-11-20:",
            "Fixed in 7777777.",
            "",
            "INLINE review-bot src/fetch.py:12 2026-11-20:",
            "This loops forever on a 500.",
            "",
            "INLINE review-bot src/fetch.py:30 2026-11-20:",
            "Outdated: the timeout is too short.",
        ])

    def test_files_split_between_prs_near_the_size_limit(self):
        big = [pr(n, comments=[{"author": {"login": "desk-lead"}, "createdAt": AT, "body": "x" * 600}])
               for n in (3, 1, 2)]
        files, _ = self.run_script(big, "--max-kb", "1")
        self.assertEqual([f.count("## PR #") for f in files], [1, 1, 1])
        self.assertTrue(files[0].startswith("## PR #1 "))

    def test_only_the_users_own_prs_by_default(self):
        prs = [pr(1), pr(2, by="drive-by-dev"), pr(3)]
        files, counts = self.run_script(prs)
        self.assertEqual(counts.split(",")[0], "2 PRs")
        self.assertNotIn("## PR #2 ", files[0])
        files, counts = self.run_script(prs, "--author", "drive-by-dev")
        self.assertEqual(counts.split(",")[0], "1 PRs")
        self.assertIn("## PR #2 ", files[0])


if __name__ == "__main__":
    unittest.main()
