#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Generate images with Nano Banana 3 through the EvoLink API (standard library + curl).

Single image:
  nb3_generate.py one --prompt "..." --out hero.png [--ref src.png] [--background opaque]
Batch (prompts.json, at most 3 calls in flight, fail fast on 429/503):
  nb3_generate.py batch --jobs <task_dir>/prompts.json

prompts.json: {"ratio": "9:16", "size": "2K", "layers": [
  {"id": "L1", "out": "layers/L1.png", "background": "opaque", "ref": "hero.png", "prompt": "..."}, ...]}
Relative paths resolve against the folder that holds prompts.json.

Key: EVOLINK_API_KEY (or EVOLINK_AI_API) in the environment, or --env-file <path>.
Every call appends {task_id, seconds, usage, prompt} to evolink-tasks.jsonl in the task folder.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

API_BASE = os.environ.get("EVOLINK_API_BASE", "https://api.evolink.ai")
FILES_BASE = os.environ.get("EVOLINK_FILES_BASE", "https://files-api.evolink.ai")
DEFAULT_MODEL = os.environ.get("EVOLINK_IMAGE_MODEL", "gemini-nano-banana-3")
UA = "nano-banana-25d-poster/1.0"
MAX_CONCURRENT = 3
TASK_TIMEOUT_S = 900
POLL_S = 4
BACKGROUNDS = {"auto", "opaque", "transparent"}
THINKING = {"minimal": "min", "medium": "medium", "high": "high"}


class QuotaError(RuntimeError):
    """HTTP 429 / 503: stop launching further calls."""


def load_env_file(path: str) -> None:
    for line in Path(path).expanduser().read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def api_key() -> str:
    key = os.environ.get("EVOLINK_API_KEY") or os.environ.get("EVOLINK_AI_API")
    if not key or not key.strip():
        sys.exit(
            "Missing EVOLINK_API_KEY. Set it locally or pass --env-file <file>. Never paste it in chat.\n"
            "Create a key: https://evolink.ai/dashboard/keys?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-relighting_key\n"
            "Or connect EvoLink MCP in your agent and use --mcp-plan: https://evolink.ai/mcp?utm_source=github&utm_medium=skill&utm_campaign=awesome-nano-banana-3-prompt-library&utm_content=nano-banana-relighting_mcp"
        )
    return key


def http_json(method: str, url: str, key: str, body: dict | None = None) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": f"Bearer {key}", "User-Agent": UA,
        **({"Content-Type": "application/json"} if data else {}),
    })
    try:
        with urllib.request.urlopen(req, timeout=300) as res:
            return json.loads(res.read().decode())
    except urllib.error.HTTPError as e:
        text = e.read().decode(errors="replace")[:300]
        if e.code in (429, 503):
            raise QuotaError(f"HTTP {e.code} {method} {url}: {text}") from None
        raise RuntimeError(f"HTTP {e.code} {method} {url}: {text}") from None


def upload(path: Path, key: str) -> str:
    # files-api sits behind Cloudflare, which rejects some non-curl clients.
    mime = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}.get(path.suffix.lower(), "image/png")
    out = subprocess.run(
        ["curl", "-sS", "-m", "300", "-H", f"Authorization: Bearer {key}",
         "-F", f"file=@{path.resolve()};type={mime}", f"{FILES_BASE}/api/v1/files/upload/stream"],
        capture_output=True, text=True, check=False,
    ).stdout
    try:
        payload = json.loads(out)
    except json.JSONDecodeError:
        raise RuntimeError(f"Reference upload failed for {path}: {out[:300]}") from None
    data = payload.get("data") or payload
    url = data.get("file_url") or data.get("download_url")
    if not url:
        raise RuntimeError(f"Reference upload failed for {path}: {out[:300]}")
    return url


def download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(["curl", "-sSL", "-m", "300", "-o", str(dest), url], check=False)
    if r.returncode != 0 or not dest.exists() or dest.stat().st_size == 0:
        raise RuntimeError(f"Download failed: {url}")


def image_info(path: Path) -> str:
    try:
        from PIL import Image  # optional, only for the log line
        with Image.open(path) as im:
            return f"{im.size[0]}x{im.size[1]}, mode={im.mode}"
    except Exception:
        return f"{path.stat().st_size // 1024} KB"


def generate(prompt: str, out: Path, refs: list[Path], *, ratio: str, size: str,
             background: str, thinking: str, ledger: Path, label: str = "", mcp_plan: bool = False) -> Path:
    if background not in BACKGROUNDS:
        raise ValueError(f"background must be one of {sorted(BACKGROUNDS)}")
    body = {
        "model": DEFAULT_MODEL, "prompt": prompt, "size": ratio, "quality": size,
        "background": background, "model_params": {"thinking_level": THINKING[thinking]},
    }
    if mcp_plan:
        if not out.exists():
            print(json.dumps(dict(model=body.pop("model"), input=body, refs=list(map(str, refs)),
                                  out=str(out), ledger=str(ledger)), ensure_ascii=False))
        return out
    key = api_key()
    started = time.time()
    if refs:
        body["image_urls"] = [upload(r, key) for r in refs]
    created = http_json("POST", f"{API_BASE}/v1/images/generations", key, body)
    task_id = created["id"]
    print(f"[{label or out.name}] submitted {task_id} ({size}, {ratio}, background={background})", flush=True)
    deadline = time.time() + TASK_TIMEOUT_S
    while True:
        task = http_json("GET", f"{API_BASE}/v1/tasks/{task_id}", key)
        status = task.get("status")
        if status in ("completed", "succeeded", "success"):
            break
        if status in ("failed", "cancelled", "canceled"):
            raise RuntimeError(f"Task {task_id} {status}: {json.dumps(task.get('error'))[:300]}")
        if time.time() > deadline:
            raise RuntimeError(f"Task {task_id} still {status} after {TASK_TIMEOUT_S}s")
        time.sleep(POLL_S)
    results = task.get("results") or []
    if not results:
        raise RuntimeError(f"Task {task_id} completed with no image URL")
    download(results[0], out)
    usage = task.get("usage")
    ledger.parent.mkdir(parents=True, exist_ok=True)
    with ledger.open("a", encoding="utf-8") as f:
        f.write(json.dumps({
            "at": time.strftime("%Y-%m-%dT%H:%M:%S"), "out": str(out), "task_id": task_id,
            "model": DEFAULT_MODEL, "quality": size, "size": ratio, "background": background,
            "refs": len(refs), "seconds": round(time.time() - started), "usage": usage, "prompt": prompt,
        }, ensure_ascii=False) + "\n")
    usd = ((usage or {}).get("cost") or {}).get("usd")
    print(f"[{label or out.name}] saved {out} ({image_info(out)}), {round(time.time() - started)}s"
          + (f", ${usd}" if usd is not None else ""), flush=True)
    return out


def run_batch(jobs_path: Path, thinking: str, mcp_plan: bool = False) -> int:
    spec = json.loads(jobs_path.read_text(encoding="utf-8"))
    root = jobs_path.parent
    ratio, size = spec.get("ratio", "9:16"), spec.get("size", "2K")
    ledger = root / "evolink-tasks.jsonl"
    layers = spec["layers"]
    pending = [j for j in layers if not (root / j["out"]).exists()]
    skipped = [j["id"] for j in layers if j not in pending]
    if skipped and not mcp_plan:
        print(f"skip (already on disk): {', '.join(skipped)}")
    failed: list[str] = []
    quota_hit = False
    # Batches of at most 3: the next batch starts only after the current one finishes.
    for i in range(0, len(pending), MAX_CONCURRENT):
        if quota_hit:
            failed += [j["id"] for j in pending[i:]]
            break
        batch = pending[i:i + MAX_CONCURRENT]
        with ThreadPoolExecutor(max_workers=1 if mcp_plan else MAX_CONCURRENT) as pool:
            futs = {
                j["id"]: pool.submit(
                    generate, j["prompt"], root / j["out"],
                    [root / r for r in ([j["ref"]] if isinstance(j.get("ref"), str) else j.get("ref", []))],
                    ratio=j.get("ratio", ratio), size=j.get("size", size),
                    background=j.get("background", "transparent"), thinking=thinking,
                    ledger=ledger, label=j["id"], mcp_plan=mcp_plan,
                )
                for j in batch
            }
            for jid, fut in futs.items():
                try:
                    fut.result()
                except QuotaError as e:
                    quota_hit = True
                    failed.append(jid)
                    print(f"[{jid}] QUOTA: {e}", file=sys.stderr)
                except Exception as e:  # noqa: BLE001
                    failed.append(jid)
                    print(f"[{jid}] FAILED: {e}", file=sys.stderr)
    if failed:
        print(f"\nNot generated: {', '.join(failed)}. Re-run the same command to retry only those"
              + (" (quota/capacity limit hit; wait before retrying)." if quota_hit else "."), file=sys.stderr)
        return 1
    if not mcp_plan:
        print("all layers generated")
    return 0


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--mcp-plan", action="store_true",
                    help="Print offline agent requests as JSON Lines without uploading or generating")
    ap.add_argument("--env-file", help="Read EVOLINK_API_KEY / EVOLINK_AI_API from this file")
    ap.add_argument("--thinking", default="medium", choices=sorted(THINKING))
    sub = ap.add_subparsers(dest="cmd", required=True)
    one = sub.add_parser("one", help="generate a single image")
    one.add_argument("--prompt", required=True)
    one.add_argument("--out", required=True)
    one.add_argument("--ref", action="append", default=[])
    one.add_argument("--ratio", default="9:16")
    one.add_argument("--size", default="2K", choices=["1K", "2K", "4K"])
    one.add_argument("--background", default="opaque", choices=sorted(BACKGROUNDS))
    one.add_argument("--ledger", help="cost ledger path (default: evolink-tasks.jsonl next to --out)")
    b = sub.add_parser("batch", help="generate every layer in prompts.json")
    b.add_argument("--jobs", required=True)
    args = ap.parse_args()
    if not args.mcp_plan:
        if args.env_file:
            load_env_file(args.env_file)
        api_key()
    if args.cmd == "one":
        out = Path(args.out)
        generate(args.prompt, out, [Path(r) for r in args.ref], ratio=args.ratio, size=args.size,
                 background=args.background, thinking=args.thinking,
                 mcp_plan=args.mcp_plan, ledger=Path(args.ledger) if args.ledger else out.resolve().parent / "evolink-tasks.jsonl")
    else:
        sys.exit(run_batch(Path(args.jobs).resolve(), args.thinking, args.mcp_plan))


if __name__ == "__main__":
    main()
