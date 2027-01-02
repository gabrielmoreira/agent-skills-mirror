#!/usr/bin/env python3
"""Run the commands of your docs in a throwaway container, in order, as a new developer would. Needs Docker.

  python3 run_docs.py README.md --image node:22                 the plan: what would run, what is still open
  python3 run_docs.py README.md --image node:22 --yes           run it
  python3 run_docs.py docs/quickstart.md --image node:22 --copy . --values test-values.txt --success "200 OK" --yes

One new container per file. "cd" and "export" stay alive from one command to the next. A command that opens a port is left
running and the next one starts, like a second terminal. Nothing of your disk is mounted: --copy puts a copy of a folder into
/work, without .git, node_modules, .env files, key files and files whose name speaks of a secret. It cannot know a secret in a
file with a plain name. So with --copy the container has no network, unless you type --network. Without --copy it has one: then
the commands reach the internet, your own network and with Docker Desktop also services on this machine. --no-network stops that.
Placeholders ($API_KEY, <your-key>, YOUR_KEY) come from --values, a file with one NAME=value per line. Test values only. They are
never printed. A command with an open placeholder is not run and says so. Neither is one that would publish, push or deploy.

What it does not see: whether the output is right (use --success for the one line that must appear), clicks in a browser,
commands inside a sentence. The time is machine time. A person reads and types, so theirs is longer.
Exit codes: 0 every command ran and passed, 1 a command failed or could not be run, 2 nothing was run, with the reason.
"""
import argparse
import importlib.util
import io
import os
import pathlib
import re
import secrets
import subprocess
import sys
import tarfile
import tempfile
import time
import unicodedata

LEAVE_OUT = re.compile(r"^(\.git|node_modules|\.venv|venv|__pycache__|\.env.*|.*\.env(\..*)?|.*\.(pem|key|p8|p12|pfx|jks|keystore|kdbx|ppk|asc|gpg|ovpn)|id_[a-z0-9_]+"
                       r"|\.npmrc|\.yarnrc.*|\.pypirc|\.netrc|_netrc|\.pgpass|\.htpasswd|\.git-credentials|\.dockercfg|\.docker|\.aws|\.azure|\.gcloud|\.ssh|\.gnupg|\.kube|kubeconfig.*"
                       r"|\.terraform|.*\.tfstate.*|.*\.tfvars(\.json)?|.*credential.*|.*secret.*|.*password.*|.*private[-_]?key.*|.*service[-_]?account.*|\.dev\.vars.*)$", re.I)
MOST, TAIL = 20_000_000, 200_000  # stop a command that writes more than this; read this much of its end
OUTSIDE = re.compile(r"\b(npm|pnpm|yarn|cargo|bun)\s+publish\b|\btwine\s+upload\b|\bgem\s+push\b|\bgit\s+push\b|\bdocker\s+push\b"
                     r"|\bterraform\s+(apply|destroy)\b|\bkubectl\s+(apply|delete)\b|\bdeploy\b|--prod(uction)?\b", re.I)
LIVE_KEY = re.compile(r"(sk|rk)_live_|\bAKIA[0-9A-Z]{16}\b|-----BEGIN")
HOLE = re.compile(r"<[A-Za-z][\w .-]*>|\b(?:YOUR|MY)[_-][A-Z0-9_-]+\b|\byour-[a-z0-9-]+\b|\b[a-z]{2,4}[-_](?:x{3,}|\.\.\.)|\bx{4,}\b")
VAR = re.compile(r"(?<!\\)\$\{?([A-Za-z_]\w*)")
SET = re.compile(r"(?:^|[\s;&(])(?:export\s+|read\s+(?:-\w+\s+)*|for\s+)?([A-Za-z_]\w*)(?==|\s+in\b)|\bread\s+(?:-\w+\s+)*([A-Za-z_]\w*)")
KNOWN = {"HOME", "PATH", "PWD", "USER", "SHELL", "HOSTNAME", "TMPDIR", "OLDPWD", "CI", "RANDOM", "LANG", "TERM"}
BAD = re.compile(r"error|not found|unknown|invalid|no such|denied|fail|cannot|can't|unable|refused|missing|usage:", re.I)
NET = re.compile(r"ENOTFOUND|EAI_AGAIN|name resolution|could not resolve|network is unreachable|bad address", re.I)
D = "/tmp/.docrun"
PRELUDE = ('command -v sudo >/dev/null 2>&1 || sudo() { "$@"; }\n'
           f'[ -f {D}/env ] && . {D}/env\ncd "$(cat {D}/pwd 2>/dev/null || echo /work)" || exit 1\n')
AFTER = f'\n__rc=$?; pwd > {D}/pwd; export -p > {D}/env; exit $__rc\n'


class Stop(Exception):
    pass


def lister():
    path = pathlib.Path(__file__).resolve().parent / "doc_commands.py"
    spec = importlib.util.spec_from_file_location("doc_commands", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read_values(path):
    out = {}
    if not path:
        return out
    for n, line in enumerate(pathlib.Path(path).read_text(encoding="utf-8-sig").splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        name, eq, value = line.strip().rpartition("=") if line.lstrip().startswith("<") else line.strip().partition("=")
        if not eq or not name.strip():
            raise Stop("%s, line %d: write NAME=value" % (path, n))
        value = value.strip().strip("\"'")
        if LIVE_KEY.search(value):
            raise Stop("%s, line %d: that looks like a live key. Use a test key" % (path, n))
        if value:
            out[name.strip().lstrip("$")] = value
    if not out:
        raise Stop("%s holds no value" % path)
    return out


def bare(cmd):
    """The command without single-quoted text and quoted here-documents: a $NAME in there is not a shell variable."""
    cmd = re.sub(r"<<-?\s*(['\"])(\w+)\1.*", "", cmd, flags=re.S)
    return re.sub(r"'[^'\n]*'", "''", cmd)


def prepare(rows, values):
    """[(file, line, command to show, command to run, reason not to run)]"""
    out, known, last = [], set(), None
    for f, line, cmd in rows:
        if f != last:
            known, last = KNOWN | {k for k in values if re.fullmatch(r"[A-Za-z_]\w*", k)}, f
        run = cmd
        for k, v in values.items():
            if not re.fullmatch(r"[A-Za-z_]\w*", k) or HOLE.fullmatch(k):
                run = run.replace(k, v)
        left = run
        for v in values.values():
            left = left.replace(v, "")
        names = {a or b for a, b in SET.findall(bare(cmd))}
        markup = "</" in left or "<<" in left        # a page or a file is written: angle brackets are its text
        holes = [h for h in HOLE.findall(left) if not (markup and h[0] == "<")] + ["$" + v for v in VAR.findall(bare(left)) if v not in known | names]
        why = ""
        if OUTSIDE.search(cmd):
            why = "it would publish or deploy"
        elif holes:
            why = "needs " + ", ".join(dict.fromkeys(holes))
        else:
            known |= names
        out.append((f, line, cmd, run, why))
    return out


def docker(*args, **kw):
    return subprocess.run(["docker", *args], capture_output=True, **kw)


def pack(folder):
    """A tar of a folder without the things that must not leave the machine. (bytes, number of files, names left out)"""
    root, buf, left, n = pathlib.Path(folder), io.BytesIO(), [], 0
    with tarfile.open(fileobj=buf, mode="w") as tar:
        def add(path):
            nonlocal n
            for p in sorted(path.iterdir()):
                if LEAVE_OUT.match(p.name) and not p.name.endswith((".example", ".sample")):
                    left.append(str(p.relative_to(root)))
                elif p.is_dir() and not p.is_symlink():
                    add(p)
                elif p.is_file() and not p.is_symlink():
                    n += 1
                    info = tar.gettarinfo(str(p), arcname=str(p.relative_to(root)))
                    info.uid = info.gid = 0
                    info.uname = info.gname = "root"
                    with open(p, "rb") as fh:
                        tar.addfile(info, fh)
        add(root)
    return buf.getvalue(), n, left


class Box:
    """One throwaway container. It is removed at the end, also after an error."""

    def __init__(self, image, values, network, copy, limit):
        self.name, self.limit, self.ports = "doc-run-" + secrets.token_hex(4), limit, set()
        env = [x for k, v in values.items() if re.fullmatch(r"[A-Za-z_]\w*", k) for x in ("-e", "%s=%s" % (k, v))]
        r = docker("run", "-d", "--rm", "--pull=never", "--name", self.name, "--memory", "1g", "--cpus", "2", "--pids-limit", "512",
                   "--security-opt", "no-new-privileges", *([] if network else ["--network", "none"]), "-w", "/work", "-e", "CI=1",
                   "-e", "DEBIAN_FRONTEND=noninteractive", *env, "--entrypoint", "sh", image, "-c", "mkdir -p %s; sleep 86400" % D)
        if r.returncode:
            raise Stop("the container did not start: " + r.stderr.decode(errors="replace").strip()[-300:])
        try:
            docker("exec", self.name, "mkdir", "-p", D)
            if copy and docker("cp", "-", self.name + ":/work", input=copy).returncode:
                raise Stop("the folder could not be copied into the container")
            self.ports = self.open_ports()
        except BaseException:
            self.close()
            raise

    def open_ports(self):
        text = docker("exec", self.name, "sh", "-c", "cat /proc/net/tcp /proc/net/tcp6 2>/dev/null").stdout.decode()
        rows = [x.split() for x in text.splitlines()]
        return {int(x[1].rpartition(":")[2], 16) for x in rows if len(x) > 3 and x[3] == "0A"}

    def step(self, cmd):
        """(pass | serves | fail, note, output, seconds)"""
        with tempfile.NamedTemporaryFile() as log:
            begin = time.monotonic()
            p = subprocess.Popen(["docker", "exec", self.name, "sh", "-c", "echo $$ > %s/pid\n" % D + PRELUDE + cmd + AFTER],
                                 stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT)
            size = lambda: os.fstat(log.fileno()).st_size

            def read():
                with open(log.name, "rb") as end:  # a second handle: the command goes on writing at its own place
                    end.seek(max(0, size() - TAIL))
                    return end.read(TAIL).decode(errors="replace")
            seen = 0
            while True:
                try:
                    rc = p.wait(timeout=0.2)
                    return "pass" if rc == 0 else "fail", "" if rc == 0 else "exit %d" % rc, read(), time.monotonic() - begin
                except subprocess.TimeoutExpired:
                    pass
                spent = time.monotonic() - begin
                new = self.open_ports() - self.ports if spent > 1 else set()
                seen = seen + 1 if new else 0
                if seen >= 3:
                    self.ports |= new
                    return "serves", "port %s, left running" % ", ".join(map(str, sorted(new))), read(), time.monotonic() - begin
                if size() > MOST or spent > self.limit:
                    docker("exec", self.name, "sh", "-c", "kill -9 $(cat %s/pid)" % D)
                    p.kill()
                    p.wait()
                    if size() > MOST:
                        return "fail", "no end: it wrote more than %d MB" % (MOST // 1_000_000), read(), spent
                    return "fail", "no end after %d seconds. Does it wait for an answer?" % self.limit, read(), spent

    def close(self):
        docker("rm", "-f", self.name)


def clean(text):
    """No terminal codes, no other control codes and no invisible characters. Line breaks go too: use it on one line."""
    text = re.sub(r"\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07\x1b]*(?:\x07|\x1b\\)?)", "", text)
    return "".join(c for c in text if unicodedata.category(c) not in ("Cc", "Cf", "Cs"))


def clean_lines(text):
    return "\n".join(clean(x) for x in text.splitlines())


def visible(text):
    """The text as it is, with every control code and invisible character written out."""
    return "".join(c if c == "\n" or unicodedata.category(c) not in ("Cc", "Cf", "Cs", "Zl", "Zp") else "\\x%02x" % ord(c) for c in text)


def first_error(text, values=()):
    """Values are hidden before the line is cut: a cut through a value would show a part of it."""
    lines = [clean(x).strip() for x in hide(clean_lines(text), values).splitlines()]
    lines = [x for x in lines if x]
    return next((x for x in lines if BAD.search(x)), lines[-1] if lines else "no output")[:160]


def hide(text, values):
    values = dict(values)
    for k, v in sorted(values.items(), key=lambda kv: -len(kv[1])):
        text = text.replace(v, "[%s]" % k.strip("<>")) if len(v) > 3 else text
    return text


def one_line(cmd):
    first, *more = visible(cmd).split("\n")
    return (first[:90] + ("..." if len(first) > 90 else "") + (" (+%d lines)" % len(more) if more else "")).replace("|", "\\|")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+", help="Markdown files or folders")
    ap.add_argument("--image", required=True, help="what your docs ask a new developer to have, for example node:22 or python:3.13")
    ap.add_argument("--values", help="file with NAME=value for placeholders. Test values only")
    ap.add_argument("--copy", metavar="FOLDER", help="put a copy of this folder into /work first")
    ap.add_argument("--success", metavar="TEXT", help="text that shows it works. The clock stops at the first command that prints it")
    ap.add_argument("--seconds", type=int, default=120, help="limit per command (default 120)")
    ap.add_argument("--no-network", action="store_true", help="no network in the container. With --copy that is the default")
    ap.add_argument("--network", action="store_true", help="network also with --copy: then a command can send the copied files away")
    ap.add_argument("--include-untagged", action="store_true")
    ap.add_argument("--yes", action="store_true", help="run it. Without this only the plan is shown")
    a = ap.parse_args(argv)
    if a.network and a.no_network:
        ap.error("--network and --no-network together make no sense")
    network = a.network or not (a.no_network or a.copy)
    a.no_network = not network
    try:
        dc = lister()
        rows = dc.collect(a.paths, a.include_untagged)
        if not rows:
            raise Stop("no command found in %d Markdown file(s). Are the blocks tagged bash or sh?" % len(dc.find_files(a.paths)))
        values = read_values(a.values)
        steps = prepare(rows, values)
        if a.copy and not pathlib.Path(a.copy).is_dir():
            raise Stop("--copy: %s is not a folder" % a.copy)
        copy, count, left = pack(a.copy) if a.copy else (b"", 0, [])
        if a.copy:
            print("Copied into the container: %d files. Left out: %s" % (count, ", ".join(map(visible, left[:12])) + (" and %d more" % (len(left) - 12) if len(left) > 12 else "") or "nothing"))
            if not network:
                print("No network in the container, because of the copy. A step that downloads something needs --network: then a command can also send the copied files away.")
        if not a.yes:
            print("PLAN: %d commands from %d file(s) in %s. Nothing was run.\n" % (len(steps), len({s[0] for s in steps}), a.image))
            for n, (f, line, cmd, _, why) in enumerate(steps, 1):
                print("%3d. %s:%d  %s%s" % (n, visible(f), line, visible(cmd).replace("\n", "\n       "), "   <- NOT RUN: " + visible(why) if why else ""))
            print("\nNetwork: " + ("none." if not network else "the commands reach the internet, your own network and maybe services on this machine. --no-network stops that."))
            print("Read every line of the list. Then add --yes.")
            return 0
        if all(s[4] for s in steps):
            raise Stop("not one command can be run: " + "; ".join(sorted({s[4] for s in steps})))
        try:
            if docker("info", timeout=30).returncode:
                raise Stop("Docker does not answer. Start it, then try again")
        except (FileNotFoundError, subprocess.TimeoutExpired):
            raise Stop("Docker is not there or does not answer. Without it, use doc_commands.py and run the list by hand")
        if docker("image", "inspect", a.image).returncode:
            raise Stop("the image %s is not on this machine. Get it yourself: docker pull %s" % (a.image, a.image))
        return run(steps, a, values, copy)
    except OSError as e:
        print("stopped: cannot open %s" % (e.filename or e), file=sys.stderr)
    except Stop as e:
        print("stopped: %s" % e, file=sys.stderr)
    return 2


def run(steps, a, values, copy):
    print("| # | File:line | Command | Result | Seconds |\n|---|---|---|---|---|")
    tally, box, last, clock, copied, first_ok, failed_before = {"pass": 0, "serves": 0, "fail": 0, "open": 0}, None, None, 0.0, 0, None, False
    try:
        for n, (f, line, cmd, real, why) in enumerate(steps, 1):
            if f != last:
                if box:
                    box.close()
                box, last, failed_before = Box(a.image, values, not a.no_network, copy, a.seconds), f, False
                clock, copied = (clock, copied) if first_ok else (0.0, 0)
            if why:
                tally["open"] += 1
                failed_before = True
                print("| %d | %s:%d | `%s` | NOT RUN: %s | |" % (n, f, line, one_line(cmd), visible(why).replace("|", "\\|")))
                continue
            state, note, out, took = box.step(real)
            tally[state] += 1
            if not first_ok:
                clock, copied = clock + took, copied + 1
            text = state + (": " + note if note else "")
            if state == "fail":
                text = "FAIL: " + (note + ". " if note.startswith("no end") else "") + first_error(out, values)
                text += " (network?)" if NET.search(out) else ""
                text += " (an earlier step did not run or failed)" if failed_before else ""
                failed_before = True
            elif a.success and not first_ok and a.success in out:
                first_ok = (n, clock, copied)
                text += ", first success"
            print("| %d | %s:%d | `%s` | %s | %.1f |" % (n, f, line, one_line(cmd), hide(text, values).replace("|", "\\|"), took), flush=True)
    finally:
        if box:
            box.close()
    ran = tally["pass"] + tally["serves"] + tally["fail"]
    print("\n%d of %d commands ran: %d passed, %d failed. %d not run." % (ran, len(steps), ran - tally["fail"], tally["fail"], tally["open"]))
    if first_ok:
        print("FIRST SUCCESS: command %d, after %.0f seconds of machine time and %d commands to copy." % first_ok)
    elif a.success:
        print('FIRST SUCCESS: never. No command printed "%s".' % a.success)
    print("A person reads and types on top of that. Container removed.")
    return 1 if tally["fail"] or tally["open"] or (a.success and not first_ok) else 0


if __name__ == "__main__":
    sys.exit(main())
