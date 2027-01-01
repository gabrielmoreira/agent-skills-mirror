#!/usr/bin/env python3
"""Cut a background job off at every outside call and count what really happened.

  python3 kill_test.py --worker "python3 once_worker.py"
  python3 kill_test.py --worker "node worker.js" --base-env STRIPE_BASE_URL --base-env SLACK_BASE_URL --no-key /messages

It plays the outside services on 127.0.0.1. Your worker sends its writes there because the address is in the environment
variables you name with --base-env (default OUTSIDE_URL). It runs your worker once undisturbed, then again for each write,
cut off in three ways:
  before   the worker is killed before the write arrives
  after    the write is done, then the worker is killed before it hears so
  lost     the write is done, the answer never arrives and the worker lives on
After a cut it starts the worker again, as a queue would, up to 5 times. Then it counts the writes that took effect.
A repeat with the same key does not count twice, except on a path given with --no-key (a service that ignores keys).

Nothing leaves this machine. Never point it at a worker that still holds live keys or the live database: only the addresses
you name are replaced. Each cut gets its own KILL_TEST_RUN (use it as the event id) and KILL_TEST_DIR (an empty folder).
Standard library only. Exit codes: 0 each write happened as often as undisturbed, 1 a double or a lost one, 2 nothing tested.
"""
from __future__ import annotations

import argparse
import json
import os
import pathlib
import shlex
import signal
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KEY_HEADERS = ("Idempotency-Key", "X-Idempotency-Key", "PayPal-Request-Id", "Resend-Idempotency-Key")
STARTS = 5


class World:
    """The outside services. One lock, one list of writes that took effect."""

    def __init__(self, no_key, replies):
        self.no_key, self.replies = no_key, replies
        self.lock = threading.Lock()
        self.start(None, None)

    def start(self, cut_at, way):
        with self.lock:
            self.calls, self.done, self.seen, self.clash = 0, [], {}, []
            self.cut_at, self.way, self.proc, self.cut_path = cut_at, way, None, None

    def counts(self):
        return Counter(path for path, _ in self.done)


def kill(proc):
    if proc is None:
        return
    try:
        if os.name == "posix":
            os.killpg(proc.pid, signal.SIGKILL)
        else:
            proc.kill()
    except (ProcessLookupError, PermissionError):
        pass


def handler(world):
    class H(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, *a):
            pass

        def answer(self, status, body):
            raw = json.dumps(body).encode()
            try:
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
            except OSError:
                pass

        def hang_up(self):
            self.close_connection = True
            try:
                self.connection.shutdown(2)
            except OSError:
                pass

        def body(self):
            if "chunked" in self.headers.get("Transfer-Encoding", ""):
                out = b""
                while size := int(self.rfile.readline().split(b";")[0] or b"0", 16):
                    out += self.rfile.read(size)
                    self.rfile.readline()
                self.rfile.readline()
                return out
            return self.rfile.read(int(self.headers.get("Content-Length") or 0))

        def do_GET(self):
            path = self.path.split("?")[0]
            with world.lock:
                rows = [item for p, item in world.done if p == path]
            self.answer(200, {"data": rows})

        def write(self):
            path, raw = self.path.split("?")[0], self.body()
            text = raw.decode("utf-8", "replace")
            key = next((self.headers[h] for h in KEY_HEADERS if self.headers.get(h)), None)
            if key is None:
                try:
                    key = json.loads(text).get("idempotency_key")
                except (ValueError, AttributeError):
                    key = None
            with world.lock:
                world.calls += 1
                cut = world.calls == world.cut_at
                if cut:
                    world.cut_path = path
                if cut and world.way == "before":
                    kill(world.proc)
                    self.hang_up()
                    return
                known = world.seen.get((path, key)) if key and path not in world.no_key else None
                if known and known[1] != text:
                    world.clash.append(path)
                    self.answer(409, {"error": "this key was used with another body"})
                    return
                if known:
                    reply = known[0]
                else:
                    ident = f"id_{len(world.done) + 1}"
                    reply = dict(world.replies.get(path, {}), id=ident)
                    world.done.append((path, {"id": ident, "body": text}))
                    if key:
                        world.seen[(path, key)] = (reply, text)
                if cut:
                    if world.way == "after":
                        kill(world.proc)
                    self.hang_up()
                    return
            self.answer(200, reply)

        do_POST = do_PUT = do_PATCH = do_DELETE = write
    return H


def run_job(world, cmd, env, timeout):
    """Start the worker until it ends well, as a queue does. Returns (ended well, starts, last error)."""
    note = ""
    for n in range(1, STARTS + 1):
        with tempfile.TemporaryFile() as err:
            proc = subprocess.Popen(cmd, env=env, stdout=subprocess.DEVNULL, stderr=err, start_new_session=os.name == "posix")
            with world.lock:
                world.proc = proc
            try:
                code = proc.wait(timeout)
            except subprocess.TimeoutExpired:
                kill(proc)
                proc.wait()
                return False, n, f"still running after {timeout:g} seconds"
            err.seek(0)
            lines = err.read().decode("utf-8", "replace").strip().splitlines()
        if code == 0:
            return True, n, ""
        note = f"exit {code}" + (f", {lines[-1][:120]}" if lines else "")
        time.sleep(0.05)
    return False, STARTS, note


def judge(clean, counts):
    return [f"DOUBLE {p} x{counts[p]} (should be {clean[p]})" if counts[p] > clean[p] else
            f"LOST {p} x{counts[p]} (should be {clean[p]})"
            for p in sorted(set(clean) | set(counts)) if counts[p] != clean[p]]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--worker", required=True, help="command that handles one job and exits")
    ap.add_argument("--base-env", action="append", help="environment variable your worker reads the service address from")
    ap.add_argument("--no-key", action="append", default=[], help="path of a service that ignores repeat keys, such as /messages")
    ap.add_argument("--reply", action="append", default=[], metavar="PATH=FILE", help="JSON file to answer with on a path")
    ap.add_argument("--timeout", type=float, default=30, help="seconds for one start of the worker")
    args = ap.parse_args(argv)
    replies = {}
    try:
        for r in args.reply:
            path, _, name = r.partition("=")
            replies[path] = json.loads(pathlib.Path(name).read_text(encoding="utf-8-sig"))
            if not isinstance(replies[path], dict):
                raise ValueError(f"{name} is not a JSON object")
        cmd = shlex.split(args.worker)
        if not cmd:
            raise ValueError("--worker is empty")
    except (OSError, ValueError) as e:
        print(f"NOT TESTED: {e}")
        return 2
    world = World(set(args.no_key), replies)
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler(world))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}"

    def once(cut_at=None, way=None):
        with tempfile.TemporaryDirectory(prefix="kill-test-") as tmp:
            env = dict(os.environ, KILL_TEST_RUN="run-" + uuid.uuid4().hex[:8], KILL_TEST_DIR=tmp)
            env.update({name: url for name in args.base_env or ["OUTSIDE_URL"]})
            world.start(cut_at, way)
            return run_job(world, cmd, env, args.timeout)

    try:
        try:
            ok, _, note = once()
        except OSError as e:
            print(f"NOT TESTED: the worker did not start: {e}")
            return 2
        clean, total = world.counts(), world.calls
        if not ok:
            print(f"NOT TESTED: the undisturbed run did not end well ({note}). Fix that first.")
            return 2
        if not clean:
            print("NOT TESTED: the worker ended well but wrote nothing to the stand-in.\n"
                  "Check that it reads its service address from " + ", ".join(args.base_env or ["OUTSIDE_URL"]) + ".")
            return 2
        print("Undisturbed: " + ", ".join(f"{p} x{n}" for p, n in sorted(clean.items())))
        bad = cuts = 0
        for n in range(1, total + 1):
            for way in ("before", "after", "lost"):
                ok, starts, note = once(n, way)
                cuts += 1
                found = judge(clean, world.counts()) + [f"KEY CLASH {p}: same key, other body" for p in sorted(set(world.clash))]
                if not ok:
                    found.append(f"GAVE UP after {starts} start{'' if starts == 1 else 's'} ({note})")
                if world.cut_path is None:
                    found.append("the cut was never reached: this worker does not make the same calls each time")
                bad += bool(found)
                print(f"  {way:<7}write {n} {world.cut_path or '?':<14} {'; '.join(found) or 'ok'}")
        print(f"{cuts} cuts, {bad} went wrong." + ("" if bad else " Every write happened as often as undisturbed."))
        print("Not seen: writes to your own database, calls to addresses you did not name and two workers on one job at once.")
        return 1 if bad else 0
    finally:
        srv.shutdown()
        srv.server_close()


if __name__ == "__main__":
    sys.exit(main())
