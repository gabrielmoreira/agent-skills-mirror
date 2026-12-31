#!/usr/bin/env python3
"""Runs the checker from a plugin install or a checkout of the repository.
scripts/install.sh replaces this file with the checker itself."""
import pathlib
import runpy
import sys

tool = pathlib.Path(__file__).resolve().parents[3] / "tools" / "elemental.py"
if not tool.is_file():
    sys.exit("checker not found: this skill was copied without tools/elemental.py. "
             "Install with scripts/install.sh or as a plugin.")
sys.argv[0] = str(tool)
runpy.run_path(str(tool), run_name="__main__")
