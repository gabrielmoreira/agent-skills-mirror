# project-backup

Backs up a published video's project folder to the team's GitHub repo, reads the backup back to check it, then
deletes the folder. The disk is limited; YouTube keeps the finished video, and the backup keeps what a re-render
needs and cannot make again the same way (narration takes and generated images come out different every time). The
command is `project-backup` (on PATH from the media toolkit's `bin/`).

```bash
project-backup <project> --channel example-explainers --youtube-id eKwSYBjCJ_k \
    --title "Why the Tacoma Narrows Bridge fell" --date 2026-10-12 --dry-run   # what is kept, zipped and deleted
project-backup <project> --channel example-explainers --youtube-id eKwSYBjCJ_k \
    --title "Why the Tacoma Narrows Bridge fell" --date 2026-10-12             # back up, verify, delete
project-backup scan <folder> --json                                           # every project, with sizes
project-backup restore <asset.zip> <project>                                   # images and narration back in
```

`<project>` is the engine project folder (the one with `script.py`). `--date` is the publish date (default: today,
US Central). `--delete-dir DIR` deletes the video's whole work folder instead of only the project, when the project
sits inside it (at most 2 levels down); the tool refuses when that folder holds another video project, unless
`--allow-other-projects` says they are copies of this one (render lanes, drafts).

## What goes where

| | Where | What |
|---|---|---|
| Text | git, `<channel>/<YYYY-MM-DD>-<slug>-<youtube-id>/` | `script.py`, `scenes.js`, `scenes/`, `storyboard.md` and other top-level `.md`, `build/timeline.json`, `build/beats.json`, `build/music.json`, `build/short-facts.txt`, `build/takes.json`, `out/*.srt`, `recipe/` (the approved script, build brief, short facts and upload text, saved there by the maker), text in `art/`, `assets/`, `images/`, `img/`, `narration/`, `audio/` (imagegen prompt records, SVG), and `backup.json` |
| Binaries | one zip on a GitHub Release tagged `<channel>-<YYYY-MM-DD>-<slug>-<youtube-id>` | the narration takes the build used (`build/takes.json`; WAV as FLAC, checked to decode to the same samples), images and audio in those media folders or `scenes/`, and any image or audio file the scene code or script names by path |
| Deleted | nowhere | everything else: MP4s, frames, stills, contact sheets, logs, stale narration takes, scratch |

Release assets don't count toward the repo's size; plain git slows past about 1 GB and rejects files over 100 MB.
A text file over 2 MB goes in the zip. The zip is deterministic (same files, same bytes), so a re-run matches the
uploaded asset.

`backup.json` records the channel, YouTube id and URL, title, publish date, the project folder's name, the engine
commit and voice from `build/short-facts.txt`, the music (a written `SCORE`'s mood, key, tempo and seed, or the
library style and its seed: the engine seeds a style with the project folder's name unless `MUSIC` sets `seed`), and
every file in the zip. `build/music.json` (the score's plan and fingerprint) is kept with the text.

A project built before the engine wrote `build/takes.json` keeps every finished take in `build/voice` (stale ones
included) and leaves out the raw Gemini downloads (`*.gemini.wav`), which a cached take never reads again.

## Order and safety

1. Push the text with the git data API (blobs, tree, commit, fast-forward of `main`; retried when another push
   lands first). An empty repo gets a README commit first.
2. Create the release and upload the zip. An asset of the same name that is incomplete or different is replaced.
3. Read both back: every file's git blob hash and size in the folder, the asset's state, size and SHA-256.
4. Delete the folder.

Any failure stops before step 4 and keeps the folder (exit 1). Without a repo and token it prints
`backup not configured` and exits 3 without touching anything. A re-run finds the video's folder in the repo by its
YouTube id, sends only what is missing, and reports `already backed up` when the project folder is already gone.

The tool never deletes `/`, the home folder, `/workspace`, a folder with a `.git` inside, or a folder inside a
`runs` folder.

## Configuration

`PROJECT_BACKUP_REPO` (`owner/name`) and `PROJECT_BACKUP_TOKEN` (`.env.example`). Where a KeePass `vault` command
and `KEEPASS_DB` are set, the tool also reads the entry `GitHub project backup`, with the token as its password and
`https://github.com/<owner>/<name>` as its URL. The token is fine-grained, limited to that one repo, with Repository permissions Contents: read
and write (that covers commits and releases). `PROJECT_BACKUP_BRANCH` defaults to `main`.

## Restore

Clone or download the video's folder from the repo into a folder with the name in `backup.json`
(`project_folder`), download the release asset, run `project-backup restore <asset.zip> <folder>`, and build with
the video engine at `engine_commit`. The narration takes land in `build/voice`, so the build makes no TTS request.

## Tests

```bash
python3 project-backup/test_project_backup.py
uvx mypy --strict project-backup/*.py
```

A fake GitHub (git data and releases) stands in for the API; the project folder, zip, ffmpeg and deletion are
real. The FLAC test needs ffmpeg and ffprobe.
