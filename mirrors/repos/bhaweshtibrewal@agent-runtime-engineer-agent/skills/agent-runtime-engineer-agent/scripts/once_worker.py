#!/usr/bin/env python3
"""A worker that survives being cut off anywhere. Copy the shape, not the names.

Three habits make it safe:
  1. A row says what it is about to do BEFORE it does it, and what came back after.
  2. The key of a write comes from the run, never from the attempt, so a repeat is the same request.
  3. A service that takes no key is ASKED what it already has before anything is sent again.
SQLite stands for your own database. Standard library only.
"""
import json
import os
import pathlib
import sqlite3
import sys
import urllib.request

BASE = os.environ["OUTSIDE_URL"]
RUN = os.environ["KILL_TEST_RUN"]            # yours: <event id>:<agent id>
db = sqlite3.connect(pathlib.Path(os.environ["KILL_TEST_DIR"]) / "jobs.db", isolation_level=None)
db.execute("create table if not exists steps (run text, step text, state text, outside_id text, primary key (run, step))")


def call(method, path, body=None, key=None):
    headers = {"Content-Type": "application/json", **({"Idempotency-Key": key} if key else {})}
    req = urllib.request.Request(BASE + path, json.dumps(body).encode() if body else None, headers, method=method)
    return json.load(urllib.request.urlopen(req, timeout=5))


def step(name, path, body, takes_key):
    row = db.execute("select state, outside_id from steps where run=? and step=?", (RUN, name)).fetchone()
    if row and row[0] == "done":
        return row[1]
    found = None
    if row and not takes_key:                 # we may have sent it: look before sending again
        found = next((m["id"] for m in call("GET", path)["data"] if RUN in m["body"]), None)
    db.execute("insert or ignore into steps values (?, ?, 'sending', null)", (RUN, name))
    outside_id = found or call("POST", path, body, key=f"{RUN}:{name}" if takes_key else None)["id"]
    db.execute("update steps set state='done', outside_id=? where run=? and step=?", (outside_id, RUN, name))
    return outside_id


def main():
    # The run id travels inside the message (metadata, a reference field or a small footer), so it can be found again.
    step("message", "/messages", {"text": "Your order left today.", "ref": RUN}, takes_key=False)
    step("charge", "/charges", {"amount": 200, "currency": "usd"}, takes_key=True)


if __name__ == "__main__":
    try:
        main()
    except OSError as e:                      # no answer is not "it failed": exit, let the queue start us again
        sys.exit(f"cut off, will be started again: {e}")
