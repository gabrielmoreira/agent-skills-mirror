# B production environment

Once the user selects a B style for production or simulation, the **agent** runs the following in the installed Skill directory. Substitute the actual ID. This is also the repair command after moving the Skill. Skip setup for browsing, installation alone, Mode A and status questions.

```sh
node scripts/autopilot.mjs setup --style B15 --install
```

- Use `--engine legacy` for an existing B6 V44/Puppet/Hong Kong project or legacy example. New B6 projects use Studio. Add `--edge-tts` only for selected Edge narration. This prepares its client without requesting a voice.
- Use the returned `python` executable in place of `python3` in all direct project commands, including B3, B7, B9 and B10. Quote paths. The Skill's B6, B8 and B11–B15 wrappers resolve prepared environments automatically. Preserve explicit `--python`, `B6_PYTHON` and `B8_PYTHON` choices throughout the job. Never install into a user-selected interpreter.
- Continue only on success. Setup reuses working libraries, prepares missing ones and repeats the original style doctor. For inspection only, omit `--install` or run `doctor --style B15`. Neither inspection downloads dependencies. Keep every style, story, art, speech, cost and delivery gate.
- Work within the host's normal permissions. If Node 20+, npm for missing Node packages, FFmpeg with libx264/AAC, ffprobe or Python with venv is missing, identify the OS and use its existing authorized package manager to add only the missing prerequisite, then retry. Prefer an existing compatible Python or uv. Never use sudo, replace a system interpreter or change global pip settings. If access requires user action, ask once for the specific missing permission or prerequisite. Do not hand off a list of library installs.
- If an index is unreachable, a wheel is unavailable, the Skill is read-only or the Studio GPU check fails, report the specific blocker. Preserve existing packages and projects. Never switch styles, bypass checks or generate substitute media. A ready environment does not establish external service access. Never fetch models, clone voices or spend credits through setup.

## Scope

Node packages come from the Skill lock in a temporary directory with npm lifecycle scripts disabled. Only absent packages are copied to its local node_modules. Missing Python packages go to private environments in `~/.local/share/directing-stickman-videos/runtime-v1/` by platform and dependency set. Setup never activates a global environment.

| Route | Node libraries | Python libraries |
| --- | --- | --- |
| B1, B2, B4, B5 | Canvas + Sharp | None for the core route |
| B3, B10 | Canvas + Sharp | Pillow, NumPy |
| B6 Studio | None | Python 3.12 with the pinned Studio stack and WebGPU hardware |
| B6 legacy | Canvas + Sharp | Pillow, NumPy, OpenCV |
| B7, B9 | Canvas + Sharp | Pillow |
| B8 | None | Pillow, NumPy, SciPy |
| B11, B13 | Canvas | Pillow, NumPy, SciPy |
| B12 | Canvas | Standard library only |
| B14 | None | Pillow, NumPy, SciPy, OpenCV |
| B15 | None | Pillow, NumPy, SciPy, skia-python |

Optional alignment models and custom project tools stay outside the default setup.
