#!/usr/bin/env python3
"""Tests for the skill's scripts, with a stand-in for gh: python3 test_scripts.py"""

import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent

# gh for PR #7 of o/r: `pr view` prints $GH_DATA's "pr"; `api graphql` prints, as one slurped page,
# the nodes $GH_DATA holds for the connection the query asks for. Writes (thread replies, resolves)
# are appended to $GH_LOG; every compare says the fix is on the head.
FAKE_GH = """#!/usr/bin/env python3
import json, os, sys
data = json.load(open(os.environ["GH_DATA"]))
args = sys.argv[1:]
def log(*entry):
    with open(os.environ["GH_LOG"], "a") as f:
        f.write(" ".join(entry) + "\\n")
if args[0] == "pr":
    print(json.dumps(data["pr"]))
elif args[1] == "graphql" and any("resolveReviewThread" in a for a in args):
    log("resolve", args[args.index("-f") + 1].split("=", 1)[1])
elif args[1] == "graphql":
    query = next(a for a in args if a.startswith("query="))
    conn = next(c for c in ("reviewThreads", "reviews", "comments") if c + "(" in query)
    page = {"viewer": {"login": "me"}, "repository": {"pullRequest": {conn: {"nodes": data[conn]}}}}
    print(json.dumps([{"data": page}]))
elif "/compare/" in args[1]:
    print("identical")
elif args[1].endswith("/replies"):
    log("reply", args[1].split("/")[-2])
"""

URL = "https://git.example.com/o/r/pull/7"
AT = "2026-11-01T00:00:00Z"


def run_script(test, script, data, *args, files=None):
    """Run one of the scripts against FAKE_GH; returns its stdout and the writes it made."""
    root = Path(tempfile.mkdtemp()).resolve()
    test.addCleanup(shutil.rmtree, root, True)
    (root / "gh").write_text(FAKE_GH)
    (root / "gh").chmod(0o755)
    (root / "data.json").write_text(json.dumps(data))
    for name, content in (files or {}).items():
        (root / name).write_text(json.dumps(content))
    env = dict(os.environ, PATH=f"{root}{os.pathsep}{os.environ['PATH']}", GH_DATA=str(root / "data.json"),
               GH_LOG=str(root / "log"))
    out = subprocess.run(["bash", str(HERE / script), *args], cwd=root, env=env, capture_output=True, text=True)
    test.assertEqual(out.returncode, 0, out.stderr)
    log = root / "log"
    return out.stdout, log.read_text().splitlines() if log.exists() else []


def thread(tid, comment_id, author):
    return {"id": tid, "isResolved": False, "isOutdated": False, "path": "src/a.py", "line": 3,
            "comments": {"nodes": [{"databaseId": comment_id, "author": author, "body": "This leaks.",
                                    "url": f"{URL}#r{comment_id}", "createdAt": AT}]}}


class FetchThreadsTest(unittest.TestCase):
    def fetch(self, data):
        return json.loads(run_script(self, "fetch_threads.sh", data, "7")[0])

    def test_a_deleted_account_shows_as_ghost(self):
        # GitHub's GraphQL gives a deleted account's PR, comments, and reviews a null author.
        state = self.fetch({
            "pr": {"number": 7, "url": URL, "headRefOid": "a" * 40, "headRefName": "feat", "baseRefName": "main",
                   "author": None},
            "reviewThreads": [{"id": "T1", "isResolved": False, "isOutdated": False, "path": "src/a.py", "line": 3,
                               "comments": {"nodes": [{"databaseId": 1, "author": None, "body": "This leaks.",
                                                       "url": f"{URL}#r1", "createdAt": AT}]}}],
            "reviews": [{"id": "R1", "author": None, "state": "COMMENTED", "body": "One note.", "url": f"{URL}#review-1",
                         "submittedAt": AT}],
            "comments": [{"id": "C1", "author": {"login": "lint-bot", "__typename": "Bot"}, "body": "Lint passed.",
                          "url": f"{URL}#c1", "createdAt": AT}],
        })
        self.assertEqual(state["author"], "ghost")
        self.assertEqual([(c["author"], c["bot"]) for c in state["threads"][0]["comments"]], [("ghost", False)])
        self.assertEqual(state["reviews"][0]["author"], "ghost")
        self.assertEqual((state["comments"][0]["author"], state["comments"][0]["bot"]), ("lint-bot", True))



class PostRepliesTest(unittest.TestCase):
    def test_resolves_a_fixed_bot_thread_and_leaves_a_persons_open(self):
        pr = {"number": 7, "url": URL, "headRefOid": "a" * 40, "headRefName": "feat", "baseRefName": "main",
              "author": {"login": "me"}}
        data = {"pr": pr, "reviews": [], "comments": [], "reviewThreads": [
            thread("T_BOT", 1, {"login": "lint-bot", "__typename": "Bot"}),
            thread("T_PERSON", 2, {"login": "alice", "__typename": "User"})]}
        item = {"verdict": "accept", "fixed_in": "b" * 40, "reply_draft": "Fixed in {sha}: closes the handle."}
        plan = {"repo": "o/r", "pr": 7, "checked_at": "2026-11-02T00:00:00Z", "items": [
            {**item, "id": "I1", "order": 1, "sources": [{"type": "thread", "id": "T_BOT"}]},
            {**item, "id": "I2", "order": 1, "sources": [{"type": "thread", "id": "T_PERSON"}]}]}
        _, writes = run_script(self, "post_replies.sh", data, "plan.json", files={"plan.json": plan})
        self.assertEqual(writes, ["reply 1", "resolve T_BOT", "reply 2"])


if __name__ == "__main__":
    unittest.main()
