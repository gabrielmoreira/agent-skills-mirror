"""Export editable B6 tools or reconstruct one bundled simulation outside the Skill."""

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
STORIES = ("race", "echo", "wish")


def fresh(path):
    target = path.expanduser().resolve()
    if target.is_relative_to(ROOT) or path.is_symlink() or target.exists():
        raise SystemExit("Choose a new directory outside the Skill")
    return target


def export(dst):
    dst.mkdir(parents=True)
    for name in ("stage.py", "sound.py"):
        shutil.copyfile(HERE / name, dst / name)


def example(args, dst):
    from examples import echo, race, score, wish

    from sound import Mix

    index = STORIES.index(args.story)
    stage = (race, echo, wish)[index].build()
    src = HERE / "examples" / args.story

    def run(*params):
        subprocess.run(
            ["node", str(ROOT / "scripts/autopilot.mjs"), *map(str, params)],
            env={**os.environ, "B6_PYTHON": sys.executable},
            check=True,
        )

    run("simulate", dst, "--style", "B6", "--ratio", args.ratio, "--script", src / "story.txt")
    stage.write(dst)
    for old, new in [
        ("words.json", "words.json"),
        ("wide.json" if args.ratio == "16:9" else "tall.json", "captions.json"),
    ]:
        if json.loads((dst / new).read_text(encoding="utf-8")) != []:
            raise FileExistsError(new)
        shutil.copyfile(src / old, dst / new)
    mix = Mix(stage.duration, 204 + index)
    score.score(mix, index)
    mix.write(dst, src / "voice.mp3", json.loads((src / "pauses.json").read_text(encoding="utf-8")))
    run("preflight", dst)
    if args.probe or args.preview:
        run("probe", dst, "--times", stage.times(args.ratio))
    if args.preview:
        run("preview", dst)
    print(f"B6 test only: {args.story} {args.ratio}, {len(stage.shots)} shots. Inspect at {dst}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    tools = commands.add_parser(
        "tools", help="Copy the two reusable modules to a new external source folder"
    )
    tools.add_argument("directory", type=Path)
    demo = commands.add_parser("example", help="Build a complete, test-only B6 project and preflight it")
    demo.add_argument("story", choices=STORIES)
    demo.add_argument("directory", type=Path)
    demo.add_argument("--ratio", choices=("16:9", "9:16"), required=True)
    demo.add_argument("--probe", action="store_true", help="Also render cut and contact frames")
    demo.add_argument(
        "--preview", action="store_true", help="Also render probes and a local preview, pending review"
    )
    args = parser.parse_args()
    dst = fresh(args.directory)
    if args.action == "tools":
        export(dst)
    else:
        example(args, dst)


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(HERE))
    main()
