---
name: steam-release-checklist
description: Checks a game build before it goes to Steam - SteamPipe app_build/depot_build .vdf scripts (syntax, AppID, ContentRoot, depots, SetLive "default", FileMappings that match nothing, files no depot uploads because Recursive is off), files that shouldn't ship (steam_appid.txt, .pdb/.dSYM debug symbols, Unity _DoNotShip folders, logs), two depots that upload the same build (a depot script copied from another platform), a missing executable, and store/library art (capsule sizes since the 2024 change, old sizes Steam rejects, screenshots, transparent library logo, icons). Also covers the release timeline (two weeks of Coming Soon, review times), SteamCMD uploads and capsule art rules. Use when preparing a Steam release or update, writing or debugging SteamPipe build scripts, when steamcmd uploads the wrong files, before submitting the store page or build for review, or when the user asks what's left before launching on Steam.
license: MIT
compatibility: Python 3.10+, standard library only. Needs no steamcmd or Steamworks login and uploads nothing.
metadata:
  author: gamedev-toolkit
  version: "0.1.0"
category: game-development
author: SDF-01
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Steam release checklist

Most Steam launch problems are mechanical: a build script that maps the wrong folder,
`steam_appid.txt` or debug symbols in the depot, a capsule at the old size, or a release
date that ignores review times. The checker catches the mechanical part. The timeline
below covers the rest.

## Run the checker

`${CLAUDE_SKILL_DIR}` is this skill's folder, where its scripts are. Run the commands from the
project folder as shown, without searching for the script. If the variable was not filled
in, use the base directory shown when the skill loaded.

```bash
python "${CLAUDE_SKILL_DIR}/scripts/steam_check.py" steam/scripts                           # every app_build*.vdf in the folder
python "${CLAUDE_SKILL_DIR}/scripts/steam_check.py" steam/scripts/app_build_1234560.vdf --assets marketing/steam
python "${CLAUDE_SKILL_DIR}/scripts/steam_check.py" --build Builds/Windows                  # a build folder, no scripts yet
python "${CLAUDE_SKILL_DIR}/scripts/steam_check.py" steam/scripts --json
```

Exit code `0` = no errors, `1` = errors, `2` = nothing to check. It reads the scripts and
the files they map exactly as SteamPipe resolves them: `ContentRoot` relative to the script
file, `LocalPath` wildcards, `Recursive`, `FileExclusion`. It never runs steamcmd.

| Code | Severity | Meaning and fix |
| --- | --- | --- |
| `ships-steam-appid` | error | `steam_appid.txt` is in a depot. Valve: don't ship it, it overrides the App ID Steam provides. Add `"FileExclusion" "steam_appid.txt"` |
| `ships-do-not-ship-folder` | error | Unity's `*_BurstDebugInformation_DoNotShip` / `*_BackUpThisFolder_ButDontShipItWithYourGame`. Move them out of the build folder and archive them with the build |
| `setlive-default` | error | SteamPipe can't set the default branch live. Use a beta branch, then set the build live in the App Admin panel |
| `vdf-syntax`, `bad-appid`, `no-depots`, `bad-depot-id`, `not-app-build`, `not-depot-build` | error | The script won't run. Fix the line shown |
| `content-root-missing`, `depot-script-missing`, `installscript-missing` | error | A path in the script doesn't exist. `ContentRoot` is relative to the script file |
| `mapping-matches-nothing`, `empty-depot` | error | A `FileMapping` uploads nothing |
| `depots-share-files` | error (warning unless the game's executable is shared) | Two depots of one app upload the same files: usually a depot script copied from another platform that still points at that platform's build, so one platform gets the other's game. Give each depot its own `ContentRoot` and exclusions; put truly shared files in one shared depot. Libraries (`.so`, `.dylib`) and installers in subfolders (`_CommonRedist`) only make it a warning |
| `old-capsule-size`, `logo-not-transparent` | error | Since August 2024 Steam only accepts the new capsule sizes. The library logo must be a transparent PNG |
| `unmapped-files` | warning | Files in `ContentRoot` that no depot uploads. Usually a missing `"Recursive" "1"` (it is off unless set) |
| `ships-debug-symbols`, `ships-junk` | warning | `.pdb`, `.dSYM`, `.debug`, logs, `.DS_Store`, VCS folders. Exclude them; keep symbols for crash reports |
| `no-executable` | warning | No `.exe`, Linux/macOS binary or `.app` in any depot |
| `output-inside-content` | warning | `BuildOutput` inside `ContentRoot` can upload logs and caches |
| `wrong-size`, `screenshot-too-small`, `hero-format`, `app-icon-format`, `logo-size`, `icon-size`, `asset-missing` | warning | Artwork that the Steamworks upload page rejects or that is missing |
| `preview-build`, `local-content-server`, `unrecognized-image` | info | Preview builds upload nothing; `Local` uploads to a local content server |

The artwork check sorts images by exact pixel size. The library logo needs `logo` in its file
name, because its size can vary.

## A build script that passes

```
"AppBuild"
{
	"AppID" "1234560"
	"Desc" "v1.0.0"
	"ContentRoot" "..\build\windows\"
	"BuildOutput" "..\output\"
	"SetLive" "beta"
	"Depots"
	{
		"1234561"
		{
			"FileMapping"
			{
				"LocalPath" "*"
				"DepotPath" "."
				"Recursive" "1"
			}
			"FileExclusion" "*.pdb"
			"FileExclusion" "steam_appid.txt"
		}
	}
}
```

Use one depot per platform, or a shared content depot plus small platform depots. Test any
script change with `"Preview" "1"` first: steamcmd writes logs and a manifest and uploads
nothing. The logs are in `BuildOutput` (`*.log`), not in the console.

## Uploading (the user runs this)

```
steamcmd +login <build_account> +run_app_build <path>\app_build_<appid>.vdf +quit
```

- Use a dedicated build account with "Edit App Metadata" and "Publish App Changes To Steam".
- "Login Denied" usually means Steam Guard: `set_steam_guard_code <code>`, then log in again.
  On CI, log in once by hand and keep `<steamcmd>/config/config.vdf` between runs.
- Setting a build live for a released app needs Steam Guard (mobile app or phone). After
  changing account security, Steam makes you wait 3 days.

## Release timeline (Steamworks docs)

1. **Store page set to "Coming Soon" for at least 2 weeks** before release.
2. **Store page review**: usually 3-5 business days. Submit it at least 7 (business) days
   before you need it live. The store page is submitted before the build.
3. **Build review**: upload a mostly final build to the default branch. Both checklists
   (store page, build) must be approved before you can release.
4. **Release is manual**: approved games don't release themselves. Press "Release App"
   (needs "Publish app changes to Steam" and "Manage pricing and discounts"). You can't
   release while a trailer is still converting.

Work backwards from the launch date with the user and point out anything that's too late.

## Artwork (sizes since August 2024)

| Asset | Size | Notes |
| --- | --- | --- |
| Header capsule | 920x430 | Also used as the library header if none is set |
| Small capsule | 462x174 | |
| Main capsule | 1232x706 | |
| Vertical capsule | 748x896 | |
| Page background | 1438x810 | Optional |
| Screenshots | 1920x1080 or larger, 16:9 | At least 5 |
| Library capsule | 600x900 | |
| Library hero | 3840x1240 PNG | No text. Keep the important part in the center 860x380 |
| Library logo | PNG, transparent, 1280 wide and/or 720 tall | Logotype only |
| App icon | 184x184 JPG | |
| Shortcut icon | 256x256 or 512x512 PNG or ICO | Add an ICNS for macOS |

Capsules may show only game artwork, the game name and an official subtitle: no review
scores, awards, discount text or calls to action. All art must be PG-13. Time-limited text
(a big update, an event) goes in an Artwork Override for at most 14 days.

## Smaller patches

SteamPipe diffs files in roughly 1 MB chunks. Keep pack files to 1-2 GB, grouped by level
or feature. Don't reorder assets between builds, and don't compress whole pack files
(compress per asset if at all). Unreal: package with
`-patchpaddingalign=1048576 -blocksize=1048576`.

## Rules for agents

1. **Never log in to Steam, upload, or set a build live for the user.** Don't ask for or
   type their Steam password or Steam Guard code. Give them the command and let them run it.
2. Releasing, pricing and setting a build live on the default branch are the user's
   decisions. Explain them, but don't do them.
3. Don't delete files from the build folder. Propose a `FileExclusion` or moving the file,
   and ask first.
4. Before a release, run the checker with `--assets`, fix every error, then go through the
   timeline with the user.
