"""Assemble a trusted Godot 4.8 Web release export into an offline HTML page."""

import base64
import gzip
from html import escape
from pathlib import Path
from struct import Struct

_MARKER = "<!--WET_PIXELS_ENGINE-->"
_BOOT = Path(__file__).with_name("screen") / "web_boot.js"
_RELEASE_WASM = "godot.web.template_release.wasm32.nothreads.wasm"
_PWA_CALLBACK = "function _godot_js_pwa_cb(p_update_cb){"
_WASM_HEADER = b"\0asm\x01\0\0\0"
_PACK_HEADER = Struct("<4sIIIIIQQ")
_PACK_ENTRY = Struct("<QQ20x")
_U32 = Struct("<I")


def _read(path: Path) -> bytes:
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"Expected a regular Godot Web payload ({path.name})")
    data = path.read_bytes()
    if not data:
        raise ValueError(f"Empty Godot Web payload ({path.name})")
    return data


def _text(data: bytes, name: str) -> str:
    try:
        source = data.decode("utf-8")
    except UnicodeDecodeError as error:
        raise ValueError(f"Invalid UTF-8 in Godot Web payload ({name})") from error
    if not source.strip() or "\0" in source:
        raise ValueError(f"Invalid text in Godot Web payload ({name})")
    return source


def _script(source: str, name: str) -> str:
    # These sequences can change how HTML locates the end of the script.
    if "</script" in source.lower() or "<!--" in source:
        raise ValueError(f"Unsafe inline script ({name})")
    return f"<script>\n{source}\n</script>"


def _validate_wasm(wasm: bytes) -> None:
    error = "Invalid or incomplete Godot WebAssembly payload (index.wasm)"
    if not wasm.startswith(_WASM_HEADER) or len(wasm) == len(_WASM_HEADER):
        raise ValueError(error)
    # Check section framing for truncated output from the exporter.
    cursor = len(_WASM_HEADER)
    while cursor < len(wasm):
        cursor += 1  # Section ID
        size = 0
        for shift in range(0, 35, 7):
            if cursor == len(wasm):
                raise ValueError(error)
            byte = wasm[cursor]
            cursor += 1
            size |= (byte & 127) << shift
            if byte < 128:
                break
        else:
            raise ValueError(error)
        cursor += size
        if cursor > len(wasm):
            raise ValueError(error)


def _validate_pack(pack: bytes) -> None:
    error = "Invalid or incomplete Godot project pack (index.pck)"
    if len(pack) < 112 or not pack.startswith(b"GDPC"):
        raise ValueError(error)
    _, format_version, major, minor, patch, flags, data_start, directory = _PACK_HEADER.unpack_from(pack)
    if (format_version, major, minor, patch) != (4, 4, 8, 0):
        raise ValueError("Godot 4.8 stable project pack required (index.pck)")
    # Standard standalone v4 packs use offsets relative to the file data base.
    if flags != 2 or not (112 <= data_start <= directory <= len(pack) - _U32.size):
        raise ValueError(error)
    count = _U32.unpack_from(pack, directory)[0]
    cursor = directory + _U32.size
    if not 0 < count <= (len(pack) - cursor) // (_U32.size + _PACK_ENTRY.size):
        raise ValueError(error)
    for _ in range(count):
        if cursor + _U32.size > len(pack):
            raise ValueError(error)
        path_size = _U32.unpack_from(pack, cursor)[0]
        cursor += _U32.size + path_size
        if not path_size or cursor + _PACK_ENTRY.size > len(pack):
            raise ValueError(error)
        offset, size = _PACK_ENTRY.unpack_from(pack, cursor)
        if data_start + offset + size > directory:
            raise ValueError(error)
        cursor += _PACK_ENTRY.size
    if cursor != len(pack):
        raise ValueError(error)


def _worklet(path: Path, processor: str) -> bytes:
    data = _read(path)
    if f"registerProcessor('{processor}'," not in _text(data, path.name):
        raise ValueError(f"Missing Godot audio processor ({path.name})")
    return data


def _payload(element_id: str, data: bytes) -> str:
    encoded = base64.b64encode(data).decode("ascii")
    return f'<script type="application/octet-stream" id="{element_id}">{encoded}</script>'


def assemble(export_dir: Path, shell: str) -> str:
    """Inline the scratch export and its runtime notices at the shell's engine marker."""
    if shell.count(_MARKER) != 1:
        raise ValueError(f"The Web shell needs one {_MARKER} marker")

    engine_path = export_dir / "index.js"
    engine = _text(_read(engine_path), engine_path.name)
    if _RELEASE_WASM not in engine or engine.count(_PWA_CALLBACK) != 1:
        raise ValueError("The standard Godot 4.8 Web release template with threads disabled is required")
    # Chromium rejects even registration lookups when this page is opened as a file.
    engine = engine.replace(_PWA_CALLBACK, _PWA_CALLBACK + 'if(location.protocol==="file:")return;')
    engine_script = _script(engine, engine_path.name)

    wasm = _read(export_dir / "index.wasm")
    _validate_wasm(wasm)
    pack = _read(export_dir / "index.pck")
    _validate_pack(pack)
    audio = _worklet(export_dir / "index.audio.worklet.js", "godot-processor")
    position = _worklet(
        export_dir / "index.audio.position.worklet.js", "godot-position-reporting-processor"
    )
    notices_path = export_dir / "notices.txt"
    notices = _text(_read(notices_path), notices_path.name)
    if notices.partition("\n")[0].split()[:3] != ["Godot", "Engine", "4.8-stable"]:
        raise ValueError("Godot 4.8 stable runtime notices required (notices.txt)")
    if "Permission is hereby granted" not in notices:
        raise ValueError("Missing Godot runtime license (notices.txt)")
    notice_text = escape(notices, quote=False).replace("\r", "&#13;")
    boot_script = _script(_text(_read(_BOOT), _BOOT.name), _BOOT.name)

    parts = (
        f'<template id="wet-pixels-notices">{notice_text}</template>',
        _payload("wet-pixels-wasm", gzip.compress(wasm, mtime=0)),
        _payload("wet-pixels-pack", gzip.compress(pack, mtime=0)),
        _payload("wet-pixels-audio", audio),
        _payload("wet-pixels-audio-position", position),
        engine_script,
        boot_script,
    )
    return shell.replace(_MARKER, "\n".join(parts))
