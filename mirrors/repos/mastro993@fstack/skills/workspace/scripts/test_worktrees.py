#!/usr/bin/env python3
"""Tests for worktrees.py against throwaway git repositories: python3 test_worktrees.py"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / "worktrees.py"
OLD = "2020-01-01T12:00:00+0000"  # dates fixture history well outside the "used in the last day" window


class WorktreesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name).resolve()
        self.bin = root / "bin"
        self.bin.mkdir()
        self.gh("exit 1")  # no forge here unless a test says so
        self.env = {**os.environ, "PATH": f"{self.bin}{os.pathsep}{os.environ['PATH']}",
                    "GIT_AUTHOR_DATE": OLD, "GIT_COMMITTER_DATE": OLD,
                    "GIT_AUTHOR_NAME": "Dev", "GIT_AUTHOR_EMAIL": "dev@example.com",
                    "GIT_COMMITTER_NAME": "Dev", "GIT_COMMITTER_EMAIL": "dev@example.com"}
        self.root = root
        self.sh("git", "init", "-q", "--bare", "-b", "main", str(root / "remote.git"), cwd=root)
        self.repo = root / "shop"
        self.sh("git", "clone", "-q", str(root / "remote.git"), str(self.repo), cwd=root)
        (self.repo / ".gitignore").write_text(".env\nnode_modules/\n")
        (self.repo / "cart.py").write_text("total = 0\n")
        self.sh("git", "add", ".")
        self.sh("git", "commit", "-qm", "init")
        self.sh("git", "push", "-q", "origin", "main")
        self.sh("git", "remote", "set-head", "origin", "main")

    def tearDown(self):
        self.tmp.cleanup()

    def sh(self, *args, cwd=None, env=None):
        out = subprocess.run(args, cwd=cwd or self.repo, env=env or self.env, stdin=subprocess.DEVNULL,
                             capture_output=True, text=True)
        if out.returncode:
            self.fail(f"{' '.join(args)} exited {out.returncode}: {out.stderr}")
        return out.stdout.strip()

    def gh(self, body):
        stub = self.bin / "gh"
        stub.write_text(f"#!/bin/sh\n{body}\n")
        stub.chmod(0o755)

    def worktree(self, branch, commits=0, push=False, merge=None):
        path = self.root / branch
        self.sh("git", "worktree", "add", "-q", "-b", branch, str(path), "origin/main")
        for n in range(commits):
            (path / f"{branch}-{n}.txt").write_text(f"{n}\n")
            self.sh("git", "add", ".", cwd=path)
            self.sh("git", "commit", "-qm", f"{branch} {n}", cwd=path)
        if push:
            self.sh("git", "push", "-q", "origin", branch, cwd=path)
        if merge == "merge":
            self.sh("git", "push", "-q", "origin", f"{branch}:main", cwd=path)
        elif merge == "squash":  # the forge squashes the branch into one new commit on main
            squash = self.root / "squash"
            self.sh("git", "worktree", "add", "-q", "--detach", str(squash), "origin/main")
            self.sh("git", "merge", "-q", "--squash", branch, cwd=squash)
            self.sh("git", "commit", "-qm", f"{branch} (squashed)", cwd=squash)
            self.sh("git", "push", "-q", "origin", "HEAD:main", cwd=squash)
            self.sh("git", "worktree", "remove", str(squash))
        if merge:
            self.sh("git", "fetch", "-q", "origin")
        return path

    def run_script(self, *args, cwd=None, ok=True):
        out = subprocess.run([sys.executable, str(SCRIPT), *args], cwd=cwd or self.repo, env=self.env,
                             stdin=subprocess.DEVNULL, capture_output=True, text=True)
        if ok and out.returncode:
            self.fail(f"worktrees.py {args[0]} exited {out.returncode}: {out.stderr}{out.stdout}")
        return out

    def listing(self, cwd=None):
        data = json.loads(self.run_script("list", "--json", cwd=cwd).stdout)
        return {Path(r["path"]).name: r for r in data["worktrees"]}, data

    def test_advice_follows_what_removing_would_lose(self):
        self.worktree("merged", commits=1, push=True, merge="merge")
        self.worktree("squashed", commits=2, push=True, merge="squash")
        dirty = self.worktree("dirty", commits=1, push=True, merge="merge")
        (dirty / "notes.txt").write_text("half done\n")
        self.worktree("unpushed", commits=2)
        self.worktree("pushed-unmerged", commits=1, push=True)
        locked = self.worktree("pinned", commits=1, push=True, merge="merge")
        self.sh("git", "worktree", "lock", "--reason", "demo on Friday", str(locked))
        gone = self.worktree("gone")
        shutil.rmtree(gone)

        rows, data = self.listing()
        advice = {name: (r["advice"], r["why"]) for name, r in rows.items()}
        self.assertEqual(data["base"], "origin/main")
        self.assertGreater(data["free_bytes"], 0)
        self.assertEqual(advice["shop"], ("keep", "main worktree"))
        self.assertEqual(advice["merged"][0], "remove")
        self.assertEqual((rows["squashed"]["merged"], advice["squashed"][0]), ("squash", "remove"))
        self.assertEqual(advice["dirty"], ("ask", "1 uncommitted change(s)"))
        self.assertEqual((advice["unpushed"], rows["unpushed"]["unpushed"]), (("ask", "2 commit(s) on no remote"), 2))
        self.assertEqual(advice["pushed-unmerged"], ("ask", "commits not in origin/main"))
        self.assertEqual(advice["pinned"], ("keep", "locked: demo on Friday"))
        self.assertEqual(advice["gone"][0], "prune")
        self.assertEqual(rows["merged"]["pr"], "unknown")
        self.assertIsInstance(rows["merged"]["size_kb"], int)

    def test_the_worktree_it_runs_from_is_kept(self):
        here = self.worktree("here", commits=1, push=True, merge="merge")
        rows, _ = self.listing(cwd=here)
        self.assertEqual((rows["here"]["advice"], rows["here"]["why"]), ("keep", "the worktree this ran from"))

    def test_a_head_moved_today_waits_even_when_merged(self):
        recent = {k: v for k, v in self.env.items() if not k.endswith("_DATE")}
        self.sh("git", "worktree", "add", "-q", "-b", "today", str(self.root / "today"), "origin/main", env=recent)
        rows, _ = self.listing()
        self.assertEqual((rows["today"]["advice"], rows["today"]["why"]), ("ask", "HEAD moved in the last day"))

    def test_reading_a_worktree_does_not_make_it_look_used(self):
        old = self.worktree("old", commits=1, push=True, merge="merge")
        self.sh("git", "status", cwd=old)
        self.sh("git", "log", "-1", cwd=old)
        self.assertEqual(self.listing()[0]["old"]["advice"], "remove")

    def test_pull_requests_come_from_one_gh_call(self):
        merged = self.worktree("via-pr", commits=1, push=True)
        self.worktree("in-review", commits=1, push=True, merge="merge")
        head = self.sh("git", "rev-parse", "HEAD", cwd=merged)
        calls = self.root / "gh-calls"
        prs = [{"number": 7, "state": "MERGED", "headRefName": "via-pr", "headRefOid": head},
               {"number": 9, "state": "OPEN", "headRefName": "in-review", "headRefOid": "x"}]
        self.gh(f"echo call >> {calls}\ncat <<'EOF'\n{json.dumps(prs)}\nEOF")
        rows, _ = self.listing()
        self.assertEqual(calls.read_text().count("call"), 1)
        self.assertEqual((rows["via-pr"]["merged"], rows["via-pr"]["pr"], rows["via-pr"]["advice"]), ("pr", "#7 merged", "remove"))
        self.assertEqual((rows["in-review"]["advice"], rows["in-review"]["why"]), ("ask", "pull request #9 still open"))
        self.assertEqual(rows["shop"]["pr"], "none")

    def test_ignored_files_found_only_in_a_worktree_wait_for_the_user(self):
        (self.repo / ".env").write_text("API_KEY=shared\n")
        copied = self.worktree("copied", commits=1, push=True, merge="merge")
        (copied / ".env").write_text("API_KEY=shared\n")
        (copied / "node_modules").mkdir()
        (copied / "node_modules" / "pkg.js").write_text("rebuilt by setup\n")
        unique = self.worktree("unique", commits=1, push=True, merge="merge")
        (unique / ".env").write_text("API_KEY=only-here\n")

        rows, _ = self.listing()
        self.assertEqual(rows["copied"]["advice"], "remove")
        self.assertEqual((rows["unique"]["advice"], rows["unique"]["why"]),
                         ("ask", "1 ignored file(s) found only here, such as .env"))
        out = self.run_script("remove", str(unique), ok=False)
        self.assertIn("ignored files found only here (.env); --force deletes them", out.stdout)
        self.assertTrue((unique / ".env").exists())

    def test_remove_takes_only_what_git_lists_and_loses_nothing(self):
        merged = self.worktree("merged", commits=1, push=True, merge="merge")
        dirty = self.worktree("dirty", commits=1, push=True, merge="merge")
        (dirty / "notes.txt").write_text("half done\n")
        unpushed = self.worktree("unpushed", commits=1)
        locked = self.worktree("pinned")
        self.sh("git", "worktree", "lock", str(locked))
        typo = self.root / "not-a-worktree"
        typo.mkdir()

        out = self.run_script("remove", str(merged), str(dirty), str(unpushed), str(locked), str(typo),
                              str(self.repo), ok=False)
        self.assertEqual(out.returncode, 1)
        self.assertIn("Free disk before:", out.stdout)
        self.assertIn("Free disk after:", out.stdout)
        self.assertIn(f"removed  {merged} (branch merged kept)", out.stdout)
        self.assertIn(f"refused  {dirty}: 1 uncommitted change(s)", out.stdout)
        self.assertIn(f"refused  {unpushed}: 1 commit(s) on no remote", out.stdout)
        self.assertIn(f"refused  {locked}: locked", out.stdout)
        self.assertIn(f"refused  {typo}: git lists no worktree there", out.stdout)
        self.assertIn(f"refused  {self.repo}: main worktree", out.stdout)
        self.assertFalse(merged.exists())
        self.assertTrue(typo.exists() and dirty.exists() and unpushed.exists() and locked.exists())
        self.assertEqual(self.sh("git", "branch", "--list", "merged"), "merged")

    def test_remove_with_force_takes_a_dirty_worktree_and_keeps_its_branch(self):
        dirty = self.worktree("dirty", commits=1)
        (dirty / "notes.txt").write_text("half done\n")
        self.run_script("remove", "--force", str(dirty))
        self.assertFalse(dirty.exists())
        self.assertEqual(self.sh("git", "branch", "--list", "dirty"), "dirty")

    def test_remove_refuses_detached_commits_on_no_branch(self):
        loose = self.root / "loose"
        self.sh("git", "worktree", "add", "-q", "--detach", str(loose), "origin/main")
        (loose / "x.txt").write_text("x\n")
        self.sh("git", "add", ".", cwd=loose)
        self.sh("git", "commit", "-qm", "loose", cwd=loose)
        out = self.run_script("remove", str(loose), ok=False)
        self.assertIn("detached commits on no branch", out.stdout)
        self.assertTrue(loose.exists())

    def test_remove_prunes_a_record_whose_folder_is_gone(self):
        gone = self.worktree("gone")
        shutil.rmtree(gone)
        self.run_script("remove", str(gone))
        self.assertNotIn(str(gone), self.sh("git", "worktree", "list"))

    def test_ignored_names_files_a_new_worktree_lacks(self):
        (self.repo / ".env").write_text("API_KEY=secret\n")
        (self.repo / "node_modules" / "left-pad").mkdir(parents=True)
        fresh = self.worktree("fresh")
        out = self.run_script("ignored", "--from", str(self.repo), cwd=fresh).stdout
        files, folders = out.split("Ignored folders")
        self.assertIn(".env", files)
        self.assertIn("node_modules/", folders)
        self.assertNotIn("secret", out)


if __name__ == "__main__":
    unittest.main()
