#!/usr/bin/env python3
"""Screen one accessible STL against the maker's confirmed workshop settings."""

import argparse
import json
import shutil
import tempfile
from pathlib import Path

import bambu_cad_preview
import bambu_printers


def material_key(name):
    key = "-".join(str(name).lower().split())
    return {"pla-basic": "pla", "support-for-pla": "support-pla", "tpu-for-ams": "tpu-ams"}.get(key, key)


def matches_brief(path, printer, material):
    data = json.loads(path.read_text(encoding="utf-8"))
    target = data["target"]
    return (
        data["schema_version"] == 1
        and target["key"] == printer.key
        and target["name"] == printer.name
        and target["bed_mm"] == list(printer.bed_mm)
        and target["requested_nozzle_mm"] in (None, printer.nozzle_mm)
        and (data["material"] is None or material_key(data["material"]) == material)
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--input", required=True, type=Path, help="Local STL attachment")
    parser.add_argument("--confirm-mm", required=True, action="store_true",
                        help="Only after the maker confirms one STL unit equals one millimetre")
    parser.add_argument("--printer", required=True, choices=sorted(bambu_printers.PRINTERS))
    parser.add_argument("--nozzle", required=True, type=float, help="Confirmed nozzle diameter in mm")
    parser.add_argument("--material", required=True, type=material_key, choices=sorted(bambu_cad_preview.MATERIAL_SHRINK_FACTOR))
    parser.add_argument("--brief", type=Path, help="Cross-check a reviewed Panda brief.json when supplied")
    args = parser.parse_args()
    try:
        printer = bambu_printers.get_printer(args.printer, args.nozzle)
        if args.brief and not matches_brief(args.brief, printer, args.material):
            parser.error("Settings disagree with the brief. Confirm the target and refresh the brief.")
    except (OSError, ValueError, TypeError, KeyError):
        parser.error("Check the nozzle and supply a readable, reviewed Panda brief.json.")

    fallback = "Download or re-export a single part locally as STL, verify millimetres and attach the file."
    if args.input.suffix.lower() != ".stl" or not args.input.is_file():
        parser.error(fallback)
    try:
        # Keep names out of findings and the preview's private receipt away from attachments.
        with tempfile.TemporaryDirectory() as scratch:
            model = Path(scratch) / "part.stl"
            shutil.copyfile(args.input, model)
            receipt = bambu_cad_preview.inspect_cad(
                model, printer=printer.key, nozzle_mm=args.nozzle, material=args.material, render_png=False,
            )
        summary = receipt["plate_summary"]
        if not summary["total_triangles"] or min(summary["size_mm"]) <= 0:
            parser.error(fallback)
        report = {key: receipt[key] for key in (
            "input_sha256", "printer", "bed_mm", "all_nozzle_reach_mm", "nozzle_mm", "material", "verdict", "findings",
        )}
        report["size_mm"] = summary["size_mm"]
        print(json.dumps(report, allow_nan=False))
    except (OSError, ValueError, ArithmeticError):
        parser.error(fallback)
    return 1 if receipt["verdict"] == "BLOCKED" else 0


if __name__ == "__main__":
    raise SystemExit(main())
