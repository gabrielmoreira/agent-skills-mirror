#!/usr/bin/env python3
"""Tests for logbook.py against throwaway git repositories: python3 test_logbook.py"""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RECORD = Path(__file__).resolve().parent / "logbook.py"


def sh(*args, cwd):
    return subprocess.run(args, cwd=cwd, stdin=subprocess.DEVNULL, capture_output=True, text=True, check=True).stdout.strip()


class RecordTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = Path(self.tmp.name) / "shop"
        self.repo.mkdir()
        sh("git", "init", "-q", "-b", "main", cwd=self.repo)
        sh("git", "config", "user.email", "dev@example.com", cwd=self.repo)
        sh("git", "config", "user.name", "Dev", cwd=self.repo)
        (self.repo / "mail.js").write_text("function send() {}\nqueue.push(mail)\n")
        sh("git", "add", ".", cwd=self.repo)
        sh("git", "commit", "-qm", "init", cwd=self.repo)

    def tearDown(self):
        self.tmp.cleanup()

    def record(self, *args, cwd=None, ok=True):
        out = subprocess.run([sys.executable, str(RECORD), *args], cwd=cwd or self.repo, stdin=subprocess.DEVNULL, capture_output=True, text=True)
        if ok and out.returncode:
            self.fail(f"logbook.py {args[0]} exited {out.returncode}: {out.stderr}")
        return out

    def test_digest_shows_decisions_pivots_checks_and_verdicts(self):
        first = self.record("decide", "--what", "Send mail inside the transaction", "--why", "simplest",
                            "--evidence", "file:mail.js:1").stdout.strip()
        pivot = self.record("decide", "--what", "Queue mail in an outbox", "--why", "a rollback must not send mail",
                            "--instead", "send inside the transaction", "--replaces", first,
                            "--evidence", "file:mail.js:2").stdout.strip()
        self.record("cite", pivot, "--evidence", "commit:HEAD")
        check = self.record("run", "--what", "suite", "--", "sh", "-c", "echo 3 passed; exit 0")
        self.assertIn("3 passed", check.stdout)
        self.record("verdict", first, "unsupported", "--why", "line 1 is an empty function", "--session", "verifier (model-b)")
        self.record("verdict", pivot, "confirmed", "--why", "mail.js:2 queues", "--session", "verifier (model-b)")
        self.record("gap", "--what", "Renamed send() with no entry", "--session", "verifier (model-b)")
        self.record("run", "--what", "suite", "--session", "verifier (model-b)", "--", "true")
        self.record("concern", pivot, "--why", "no retry when the outbox worker crashes", "--session", "verifier (model-b)")

        digest = self.record("show").stdout
        self.assertIn("## Logbook main", digest)
        self.assertIn("1 decisions, 1 pivots, 1 checks", digest)
        self.assertIn("checked by verifier (model-b): 2 of 3, 1 confirmed, 0 contradicted, 1 unsupported", digest)
        look, timeline = digest.split("### Timeline")
        self.assertIn(f"? `{first}`", look)
        self.assertIn("unsupported: line 1 is an empty function", look)
        self.assertIn("gap: Renamed send() with no entry", look)
        self.assertIn(f"✓ `{pivot}`", look)
        self.assertIn("· concern: no retry when the outbox worker crashes", look)
        self.assertIn(f"**pivot** (replaces `{first}`) Queue mail in an outbox", timeline)
        self.assertIn("instead of: send inside the transaction", timeline)
        self.assertIn("evidence: file:mail.js:2, commit:", timeline)
        self.assertIn("**check** `sh -c echo 3 passed; exit 0` → exit 0 at", timeline)
        self.assertRegex(timeline, r"\n- \d\d:\d\d shop ")
        self.assertEqual(self.record("check").returncode, 0)

    def test_phase_is_kept_and_shown(self):
        paused = self.record("decide", "--phase", "pause", "--what", "paused: outbox worker", "--why", "end of day",
                             "--evidence", "commit:HEAD").stdout.strip()
        self.record("run", "--phase", "verify", "--what", "suite", "--", "true")
        self.record("decide", "--what", "no phase", "--why", "w")
        timeline = self.record("show").stdout.split("### Timeline")[1]
        self.assertIn(f"`{paused}` [pause] **decision** paused: outbox worker", timeline)
        self.assertIn("[verify] **check** `true`", timeline)
        self.assertRegex(timeline, r"` \*\*decision\*\* no phase")
        self.assertEqual([e.get("phase") for e in json.loads(self.record("show", "--json").stdout)["entries"]],
                         ["pause", "verify", None])

    def test_entries_from_several_days_carry_their_date(self):
        self.record("decide", "--what", "a", "--why", "w")
        tree = sh("git", "mktree", cwd=self.repo)
        head = sh("git", "rev-parse", "refs/logbook/main", cwd=self.repo)
        old = json.loads(self.record("show", "--json").stdout)["entries"][0]
        old = {k: v for k, v in old.items() if k not in ("id", "sha")}
        old.update(what="b", time="2026-11-30T23:50:00+01:00")
        forged = subprocess.run(["git", "commit-tree", tree, "-p", head], input="decision: b\n\n" + json.dumps(old),
                                cwd=self.repo, capture_output=True, text=True, check=True).stdout.strip()
        sh("git", "update-ref", "refs/logbook/main", forged, head, cwd=self.repo)
        self.assertIn("- 11-30 23:50 shop", self.record("show").stdout)

    def test_labels_and_text_survive_as_written(self):
        self.record("decide", "--what", "Two\n\nparagraphs", "--why", "w", "--session", "verifier (GPT-5)")
        digest = self.record("show").stdout
        self.assertIn("1 sessions (verifier (GPT-5))", digest)
        self.assertIn("Two\n\nparagraphs", json.loads(self.record("show", "--json").stdout)["entries"][0]["what"])

    def test_a_commit_the_script_did_not_write_is_reported(self):
        self.record("decide", "--what", "a", "--why", "w")
        head = sh("git", "rev-parse", "refs/logbook/main", cwd=self.repo)
        junk = subprocess.run(["git", "commit-tree", sh("git", "mktree", cwd=self.repo), "-p", head], input="not json",
                              cwd=self.repo, capture_output=True, text=True, check=True).stdout.strip()
        sh("git", "update-ref", "refs/logbook/main", junk, head, cwd=self.repo)
        out = self.record("check", ok=False)
        self.assertEqual(out.returncode, 1)
        self.assertIn(f"entry {junk[:8]} was not written by the logbook script", out.stdout)

    def test_append_failures_other_than_a_race_say_what_failed(self):
        self.record("decide", "--logbook", "epic", "--what", "a", "--why", "w")
        out = self.record("decide", "--logbook", "epic/sub", "--what", "b", "--why", "w", ok=False)
        self.assertIn("git update-ref failed", out.stderr)
        self.assertNotIn("busy", out.stderr)

    def test_run_records_failure_and_keeps_exit_code(self):
        out = self.record("run", "--what", "suite", "--", "sh", "-c", "echo boom; exit 3", ok=False)
        self.assertEqual(out.returncode, 3)
        entry = json.loads(self.record("show", "--json").stdout)["entries"][0]
        self.assertEqual((entry["kind"], entry["run"]["exit"], entry["run"]["tail"]), ("check", 3, "boom"))
        self.assertIn("exit 3", self.record("show").stdout.split("### Timeline")[0])

    def test_evidence_must_exist_when_cited(self):
        self.assertIn("no such commit", self.record("decide", "--what", "x", "--why", "y", "--evidence", "commit:deadbeef", ok=False).stderr)
        self.assertIn("has no lines 9", self.record("decide", "--what", "x", "--why", "y", "--evidence", "file:mail.js:9", ok=False).stderr)
        self.assertIn("has no lines 2-1", self.record("decide", "--what", "x", "--why", "y", "--evidence", "file:mail.js:2-1", ok=False).stderr)
        self.assertIn("not found", self.record("verdict", "abc", "confirmed", "--why", "z", ok=False).stderr)

    def test_concurrent_sessions_all_land(self):
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(lambda i: self.record("decide", "--what", f"d{i}", "--why", "w", "--session", f"s{i}"), range(16)))
        items = json.loads(self.record("show", "--json").stdout)["entries"]
        self.assertEqual(sorted(e["what"] for e in items), sorted(f"d{i}" for i in range(16)))
        self.assertEqual(self.record("check").returncode, 0)

    def test_every_worktree_appends_to_the_same_record(self):
        other = Path(self.tmp.name) / "shop-2"
        sh("git", "worktree", "add", "-q", str(other), cwd=self.repo)
        self.record("decide", "--logbook", "epic", "--what", "a", "--why", "w")
        self.record("decide", "--logbook", "epic", "--what", "b", "--why", "w", cwd=other)
        digest = self.record("show", "--logbook", "epic").stdout
        self.assertIn("2 sessions (shop, shop-2)", digest)

    def test_check_catches_a_rewrite_and_a_lost_anchor(self):
        first = self.record("decide", "--what", "a", "--why", "w").stdout.strip()
        self.record("decide", "--what", "b", "--why", "w")
        anchor = sh("git", "rev-parse", "refs/logbook/main", cwd=self.repo)
        tree = sh("git", "mktree", cwd=self.repo)
        forged = subprocess.run(["git", "commit-tree", tree, "-p", sh("git", "rev-parse", first, cwd=self.repo)],
                                input="decision: b\n\n{\"kind\": \"decision\"}", cwd=self.repo,
                                capture_output=True, text=True, check=True).stdout.strip()
        sh("git", "update-ref", "refs/logbook/main", forged, cwd=self.repo)

        out = self.record("check", "--anchor", anchor, ok=False)
        self.assertEqual(out.returncode, 1)
        self.assertIn("history: rewritten", out.stdout)
        self.assertIn(f"anchor {anchor[:8]} is no longer in this logbook", out.stdout)

    def test_a_fetched_copy_checks_by_anchor(self):
        self.record("decide", "--what", "a", "--why", "w")
        anchor = sh("git", "rev-parse", "refs/logbook/main", cwd=self.repo)
        clone = Path(self.tmp.name) / "review"
        sh("git", "clone", "-q", str(self.repo), str(clone), cwd=self.tmp.name)
        sh("git", "fetch", "-q", "origin", "refs/logbook/*:refs/logbook/*", cwd=clone)

        out = self.record("check", "--logbook", "main", "--anchor", anchor, cwd=clone)
        self.assertIn("note: no reflog for this logbook in this clone", out.stdout)
        self.assertIn("history unchecked in this clone", self.record("show", "--logbook", "main", cwd=clone).stdout)

    def test_check_notes_evidence_that_moved_without_failing(self):
        (self.repo / "mail.js").write_text("queue.push(mail)\n")
        sh("git", "commit", "-qam", "outbox", cwd=self.repo)
        self.record("decide", "--what", "outbox", "--why", "w", "--evidence", "commit:HEAD", "--evidence", "file:mail.js:1")
        sh("git", "reset", "-q", "--hard", "HEAD~1", cwd=self.repo)
        (self.repo / "mail.js").write_text("send()\n")
        sh("git", "commit", "-qam", "direct", cwd=self.repo)

        out = self.record("check")
        self.assertIn("note: ", out.stdout)
        self.assertIn("is not on the current branch", out.stdout)
        self.assertIn("file:mail.js:1 no longer holds the cited lines", out.stdout)


if __name__ == "__main__":
    unittest.main()
