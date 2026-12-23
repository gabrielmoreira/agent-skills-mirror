#!/usr/bin/env python3
"""Package a voice-clone-forge CLI/TUI bundle into a clean, portable .zip archive.

Copies voice_cli_template.py (patched with chosen defaults), sanitizes ref_catalog.json
to relative filenames only, copies reference WAVs and optional sample MP3s, generates
README.md and requirements.txt, scans for leaked home paths, and writes a .zip.
"""
from __future__ import annotations

import argparse
import getpass
import json
import re
import shutil
import stat
import subprocess
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
TEMPLATE_PATH = SCRIPT_DIR / "voice_cli_template.py"


def detect_lang_simple(text: str) -> str:
    if re.search(r"[\u3040-\u309f\u30a0-\u30ff]", text):
        return "ja"
    if re.search(r"[\uac00-\ud7af]", text):
        return "ko"
    if re.search(r"[\u4e00-\u9fff]", text):
        return "zh"
    return "en"


def sanitize_catalog(refs_dir: Path, dst_refs_dir: Path, default_ref: str) -> tuple[list[dict], str]:
    cat_path = refs_dir / "ref_catalog.json"
    if not cat_path.is_file():
        raise SystemExit(f"找不到 {cat_path}")
    raw = json.loads(cat_path.read_text(encoding="utf-8"))
    items = raw.get("refs") or raw.get("clips") or []
    if isinstance(items, dict):
        items = [dict(v, ref_id=k) for k, v in items.items()]

    clean_refs: list[dict] = []
    for it in items:
        rid = str(it.get("ref_id") or it.get("id") or "").strip()
        if not rid:
            continue
        raw_wav = it.get("file") or it.get("wav_path") or it.get("path") or f"{rid}.wav"
        src_wav = Path(raw_wav)
        if not src_wav.is_file():
            src_wav = refs_dir / src_wav.name
        if not src_wav.is_file():
            raise SystemExit(f"缺少参考音频文件：{src_wav}")
        dst_name = src_wav.name
        shutil.copy2(src_wav, dst_refs_dir / dst_name)
        transcript = str(it.get("transcript_ja") or it.get("transcript") or it.get("text") or "").strip()
        ac = it.get("acoustics") or {}
        clean_refs.append({
            "ref_id": rid,
            "file": dst_name,
            "language": it.get("language") or detect_lang_simple(transcript),
            "transcript": transcript,
            "duration_s": round(float(it.get("duration_s") or ac.get("duration_s") or 0.0), 2),
            "estimated_snr_db": round(float(it.get("estimated_snr_db") or ac.get("estimated_snr_db") or 0.0), 1),
            "tone_tags": it.get("tone_tags") or [],
        })

    if not clean_refs:
        raise SystemExit("ref_catalog.json 中没有可用的参考音频。")
    chosen = default_ref or str(
        raw.get("default_ref_id")
        or (raw.get("recommendations") or {}).get("default_baseline_ref")
        or clean_refs[0]["ref_id"]
    )
    if chosen not in {r["ref_id"] for r in clean_refs}:
        raise SystemExit(f"指定的默认参考 {chosen} 不在目录中。")
    return clean_refs, chosen


def patch_template(code: str, name: str, default_ref: str, quant: str, deess: bool, zh_anchor: str, cfg: float) -> str:
    repls = {
        'PROGRAM_NAME = "voicesay"': f'PROGRAM_NAME = {name!r}',
        'DEFAULT_REF_ID = ""': f'DEFAULT_REF_ID = {default_ref!r}',
        'DEFAULT_QUANT = "bf16"': f'DEFAULT_QUANT = {quant!r}',
        "DEFAULT_DEESS = False": f"DEFAULT_DEESS = {bool(deess)!r}",
        'DEFAULT_ZH_ANCHOR = "always"': f'DEFAULT_ZH_ANCHOR = {zh_anchor!r}',
        "DEFAULT_CFG = 2.0": f"DEFAULT_CFG = {float(cfg)!r}",
    }
    for old, new in repls.items():
        if old not in code:
            raise RuntimeError(f"模板缺少预期常量：{old}")
        code = code.replace(old, new, 1)
    return code


def build_readme(name: str, quant: str, n_refs: int, sample_names: list[str], attribution: str) -> str:
    samples_line = f"- `samples/`：{len(sample_names)} 段示例音频（{', '.join(sample_names)}）\n" if sample_names else ""
    attr_note = attribution or "如参考音频来自第三方创作者，请仅用于个人学习与离线体验，勿公开发布或用于商业用途。"
    return f"""# {name}（本地端侧语音合成工具包）

基于 Apple Silicon Mac + `mlx-audio` + `Ming-3.0-tts-tiny (7.9B)` 的本地命令行与交互式 TUI 语音合成工具，支持任意长度多语言文本、参考音频试听与切换、附加生成提示词、情感与语速调节，以及生成后立即播放。

## 目录内容

- `{name}`：可直接运行的命令行 / TUI 脚本（无硬编码本机路径）
- `requirements.txt`：Python 依赖列表
- `refs/`：{n_refs} 段预整理好的参考音频（`.wav`）与 `ref_catalog.json`
{samples_line}
## 使用与版权提示

{attr_note} 如需替换为自己的参考音频，直接传入 `--ref your.wav --ref-text "对应文本"` 即可。

## 运行环境要求

- Apple Silicon Mac（M1/M2/M3/M4）
  - `bf16`（约 17 GB）：建议 32 GB 及以上统一内存
  - `8bit`（约 9.9 GB）：建议 24 GB 及以上统一内存
  - `4bit`（约 6.2 GB）：建议 16 GB 及以上统一内存
- Python 3.10–3.12（推荐 3.12）
- `ffmpeg`（导出 `.mp3`/`.m4a` 或使用 `--speed-factor` 连续变速时需要）

## 安装步骤

```bash
cd {name}-bundle
uv venv .venv --python 3.12
source .venv/bin/activate
uv pip install -r requirements.txt
brew install ffmpeg  # 可选
```

## 快速开始

首次运行若本机没有模型权重，会自动从 Hugging Face 下载对应精度（默认 `{quant}`）；也可以把权重放到 `./models/` 或用 `--model` 指定路径。

```bash
# 启动交互式 TUI（选参考、Space 试听、调提示词/情感/语速并生成播放）
./{name} --tui

# 直接输入台词并立即播放
./{name} -p "你好呀，今天也辛苦啦。"

# 使用附加提示词、情感与语速
./{name} -p --emotion 高兴 --speed 慢速 --prompt "轻声带笑，语气温柔" "真开心见到你。"

# 从文件或管道输入任意长度文章
./{name} -f script.txt -o long.mp3 -p

# 查看全部内置参考音频
./{name} --list-refs
```
"""


def scan_for_leaks(bundle_dir: Path) -> list[str]:
    user = getpass.getuser()
    patterns = [
        re.compile(rf"/Users/{re.escape(user)}\b"),
        re.compile(rf"/home/{re.escape(user)}\b"),
        re.compile(r"\.eval-hillclimb"),
        re.compile(r"\b10\.\d+\.\d+\.\d+\b"),
        re.compile(r"\b192\.168\.\d+\.\d+\b"),
    ]
    hits: list[str] = []
    for p in bundle_dir.rglob("*"):
        if not p.is_file() or p.suffix.lower() in (".wav", ".mp3", ".m4a", ".flac", ".ogg", ".zip"):
            continue
        txt = p.read_text(encoding="utf-8", errors="ignore")
        for pat in patterns:
            if pat.search(txt):
                hits.append(f"{p.relative_to(bundle_dir)} matched {pat.pattern}")
    return hits


def main() -> int:
    ap = argparse.ArgumentParser(description="打包可移植的 voice-clone-forge CLI/TUI 工具。")
    ap.add_argument("--name", required=True, help="生成的 CLI 名称（例如 myvoice）。")
    ap.add_argument("--refs-dir", required=True, help="包含 ref_catalog.json 与参考 WAV 的目录。")
    ap.add_argument("--default-ref", default="", help="默认参考 ID。")
    ap.add_argument("--quant", default="bf16", choices=("bf16", "8bit", "4bit"))
    ap.add_argument("--deess", action="store_true", help="默认开启 6-10 kHz 共振抑制。")
    ap.add_argument("--zh-anchor", default="always", choices=("always", "auto", "never"))
    ap.add_argument("--cfg", type=float, default=2.0, help="默认 flow-matching cfg_scale（例如 1.75 或 2.0）。")
    ap.add_argument("--samples", nargs="*", default=[], help="可选示例音频路径列表（支持 src:dst_name 格式）。")
    ap.add_argument("--attribution", default="", help="自定义版权/来源提示。")
    ap.add_argument("--out-dir", required=True, help="输出解压目录（同级会生成 <out-dir>.zip）。")
    args = ap.parse_args()

    out_dir = Path(args.out_dir).expanduser().resolve()
    zip_path = out_dir.parent / f"{out_dir.name}.zip"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    (out_dir / "refs").mkdir(parents=True)

    clean_refs, chosen_ref = sanitize_catalog(Path(args.refs_dir).expanduser().resolve(), out_dir / "refs", args.default_ref)
    (out_dir / "refs" / "ref_catalog.json").write_text(
        json.dumps({"default_ref_id": chosen_ref, "refs": clean_refs}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    sample_names: list[str] = []
    if args.samples:
        (out_dir / "samples").mkdir(parents=True)
        for spec in args.samples:
            if ":" in spec and not Path(spec).is_file():
                src_s, dst_name = spec.split(":", 1)
            else:
                src_s, dst_name = spec, Path(spec).name
            sp = Path(src_s).expanduser().resolve()
            if sp.is_file():
                shutil.copy2(sp, out_dir / "samples" / dst_name)
                sample_names.append(dst_name)

    code = patch_template(
        TEMPLATE_PATH.read_text(encoding="utf-8"),
        args.name,
        chosen_ref,
        args.quant,
        args.deess,
        args.zh_anchor,
        args.cfg,
    )
    cli_path = out_dir / args.name
    cli_path.write_text(code, encoding="utf-8")
    cli_path.chmod(cli_path.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)

    (out_dir / "requirements.txt").write_text(
        "mlx>=0.32.5\nmlx-audio>=0.6.11\nnumpy>=1.26.0\nsoundfile>=0.12.1\nrich>=13.0.0\n",
        encoding="utf-8",
    )
    (out_dir / "README.md").write_text(
        build_readme(args.name, args.quant, len(clean_refs), sample_names, args.attribution),
        encoding="utf-8",
    )

    leaks = scan_for_leaks(out_dir)
    if leaks:
        raise SystemExit("检测到敏感/本机路径泄露，已中止打包：\n  " + "\n  ".join(leaks))

    if zip_path.exists():
        zip_path.unlink()
    subprocess.run(
        ["zip", "-r", "-q", str(zip_path), out_dir.name, "-x", "*.DS_Store", "*__pycache__*"],
        cwd=str(out_dir.parent),
        check=True,
    )
    print(f"OK: {out_dir}")
    print(f"ZIP: {zip_path} ({zip_path.stat().st_size / (1024 * 1024):.2f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
