"""Light sprites on a pixel-locked 3D stage. Draw, inspect and revise the source art locally."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
from . import __version__, Drawing, retouch, review, files
from .vault import read_json, write_json


def _source(parser):
    parser.add_argument("source", type=Path, help="Drawing directory, static PNG or layered ORA")


def _out(parser, optional=False):
    parser.add_argument("-o", "--out", type=Path, required=not optional, help="New output path")


def _actions(parser):
    parser.add_argument("sources", nargs="+", type=Path)
    parser.add_argument("--columns", type=int)
    parser.add_argument(
        "--palette", type=Path, help="Include an adjustable palette strip, from PNG or JSON"
    )


def _fix_commands(parser):
    actions = parser.add_subparsers(dest="fix_action", required=True)
    for action, description in (
        ("pose", "Export one full-size PNG to edit"),
        ("propose", "Trace the edited pixels back to source layers and preview their reach"),
    ):
        cmd = actions.add_parser(action, help=description)
        _source(cmd)
        cmd.add_argument("--clusters", type=Path, help="Wind tracks. Omit for existing drawn cels")
        cmd.add_argument("--pose", type=int, required=True, help="Zero-based pose or drawn cel")
        cmd.add_argument("--fixes", type=Path, help="Include the active corrections from this file")
        if action == "propose":
            cmd.add_argument("--edited", type=Path, required=True)
        _out(cmd)
    cmd = actions.add_parser("accept", help="Append a reviewed proposal to a ledger")
    cmd.add_argument("proposal", type=Path)
    cmd.add_argument("--into", type=Path, required=True)
    cmd.add_argument("--scope", action="append", default=[], metavar="LINE=SCOPE")
    cmd.add_argument("--note", default="")
    cmd = actions.add_parser("list", help="Show corrections and their history")
    cmd.add_argument("ledger", type=Path)
    cmd = actions.add_parser("revert", help="Undo one correction or a batch, keeping the history")
    cmd.add_argument("ledger", type=Path)
    cmd.add_argument("target", nargs="?")
    cmd.add_argument("--batch")
    cmd = actions.add_parser("review", help="Compare new source, suggested site and recorded site")
    _source(cmd)
    cmd.add_argument("--clusters", type=Path, help="Wind tracks. Omit for existing drawn cels")
    cmd.add_argument("--fixes", type=Path, required=True)
    _out(cmd)
    cmd = actions.add_parser("migrate", help="Convert a retouch record on a baked bank to corrections")
    cmd.add_argument("record", type=Path)
    for key in ("bank", "source", "clusters"):
        cmd.add_argument("--" + key, type=Path, required=True)
    _out(cmd)


def _stage_input(stage, *, plan=False):
    help_text = "Local PNG, ZIP or drawing directory"
    stage.add_argument("source", type=Path, help=help_text if plan else help_text + ", or saved plan.json")
    stage.add_argument("--member", help="Select a PNG by its catalog id")
    stage.add_argument("--timing", help="Aseprite timing path or member id")
    stage.add_argument("--cell", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"))
    stage.add_argument("--ms", type=int, help="Milliseconds per cel (default 100)")
    stage.add_argument("--count", type=int, help="Use only the first N cels")
    stage.add_argument("--pivot", nargs=2, type=int, metavar=("X", "Y"))
    stage.add_argument(
        "--size", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"), help="Native viewport in pixels"
    )
    stage.add_argument("--hour", type=float, help="Local time from 0 to 24")


def parser():
    app = argparse.ArgumentParser(prog="pixel", description=__doc__)
    app.add_argument("--version", action="version", version=f"Wet Pixels {__version__}")
    commands = app.add_subparsers(dest="action", required=True, metavar="COMMAND")
    add = commands.add_parser
    check = add("doctor", help="Check Python, Pillow, bundled files and optional Godot 4.8 availability")
    check.add_argument("--project", type=Path, help="Also check the installed add-on in this game")
    check.add_argument("--bin", dest="executable", help="Check this Godot binary")
    check.add_argument("--require-godot", action="store_true", help="Require Godot 4.8 stable")
    check.add_argument(
        "--require-web", action="store_true", help="Require Godot and the 4.8.stable Web template"
    )
    check.add_argument("--json", action="store_true", help="Return the machine-readable report")
    scan = add("catalog", help="Index local PNGs, sidecars and license files in a folder or ZIP")
    scan.add_argument("source", type=Path)
    _out(scan, True)
    plan = add("plan", help="Make an editable lighting plan and find matching Aseprite timing")
    _stage_input(plan, plan=True)
    plan.add_argument("--name", default="actor", help="Actor id for use in your game")
    plan.add_argument(
        "--cycle", action="store_true", help="Include 24 seconds of daylight and weather changes"
    )
    plan.add_argument(
        "--interaction", action="store_true", help="Enable steps and sweeps on the ground around the actor"
    )
    _out(plan)
    wind = add("wind", help="Draw editable wind poses for a tied strip or rooted layers")
    wind.add_argument("source", type=Path, help="PNG, OpenRaster stack or one-cel drawing")
    wind.add_argument("--clusters", type=Path, help="JSON with whole-layer tracks for signed wind poses")
    wind.add_argument(
        "--groups", type=int, help="Tied strip strengths from hanging to extended (2-64, default 9)"
    )
    wind.add_argument("--phases", type=int, help="Tied strip cels per strength (1-64, default 8)")
    wind.add_argument("--ms", type=int, help="Hold per cel in milliseconds (strip 80, clusters 100)")
    _out(wind)
    vfx = add(
        "vfx",
        help="List or render Sprite Fusion pixel effects",
        usage="pixel vfx list [--json] | pixel vfx KIND -o PATH [options]",
    )
    vfx.add_argument(
        "kind", metavar="KIND", help="Effect slug, or 'list' for available effects and variants"
    )
    vfx.add_argument("--json", action="store_true", help="Print the effect catalog as JSON with 'list'")
    vfx.add_argument(
        "-o",
        "--out",
        type=Path,
        metavar="PATH",
        help="New drawing directory or .png, .apng, .gif or .webp file",
    )
    vfx.add_argument("--variant", help="Named mode from the effect catalog")
    vfx.add_argument("--sprite", type=Path, help="Local PNG artwork for a custom pickup")
    vfx.add_argument("--on", type=Path, help="Wrap an existing drawing or PNG in editable effect layers")
    vfx.add_argument("--socket", help="Follow this socket on every cel of --on")
    vfx.add_argument("--padding", type=int, help="Extra pixels on each side of --on")
    vfx.add_argument(
        "--offset", nargs=2, type=int, metavar=("DX", "DY"), help="Nudge the registered origin"
    )
    vfx.add_argument(
        "--size", nargs=2, type=int, metavar=("W", "H"), help="Native canvas (default 192 × 128)"
    )
    vfx.add_argument("--at", nargs=2, type=int, metavar=("X", "Y"), help="Origin in native pixels")
    vfx.add_argument("--lift", type=int, help="Height above the origin in native pixels")
    vfx.add_argument(
        "--to", nargs=2, type=int, metavar=("DX", "DY"), help="Pixel offset for a beam, bolt, arc or pickup"
    )
    vfx.add_argument("--seed", type=int, help="Repeatable random seed")
    vfx.add_argument("--duration-ms", type=int, help="Effect duration in milliseconds")
    vfx.add_argument("--fps", type=int, help="Animation samples per second")
    vfx.add_argument("--scale", type=float, help="Effect size multiplier")
    vfx.add_argument("--intensity", type=float, help="Effect intensity multiplier")
    vfx.add_argument(
        "--palette", nargs=5, metavar="#RRGGBB", help="Five quoted hex colours, darkest to brightest"
    )
    vfx.add_argument("--angle", type=float, metavar="DEGREES", help="Rotation in degrees")
    vfx.add_argument("--flip", action="store_true", default=None, help="Mirror the effect horizontally")
    vfx.add_argument("--wind", type=float, help="Signed wind strength")
    vfx.add_argument("--at-ms", type=int, help="Time in milliseconds for a .png snapshot")
    audit = add("reveal", help="Find small gaps exposed by a layered motion track")
    _source(audit)
    audit.add_argument("--clusters", type=Path, required=True, help="Local motion JSON")
    audit.add_argument("--size", type=int, default=2, help="Largest enclosed region in pixels")
    audit.add_argument("--budget", type=int, help="Fail when the number of candidate regions exceeds this")
    audit.add_argument("--json", type=Path, help="New report file, default is standard output")
    _out(audit, True)
    _fix_commands(add("fix", help="Review and apply pose edits by ink identity"))
    ramps = add("ramps", help="Propose shade ramps from neighboring inks for review")
    _source(ramps)
    ramps.add_argument("--proof", type=Path, help="New PNG with the proposed shade ramps")
    _out(ramps)
    refine = add("refine", help="Re-ink a PNG or editable drawing at double resolution")
    refine.add_argument("source", type=Path, help="Static PNG or editable drawing directory")
    refine.add_argument("--ramps", type=Path, required=True, help="Artist-authored RGB ramp table in JSON")
    refine.add_argument(
        "--cell", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"), help="Native cel size in a PNG sheet"
    )
    refine.add_argument("--allow-unlisted", action="store_true", help="Keep unlisted inks flat and fixed")
    refine.add_argument("--no-detail", dest="detail", action="store_false", help="Skip quadrant shading")
    refine.add_argument("--no-thin", dest="thin", action="store_false", help="Skip contour insets")
    refine.add_argument(
        "--no-diagonals", dest="diagonals", action="store_false", help="Skip corner adjustments"
    )
    _out(refine)
    values = add("values", help="Check visible contrast across times of day and weather")
    values.add_argument("plan", type=Path)
    values.add_argument("--rules", type=Path, required=True, help="Local contrast rules in JSON")
    values.add_argument("--hours", type=float, nargs="+", default=[0, 6, 12, 18.5])
    values.add_argument("--weather", nargs="+", choices=["clear", "rain", "snow"], default=["clear"])
    values.add_argument("--ms", type=int, default=0, help="Pose time in milliseconds")
    values.add_argument("--json", type=Path, help="New report file, default is standard output")
    values.add_argument("--bin", dest="executable", help="Godot 4.8 stable executable")
    _out(values)
    why = add("why", help="Trace one screen pixel to its source, corrections and lighting")
    why.add_argument("plan", type=Path)
    why.add_argument("x", type=int)
    why.add_argument("y", type=int)
    why.add_argument("--ms", type=int, default=0)
    why.add_argument("--hour", type=float)
    why.add_argument("--weather", choices=["clear", "rain", "snow"])
    why.add_argument("--test", choices=["normal", "lamps-off", "eclipse"], default="normal")
    why.add_argument("--no-light", action="store_true", help="Resolve ink without launching Godot")
    why.add_argument("--json", action="store_true")
    why.add_argument("--bin", dest="executable", help="Godot 4.8 stable executable")
    live = add("live", help="Watch a stage plan and reload the last good picture as you edit")
    live.add_argument("plan", type=Path)
    live.add_argument("--at", type=int, help="Start paused at a millisecond")
    live.add_argument("--view", help="Start in a stage view, for example paint or lit")
    live.add_argument("--bin", dest="executable", help="Godot 4.8 stable executable")
    stage = add("stage", help="Put a PNG, sheet, drawing or scene plan on a lit 3D stage in Godot 4.8")
    _stage_input(stage)
    stage.add_argument(
        "--allow-stale", action="store_true", default=None, help="Report and skip disputed corrections"
    )
    stage.add_argument(
        "--view",
        choices=[
            "lit",
            "paint",
            "normals",
            "shadow",
            "bounce",
            "reflection",
            "weather",
            "depth",
            "sky",
            "sun",
            "lamp",
            "secondary",
            "step",
            "blocker",
            "key",
            "energy",
        ],
    )
    stage.add_argument(
        "--no-godot", action="store_true", help="Portable textures and JSON, or unlit paint for a preview"
    )
    stage.add_argument(
        "--at-ms", type=int, help="Seek to this millisecond for a still or the start of a take"
    )
    stage.add_argument("--duration-ms", type=int, help="Length of a movie in milliseconds (default 4000)")
    stage.add_argument("--fps", type=int, help="Lighting sampling rate for movies (default 30)")
    stage.add_argument("--zoom", type=int, help="Integer display scale for a preview")
    stage.add_argument("--bin", dest="executable", help="Godot 4.8 stable executable for previews and HTML")
    stage.add_argument(
        "-o",
        "--out",
        required=True,
        type=Path,
        help="New project folder, offline Chrome .html file or .png, .gif, .apng or .webp preview",
    )
    p = add("new", help="Start an empty layered drawing")
    p.add_argument("--size", type=int, nargs=2, required=True, metavar=("WIDTH", "HEIGHT"))
    p.add_argument("--frames", type=int, default=1)
    p.add_argument("--palette", type=Path, help="Named JSON swatches, .hex colour list or .gpl palette")
    q = add("import", help="Bring in a PNG, pack member, flat OpenRaster stack or atlas")
    q.add_argument("--member", help="Exact PNG id from catalog")
    q.add_argument("--timing", help="Matching .ase, .aseprite or Aseprite JSON path or member id")
    _source(q)
    q.add_argument("--cell", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"))
    q.add_argument("--count", type=int, help="Use only the first N cels")
    for cmd in (p, q):
        cmd.add_argument("--pivot", nargs=2, type=int, metavar=("X", "Y"))
        cmd.add_argument(
            "--ms", default=100 if cmd is p else None, type=int, help="Hold per cel (default 100 ms)"
        )
        cmd.add_argument("--clip", default="idle")
        _out(cmd)
    p = add("info", help="Read timing, registration and colours")
    _source(p)
    p = add("read", help="Read a pixel grid, with an editable key and stale edit check")
    _source(p)
    pick = p.add_mutually_exclusive_group()
    pick.add_argument("--frame", type=int, default=0)
    pick.add_argument("--frames", type=int, nargs="+", help="Return an editable array of patches")
    view = p.add_mutually_exclusive_group()
    view.add_argument("--layer", help="Select the layer to edit")
    view.add_argument(
        "--stack",
        action="store_true",
        help="Inspect visible pixels and all paint layers front to back (read-only)",
    )
    p.add_argument("--ruler", action="store_true", help="Print a coordinate grid. With -o also save JSON")
    p.add_argument("--pin", help="Read region offsets from a registered socket, contact:name or @pivot")
    p.add_argument("--region", nargs=4, metavar=("X", "Y", "W", "H"), type=int)
    _out(p, True)
    p = add("style", help="Check all exposures against a game's style file")
    p.add_argument("stylefile", type=Path, help="Project palette and kind rules in JSON")
    p.add_argument("sources", nargs="+", type=Path, help="Drawing directories, PNGs or ORAs")
    p.add_argument("--kind", help="Select an asset kind from the style file")
    p.add_argument("--frames", type=int, nargs="+", help="Cel indices, default all")
    p.add_argument("--layer", help="Check one layer instead of the visible paint")
    _out(p, True)
    p = add("components", help="Locate isolated marks and pinholes in the alpha channel")
    _source(p)
    p.add_argument("--frames", type=int, nargs="+", help="Cel indices, default all")
    p.add_argument("--layer", help="Check a specific layer instead of the visible silhouette")
    p.add_argument("--threshold", type=int, default=1, help="Paint starts at this alpha, 1..255")
    p.add_argument(
        "--largest", type=int, default=4, help="List locations for regions up to this many pixels"
    )
    _out(p, True)
    p = add("write", help="Apply grid JSON to a new branch")
    _source(p)
    p.add_argument("patch", type=Path, help="One grid or an array of grids")
    _out(p)
    p = add("cel", help="Send one layered cel to OpenRaster or take its edits into a new branch")
    _source(p)
    p.add_argument("--frame", type=int, default=0)
    p.add_argument("--take", type=Path, help="Edited .ora with unchanged names, order and visibility")
    p.add_argument("--expect", help="Reject if the original drawing fingerprint changed since export")
    _out(p)
    p = add("retouch", help="Record hand corrections and erasures")
    _source(p)
    p.add_argument("edited", type=Path)
    _out(p)
    p = add("reapply", help="Reapply a retouch layer and flag disputed cells")
    _source(p)
    p.add_argument("patch", type=Path)
    p.add_argument(
        "--resolve",
        type=Path,
        help="cells.json with take set to new, artist or a hex colour on every conflict",
    )
    _out(p)
    p = add("board", help="Build a model sheet from named landmarks in several actions")
    p.add_argument("plan", type=Path, help="Local JSON file listing rows and cells")
    _out(p)
    p = add("proof", help="Colour and silhouette plate, or side-by-side comparison")
    _source(p)
    p.add_argument("--against", type=Path)
    p.add_argument("--columns", type=int, default=4)
    p.add_argument("--frames", type=int, nargs="+")
    p.add_argument(
        "--pin", help="Centre on eye, contact:name or @pivot. --region is relative to this point"
    )
    p.add_argument("--region", nargs=4, type=int, metavar=("X", "Y", "W", "H"))
    p.add_argument("--matte", default="#698399")
    q = add("paths", help="Plot named landmarks over the pose and against time")
    _source(q)
    q.add_argument("--keys", nargs="+")
    for cmd in (p, q):
        cmd.add_argument("--scale", type=int, default=3)
        _out(cmd)
    p = add("reel", help="Make a self-contained HTML page for stepping through drawings")
    p.add_argument("sources", type=Path, nargs="+")
    p.add_argument("--title", default="Review", help="Collection title")
    _out(p)
    p = add("ballot", help="Make a blind offline review, with a separate private answer key")
    p.add_argument("plan", type=Path, help="Local JSON array of id, a, b and optional question or expected")
    p.add_argument("--seed", type=int, help="Repeat a shuffle. Defaults to a fresh order")
    p.add_argument(
        "--plates", action="store_true", help="Include anonymous paired PNG sheets for a separate reviewer"
    )
    _out(p)
    p = add("tally", help="Read answers and verbatim notes against their private ballot key")
    p.add_argument("key", type=Path)
    p.add_argument("responses", type=Path, nargs="+")
    _out(p, True)
    p = add("agree", help="Compare two reviewers' decisive choices on the same drawings")
    p.add_argument("key", type=Path)
    p.add_argument("first", type=Path)
    p.add_argument("second", type=Path)
    p.add_argument(
        "--second-key", type=Path, help="Private key when the second reviewer saw another shuffle"
    )
    _out(p, True)
    p = add("meet", help="Check two actors for position and paint contact at every change of pose")
    _source(p)
    p.add_argument("partner", type=Path)
    p.add_argument(
        "--pins", nargs=2, required=True, metavar=("A", "B"), help="One registered point per actor"
    )
    p.add_argument(
        "--at",
        nargs=4,
        type=int,
        required=True,
        metavar=("AX", "AY", "BX", "BY"),
        help="Stage positions of both pivots",
    )
    p.add_argument(
        "--layers", nargs=2, metavar=("A", "B"), help="Check the two named layers, default visible paint"
    )
    p.add_argument(
        "--gap", nargs=2, type=int, metavar=("DX", "DY"), default=(0, 0), help="Expected offset of B from A"
    )
    p.add_argument("--threshold", type=int, default=1, help="Minimum painted alpha. 0 checks points alone")
    span = p.add_mutually_exclusive_group()
    span.add_argument("--window", nargs=2, type=int, metavar=("START_MS", "STOP_MS"))
    span.add_argument("--events", nargs=2, metavar=("START", "STOP"), help="Two shared event names")
    _out(p, True)
    p = add("steady", help="Check registered paint or silhouette against a model cel")
    _source(p)
    p.add_argument("--region", nargs=4, type=int, required=True, metavar=("X", "Y", "W", "H"))
    p.add_argument("--pin", help="Register the crop at a socket, contact:name or @pivot")
    p.add_argument("--layers", nargs="+", help="Check these layers, even if covered in the scene")
    p.add_argument("--frames", type=int, nargs="+", help="First is the model, default is all in order")
    p.add_argument("--shape", action="store_true", help="Only count occupied and vacated pixels")
    p.add_argument("--budget", type=int, default=0, help="Maximum changed pixels in any one comparison")
    p.add_argument("--scale", type=int, default=1, help="Integer zoom for the proof")
    _out(p, True)
    p = add("exposure", help="Map time under paint and find uninterrupted contact along a row or column")
    _source(p)
    p.add_argument("--frames", type=int, nargs="+")
    p.add_argument("--threshold", type=int, default=1, help="Paint starts at this alpha, 1..255")
    p.add_argument("--pin", help="Use coordinates relative to a named point, including the scanline")
    p.add_argument("--region", nargs=4, type=int, metavar=("X", "Y", "W", "H"))
    scan = p.add_mutually_exclusive_group()
    scan.add_argument("--row", type=int, help="Report horizontal runs, inclusive")
    scan.add_argument("--column", type=int, help="Report vertical runs, inclusive")
    p.add_argument("--scale", type=int, default=1)
    _out(p)
    p = add("swatches", help="Find paint outside the project's named palette, including covered pixels")
    _source(p)
    p.add_argument(
        "--against",
        type=Path,
        help="JSON swatches, .gpl, .hex, strip PNG or drawing directory. Defaults to the drawing's palette",
    )
    p.add_argument("--limit", type=int, default=32, help="Maximum number of missing colours to list")
    _out(p, True)
    p = add("palette", help="Make a PNG strip of the colours used in a drawing")
    _source(p)
    p.add_argument("--alternatives", type=int, default=1, help="Rows to edit below the original")
    _out(p)
    p = add("recolor", help="Bake a palette key or fractional mix into a new drawing")
    _source(p)
    p.add_argument("strip", type=Path, help="Palette PNG or JSON")
    p.add_argument(
        "--phase", type=float, default=1.0, help="0 is original, 1 first variant, 1.5 halfway to second"
    )
    _out(p)
    p = add("tiles", help="Build an editable diamond or square map from tile drawings")
    p.add_argument("plan", type=Path, help="Local JSON plan with a grid and tile layers")
    p.add_argument("--columns", type=int)
    p.add_argument("--no-godot", action="store_true", help="Only write the PNGs and JSON")
    _out(p)

    p = add("drift", help="Grow a painted snow layer from its sticking points")
    _source(p)
    p.add_argument("--pin", action="append", nargs=3, type=int, default=[], metavar=("X", "Y", "DELAY"))
    p.add_argument("--costs", type=Path, help="Local JSON growth costs for rise, fall, left and right")
    p.add_argument("--level", type=int, default=255, help="Initial level and preview (0..255)")
    p.add_argument("--no-godot", action="store_true", help="Only write textures, proof and JSON")
    _out(p)

    p = add("wick", help="Compile a moving lamp for a dark and a lit painting")
    p.add_argument("dark", type=Path, help="Two-cel drawing, or the dark PNG of a pair")
    p.add_argument("lit", type=Path, nargs="?", help="Lit PNG matching the dark PNG")
    p.add_argument("--anchor", help="Grow light from this unchanged #RRGGBB colour")
    p.add_argument("--seed", action="append", nargs=2, type=int, default=[], metavar=("X", "Y"))
    p.add_argument("--slope", type=int, help="Maximum rise in energy per step, 0..255")
    p.add_argument("--four", action="store_true", help="Connect across edges only")
    p.add_argument("--guide", type=Path, help="Greyscale timing guide. Darker marks light up first.")
    p.add_argument("--no-godot", action="store_true", help="Only write textures, proof and JSON")
    _out(p)
    p = add("preview", help="Render a PNG still or an animated APNG, WebP or GIF")
    _source(p)
    p.add_argument("--frame", type=int, help="A single cel for .png")
    p.add_argument("--scale", type=int, default=1)
    p.add_argument("--matte", help="Opaque #RRGGBB background")
    _out(p)
    p = add("export", help="Pack actions as SpriteFrames, scene, registered PNG sheets and JSON")
    _actions(p)
    p.add_argument("--no-godot", action="store_true", help="Only write the PNG sheets and JSON")
    _out(p)
    g = add("godot", help="Update a project, capture or compare in Godot 4.8 stable")
    actions = g.add_subparsers(dest="engine_action", required=True)
    p = actions.add_parser("install", help="Copy the bundled add-on into a local project")
    p.add_argument("--project", type=Path, required=True)
    p.add_argument("--dry-run", action="store_true")
    p = actions.add_parser("sync-stage", help="Update one stage and its runtime in an existing project")
    p.add_argument("name", help="Local stage id, e.g. dock")
    p.add_argument("plan", type=Path, help="Editable .json plan")
    p.add_argument("--project", type=Path, required=True)
    p.add_argument("--dry-run", action="store_true", help="Show changes without writing to the game")
    p = actions.add_parser("sync", help="Build and update a named actor under res://wet_pixels/")
    p.add_argument("name", help="Local asset directory, e.g. mechanic")
    _actions(p)
    p.add_argument("--project", type=Path, required=True)
    p.add_argument("--dry-run", action="store_true", help="Report changes without writing to the project")
    p = actions.add_parser("check", help="Compare every cel with its actual Godot viewport pixels")
    p.add_argument("sources", nargs="+", type=Path)
    q = actions.add_parser("capture", help="Run a trusted local project and capture selected times")
    q.add_argument("--project", required=True, type=Path)
    q.add_argument("--scene", required=True, help="A .tscn path inside the project")
    q.add_argument("--times", nargs="+", type=int, default=[0], metavar="MS")
    q.add_argument("--clip", default="", help="Choose an action on an exported actor")
    q.add_argument("--size", nargs=2, type=int, metavar=("WIDTH", "HEIGHT"))
    q.add_argument("--transparent", action="store_true")
    q.add_argument(
        "--import", dest="import_first", action="store_true", help="Run Godot import before capture"
    )
    for cmd in (p, q):
        cmd.add_argument("--bin", dest="executable", help="Godot 4.8 stable executable")
        _out(cmd)
    return app


def emit(data, path=None):
    if path:
        write_json(files.require_new(path), data, expected=None)
        print(path)
    else:
        print(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False))


def run(a):
    op = a.action
    if op == "doctor":
        from .doctor import diagnose, summary

        report = diagnose(executable=a.executable, project=a.project, require_web=a.require_web)
        if a.json:
            emit(report)
        else:
            print(summary(report))
        require_engine = a.require_godot or a.executable is not None
        ok = report["ok"] and (not require_engine or report["godot_ready"])
        if a.require_web:
            ok = ok and report["web_ready"]
        if a.project is not None:
            ok = ok and report["project"]["has_project"] and report["project"]["addon_matches"]
        return 0 if ok else 1
    if op == "plan":
        from .stage_plan import draft

        opts = {k: v for k, v in vars(a).items() if k not in ("action", "source", "out") and v is not None}
        return emit(draft(a.source, a.out, **opts))
    if op == "wind":
        from .wind import write, write_clusters

        opts = {k: v for k, v in vars(a).items() if k in ("groups", "phases", "ms") and v is not None}
        if a.clusters is not None:
            if a.groups is not None or a.phases is not None:
                raise ValueError(
                    "For --clusters set levels in JSON and give one offset per phase. Omit --groups and --phases."
                )
            return emit(write_clusters(a.source, a.clusters, a.out, **opts))
        return emit(write(a.source, a.out, **opts))
    if op == "vfx":
        from . import vfx

        options = {
            key: value
            for key, value in vars(a).items()
            if key not in {"action", "kind", "out", "json", "size", "at_ms"} and value is not None
        }
        if a.kind == "list":
            if options or a.out is not None or a.size is not None or a.at_ms is not None:
                raise ValueError("vfx list only accepts --json")
            catalog = vfx.catalog()
            if a.json:
                return emit(catalog)
            for item in catalog:
                playback = "loop" if item["loop"] else "one-shot"
                variants = ", ".join(item["variants"])
                modes = f" — variants {variants}" if variants else ""
                print(
                    f"{item['kind']:<16} {item['title']} "
                    f"({item['category']}, {item['duration_ms']} ms, {playback}){modes}"
                )
            return
        if a.json:
            raise ValueError("Use --json with vfx list")
        if a.out is None:
            raise ValueError("Choose a new VFX output path with -o/--out")
        if a.at_ms is not None and a.out.suffix.lower() != ".png":
            raise ValueError("Use --at-ms with a .png output")
        target = {key: options.pop(key) for key in ("on", "padding", "socket") if key in options}
        return emit(vfx.write({"kind": a.kind, **options}, a.out, size=a.size, at_ms=a.at_ms, **target))
    if op == "live":
        from .live import run

        return run(a.plan, at=a.at, view=a.view, executable=a.executable)
    if op == "why":
        from .explain import describe, trace

        report = trace(
            a.plan,
            a.x,
            a.y,
            ms=a.ms,
            hour=a.hour,
            light=not a.no_light,
            executable=a.executable,
            weather=a.weather,
            test=a.test,
        )
        if a.json:
            return emit(report)
        return print(describe(report))
    if op == "fix":
        from .fixes import command

        return emit(command(a))
    if op == "ramps":
        from .ramps import write

        return emit(write(a.source, a.out, a.proof))
    if op == "refine":
        from .refine_cli import write

        output = write(
            a.source,
            a.ramps,
            a.out,
            cell=a.cell,
            allow_unlisted=a.allow_unlisted,
            detail=a.detail,
            thin=a.thin,
            diagonals=a.diagonals,
        )
        print(output)
        return
    if op == "values":
        from .values import audit

        if a.json:
            if a.json.resolve() == a.out.resolve():
                raise ValueError("Use separate paths for the proof and JSON report")
            files.require_new(a.json)
        report = audit(
            a.plan, a.rules, a.out, hours=a.hours, weather=a.weather, ms=a.ms, executable=a.executable
        )
        emit(report, a.json)
        return 0 if report["ok"] else 1
    if op == "reveal":
        from .reveal import reveal
        from .wind import read_motion

        if a.out and a.out.suffix.lower() != ".png":
            raise ValueError("Choose a .png output for the reveal proof")
        if a.out and a.json and a.out.resolve() == a.json.resolve():
            raise ValueError("Use separate paths for the proof and JSON report")
        for path in (a.out, a.json):
            if path:
                files.require_new(path)
        image, report = reveal(
            files.open_art(a.source), **read_motion(a.clusters), size=a.size, budget=a.budget
        )
        if a.out:
            with a.out.open("xb") as stream:
                image.save(stream, "PNG")
            report["proof"] = str(a.out)
        emit(report, a.json)
        return 0 if report["ok"] else 1
    if op == "stage":
        from .stage import create
        from .stage_preview import MOVIES, render

        opts = vars(a).copy()
        for key in ("action", "out", "source", "no_godot"):
            del opts[key]
        opts = {k: v for k, v in opts.items() if v is not None}
        if a.out.suffix.lower() in MOVIES | {".png"}:
            return emit(render(a.source, a.out, godot=not a.no_godot, **opts))
        if a.out.suffix.lower() == ".html":
            from .web import write

            if a.no_godot:
                raise ValueError("HTML export requires Godot 4.8 and its Web templates. Omit --no-godot.")
            return emit(write(a.source, a.out, **opts))
        if a.out.suffix.lower() == ".json":
            raise ValueError("Use plan to save editable JSON. For stage choose a folder, HTML or image.")
        if opts.keys() & {"at_ms", "duration_ms", "fps", "zoom", "executable"}:
            raise ValueError("Choose .png, .gif, .apng or .webp for preview options")
        return emit(create(a.source, a.out, godot=not a.no_godot, **opts))
    if op == "catalog":
        from .pack_index import catalog

        return emit(catalog(a.source), a.out)
    if op == "ballot":
        from .blind import write

        return emit(write(a.plan, a.out, seed=a.seed, plates=a.plates))
    if op == "tally":
        from .ballot import aggregate

        return emit(aggregate(read_json(a.key), [read_json(p) for p in a.responses]), a.out)
    if op == "agree":
        from .ballot import agreement

        other = read_json(a.second_key) if a.second_key else None
        return emit(
            agreement(read_json(a.key), read_json(a.first), read_json(a.second), second_key=other), a.out
        )
    if op == "reel":
        from .reel import review as reel

        print(reel(a.sources, a.out, title=a.title))
        return
    if op == "style":
        from dataclasses import asdict
        from .style import load_style, select_kind, check_image

        kinds = load_style(a.stylefile)
        name = select_kind(kinds, a.kind)
        results = []
        for source in a.sources:
            drawing = files.open_art(source)
            frames = a.frames or range(drawing.count)
            failed = []
            for index in frames:
                image = drawing.cel(a.layer, index).image if a.layer else drawing.flatten(index)
                issues = check_image(image, kinds[name])
                if issues:
                    failed.append({"frame": index, "issues": [asdict(issue) for issue in issues]})
            results.append({"path": str(source), "checked": len(frames), "failed": failed})
        ok = not any(row["failed"] for row in results)
        emit({"ok": ok, "kind": name, "layer": a.layer, "files": results}, a.out)
        return 0 if ok else 1
    if op == "meet":
        from .meet import Mark, meet

        layers = a.layers or (None, None)
        first = Mark(files.open_art(a.source), a.pins[0], tuple(a.at[:2]), layers[0])
        second = Mark(files.open_art(a.partner), a.pins[1], tuple(a.at[2:]), layers[1])
        result = meet(first, second, window=a.window, events=a.events, gap=a.gap, threshold=a.threshold)
        emit(result, a.out)
        return 0 if result["ok"] else 1
    if op == "board":
        from .board import model_sheet

        if a.out.suffix.lower() != ".png":
            raise ValueError("Choose a .png output")
        image = model_sheet(a.plan)
        with files.require_new(a.out).open("xb") as stream:
            image.save(stream, "PNG")
        print(a.out)
        return
    if op == "tiles":
        from .tilemap import Map

        return emit(Map(a.plan).write(a.out, godot=not a.no_godot, columns=a.columns))
    if op == "drift":
        from .drift import Drift

        costs = read_json(a.costs) if a.costs else {}
        frost = Drift.from_drawing(files.open_art(a.source), pins=a.pin, costs=costs)
        return emit(frost.write(a.out, level=a.level, godot=not a.no_godot))
    if op == "wick":
        from .wick_art import WickPair, read_guide
        from .drawing import read_png

        opts = dict(anchor=a.anchor, seeds=a.seed, slope=a.slope, diagonal=not a.four)
        if a.guide:
            opts["guide"] = read_guide(a.guide)
        if a.lit:
            pair = WickPair(read_png(a.dark), read_png(a.lit), **opts)
        else:
            pair = WickPair.from_drawing(files.open_art(a.dark), **opts)
        info = pair.write(a.out, godot=not a.no_godot)
        return emit({"folder": str(a.out), "automatic_seeds": len(info.pop("automatic")), **info})

    if op == "export":
        from .export import export
        from .palette import Palette

        pack = export(
            (files.open_art(p) for p in a.sources),
            a.out,
            columns=a.columns,
            godot=not a.no_godot,
            palette=Palette.load(a.palette) if a.palette else None,
        )
        return emit(
            {
                "folder": str(a.out),
                "clips": list(pack["clips"]),
                "pivot": pack["pivot"],
                "size": pack["size"],
            }
        )
    if op == "godot":
        from . import godot

        if a.engine_action == "install":
            return emit(godot.install(a.project, dry_run=a.dry_run))
        if a.engine_action == "sync-stage":
            return emit(godot.sync_stage(a.project, a.name, a.plan, dry_run=a.dry_run))
        if a.engine_action == "sync":
            from .palette import Palette

            return emit(
                godot.sync(
                    a.project,
                    a.name,
                    (files.open_art(p) for p in a.sources),
                    columns=a.columns,
                    palette=Palette.load(a.palette) if a.palette else None,
                    dry_run=a.dry_run,
                )
            )
        if a.engine_action == "check":
            report = godot.check((files.open_art(p) for p in a.sources), a.out, executable=a.executable)
            emit(
                {
                    "report": str(a.out / "check.json"),
                    **{k: v for k, v in report.items() if k != "differences"},
                }
            )
            if report["differences"]:
                raise ValueError("Check the differing cels in the saved report")
            return
        result = godot.capture(
            a.project,
            a.out,
            scene=a.scene,
            times=a.times,
            size=a.size,
            clip=a.clip,
            transparent=a.transparent,
            executable=a.executable,
            import_first=a.import_first,
        )
        return emit(
            {
                "report": str(a.out / "capture.json"),
                "engine": result["engine"],
                "shots": len(result["shots"]),
            }
        )
    if op == "new":
        palette = None
        if a.palette:
            if a.palette.suffix.lower() in {".hex", ".gpl"}:
                from .color_text import load_swatches

                palette = load_swatches(a.palette)
            else:
                palette = read_json(a.palette)
        doc = Drawing(
            *a.size,
            count=a.frames,
            ms=a.ms,
            clip=a.clip,
            pivot=a.pivot,
            palette=palette,
        )
    elif op == "import":
        from .sheet_input import load

        doc = load(
            a.source,
            member=a.member,
            timing=a.timing,
            cell=a.cell,
            pivot=a.pivot,
            ms=a.ms,
            count=a.count,
            clip=a.clip,
        )
    else:
        doc = files.open_art(a.source)
        if op == "cel":
            if a.take:
                from .exchange import take

                doc = take(doc, a.take, frame=a.frame, expect=a.expect)
            else:
                from .ora_out import write_ora

                if a.expect is not None:
                    raise ValueError("Use --expect together with --take")
                write_ora(doc, a.out, frame=a.frame)
                return emit({"file": str(a.out), "frame": a.frame, "fingerprint": doc.fingerprint()})
        if op == "steady":
            from .steady import steady

            image, result = steady(
                doc,
                pin=a.pin,
                layers=a.layers,
                frames=a.frames,
                region=a.region,
                budget=a.budget,
                shape=a.shape,
                scale=a.scale,
            )
            if a.out:
                if a.out.suffix.lower() != ".png":
                    raise ValueError("Choose a .png output for the proof")
                with files.require_new(a.out).open("xb") as stream:
                    image.save(stream, "PNG")
                result["proof"] = str(a.out)
            emit(result)
            return 0 if result["ok"] else 1
        if op == "exposure":
            from .exposure import exposure

            if a.out.suffix.lower() != ".png":
                raise ValueError("Choose a .png output")
            im, report = exposure(
                doc,
                frames=a.frames,
                region=a.region,
                pin=a.pin,
                row=a.row,
                column=a.column,
                threshold=a.threshold,
                scale=a.scale,
            )
            with files.require_new(a.out).open("xb") as stream:
                im.save(stream, "PNG")
            return emit({"map": str(a.out), **report})
        if op == "swatches":
            from .swatches import audit

            colors = doc.palette
            if a.against:
                if a.against.is_dir():
                    colors = Drawing.load(a.against).palette
                elif a.against.suffix.lower() == ".png":
                    from .palette import Palette

                    colors = {str(i): c for i, c in enumerate(Palette.load(a.against).columns)}
                elif a.against.suffix.lower() in {".hex", ".gpl"}:
                    from .color_text import load_swatches

                    colors = load_swatches(a.against)
                else:
                    colors = read_json(a.against)
            return emit(audit(doc, colors, limit=a.limit), a.out)
        if op in ("palette", "recolor"):
            from .palette import Palette

            if op == "palette":
                if a.out.suffix.lower() != ".png":
                    raise ValueError("Choose a .png output")
                im = Palette.from_drawing(doc, a.alternatives).strip()
                with files.require_new(a.out).open("xb") as stream:
                    im.save(stream, "PNG")
                print(a.out)
                return
            doc = Palette.load(a.strip).branch(doc, a.phase)
        if op == "preview":
            from .preview import preview

            ms = preview(doc, a.out, scale=a.scale, frame=a.frame, matte=a.matte)
            return emit({"file": str(a.out), "duration_ms": ms})
        if op == "info":
            return emit({**doc.info(), "fingerprint": doc.fingerprint()})
        if op == "read":

            def extract(i):
                if a.stack:
                    return files.read_stack(doc, frame=i, region=a.region, pin=a.pin)
                return files.read_grid(doc, layer=a.layer, frame=i, region=a.region, pin=a.pin)

            patches = [extract(i) for i in a.frames] if a.frames else [extract(a.frame)]
            if len(patches) > 1:
                from .grid_keys import shared_keys

                if a.stack:
                    for part in ("visible", "stack"):
                        grids = shared_keys([item[part] for item in patches], doc.palette)
                        for item, grid in zip(patches, grids):
                            item[part] = grid
                else:
                    patches = shared_keys(patches, doc.palette)
            data = patches if a.frames else patches[0]
            if not a.ruler:
                return emit(data, a.out)
            from .ruler import ruler

            def describe(p):
                if a.stack:
                    return (
                        f"Visible pixels / cel {p['frame']}\n{ruler(p['visible'])}\n"
                        f"Paint layers / front to back\n{ruler(p['stack'])}"
                    )
                return f"{p['layer']} / cel {p['frame']}\n{ruler(p)}"

            text = "\n\n".join(describe(p) for p in patches)
            if a.out:
                write_json(files.require_new(a.out), data, expected=None)
            print(text)
            return
        if op == "components":
            from .components import components

            rows = []
            for i in a.frames or range(doc.count):
                image = doc.flatten(i) if a.layer is None else doc.cel(a.layer, i).image
                rows.append({"frame": i, **components(image, threshold=a.threshold, largest=a.largest)})
            return emit({"clip": doc.clip, "layer": a.layer, "frames": rows}, a.out)
        if op == "write":
            doc = files.apply_grids(doc, read_json(a.patch))
        if op == "retouch":
            return emit(retouch.make(doc, files.open_art(a.edited)), a.out)
        if op == "reapply":
            if a.resolve is not None:
                from .resolution import resolve

                candidate = resolve(doc, read_json(a.patch), read_json(a.resolve))
                conflicts = []
            else:
                candidate, conflicts = retouch.apply(doc, read_json(a.patch))
            if conflicts:
                report = a.out.with_name(a.out.name + ".conflicts")
                with files.publish(report) as folder:
                    write_json(folder / "cells.json", conflicts)
                    retouch.conflict_sheet(doc, candidate, conflicts).save(folder / "proof.png")
                raise ValueError(
                    f"{len(conflicts)} disputed cells. See {report}. No drawing was published."
                )
            doc = candidate
        if op in ("proof", "paths"):
            if a.out.suffix.lower() != ".png":
                raise ValueError("Choose a .png output")
            if op == "proof":
                image = review.proof(
                    doc,
                    scale=a.scale,
                    columns=a.columns,
                    frames=a.frames,
                    against=files.open_art(a.against) if a.against else None,
                    pin=a.pin,
                    region=a.region,
                    matte=a.matte,
                )
            else:
                image = review.paths(doc, a.keys, scale=a.scale)
            with files.require_new(a.out).open("xb") as f:
                image.save(f, format="PNG")
            print(a.out)
            return
    files.save(doc, a.out)
    print(f"{a.out}  {doc.width} x {doc.height}  {doc.count} cels  {doc.duration} ms")


def main(argv=None):
    args = parser().parse_args(argv)
    try:
        status = run(args)
    except (OSError, ValueError, TypeError, KeyError, IndexError) as exc:
        print(f"pixel: {exc}", file=sys.stderr)
        return 2
    return status or 0
