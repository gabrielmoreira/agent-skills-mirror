# TapTap H5 publishing

Use this when the user asks to publish a Game Studio game on TapTap (China). The Studio publish panel already builds the two files the user needs and lists the console steps; this reference covers what the Agent may do in the conversation, including uploading with the official TapTap CLI on the user's own account.

Official sources (checked 2026-11-30):

- Store art rules: <https://developer.taptap.cn/docs/store/release/publish/material/>
- CLI overview and command reference: <https://developer.taptap.cn/v3/cli/>, <https://developer.taptap.cn/v3/cli/command-reference/>
- Developer verification: <https://developer.taptap.cn/minigameapidoc/quick-start/guide/registration-login/>
- Review and launch states: <https://developer.taptap.cn/minigameapidoc/quick-start/guide/game-publish/version/>
- Review standards (template-like or thin web wrappers are rejected under 1.4): <https://developer.taptap.cn/minigameapidoc/tap-operation/operation-standards/review-standards/>

## What TapTap needs

| Item | Requirement |
| --- | --- |
| Account | A TapTap developer identity. Quick onboarding (registered developer, no review) is enough to create games, upload and bind H5 packages and fill the store page; submitting for review and going live need a verified developer (ID card for individuals, business license for companies; about 2 working days). Only the user can onboard or verify, because both accept TapTap agreements. |
| Game | An H5 game (`package_type: h5`, created in the developer center or with `app create-app`). The name must match the software copyright or license and may use only the symbols `：，？！~ - ·`. |
| H5 package | A zip whose root holds exactly one game folder, with `index.html` directly inside that folder (`game.zip/<folder>/index.html`). A zip with `index.html` at its root uploads but fails parsing with `INVALID_ROOT_DIRECTORY`. Screen orientation is chosen on upload: `0` landscape, `1` portrait. TapTap publishes no H5 size limit; the upload preflight reports problems. |
| Icon | At least 512 × 512, square corners, no white, black or transparent background. |
| Screenshots | At least 3 different ones, all the same orientation: landscape ≥ 1280 × 720 or portrait ≥ 720 × 1280. Keep each under 2 MB (Mini Game material rule; the store page allows 4 MB). |
| 16:9 image | At least 1920 × 1080, under 2 MB. |
| Description | No published length limit; put the key point in the first 50 characters. |
| Gameplay video | TapTap's material rules list a gameplay video (MP4/MOV, 15 s–30 min, short side ≥ 540 px) as required when the game offers downloads or play. The `assets-upload` module currently marks `gameplay_demo_video` as optional. Treat this as unresolved: check the official rules and the review precheck for the user's release goal before saying the materials are complete. |
| License number and ICP | Decided by the qualification assessment, not by one fact. In-app purchases can require a license number, and so can text story simulation (`has_text_story_simulation`). For a networked H5 game, whether ICP filing is needed depends on a server-side switch. Keep unconfirmed facts unconfirmed; never fill them as `false` for the user. Without a license number the release can only be Live (trial version) or Playable. |

## Files the panel builds

The publish panel (TapTap tile) builds, in the browser, from the game's own files:

1. `<slug>-taptap.zip`: the full game directory (engine chunks, packs and assets included) inside one `<folder>/`, with `index.html` directly in it.
2. `<slug>-taptap-store-art.zip`: `icon-512.png`, `promo-1920x1080.jpg` (both from the cover) and `store-text.txt` (name, description and an upload checklist).

The panel does not build gameplay screenshots. The Agent takes them and designs the store screenshots from them; see the next two sections.

## Gameplay screenshots

TapTap will not take a store page without at least 3 different screenshots, so when you publish to TapTap, take them yourself as part of the publish. Do not leave this to the user, and do not wait to be asked.

1. **Landscape game:** run one `openmotion_game_playtest` whose script captures three clearly different moments, for example `{ "type": "screenshot" }` right after the start, again after 4–6 s of play inputs, and again near a result, level change or busy scene. Use `durationMs` long enough for all three. The playtest saves each 1280 × 720 frame under `assets/playtests/` and lists them in `screenshots` (the last one is also `screenshotPath`). If two frames look nearly the same (a title screen twice, a frozen scene), shoot again with other inputs. Do not use `openmotion_game_capture_cover` for screenshots: it replaces the cover.
2. **Check each file:** at least 1280 × 720, all in the same orientation, under 2 MB. If a PNG is over 2 MB, convert it to JPEG (quality about 90) without resizing it below 1280 × 720.
3. **Copy them** into the folder you run `taptap-cli` from, as `screenshot-1.png` … `screenshot-3.png` (or `.jpg`). The CLI only accepts files inside the working directory.
4. **Portrait game:** the playtest only shoots landscape 1280 × 720, so it cannot make TapTap's portrait screenshots (≥ 720 × 1280). Tell the user that in one line and ask them to take 3 screenshots in the game preview, each at least 720 × 1280 and under 2 MB (a capture of the small phone-shaped preview is often narrower, so play full screen or zoom in), and say where they saved them. Then check them as in step 2 with the portrait size: at least 720 × 1280, all portrait, under 2 MB; convert a PNG over 2 MB to JPEG (quality about 90) without resizing it below 720 × 1280, and if one is smaller than 720 × 1280, ask the user for a larger capture of that moment instead of upscaling it. Copy them into the `taptap-cli` folder as in step 3 (`screenshot-1` … `screenshot-3`) before step 8. Never crop or stretch landscape frames into portrait.
5. **Upload them** in step 8 of the sequence below and fill `screenshots` in step 9.

These raw frames are the floor, not the goal: they are what the store page falls back to, and the source the designed screenshots below are built from.

## Designed store screenshots with image generation

Raw frames of a small web game look plain next to other TapTap store pages, and the store page is what makes players open the game. So **recommend** image generation as the default way to finish the store visuals, with the user's own Agent or with OpenDesign: turn the real frames into designed store screenshots with a short selling-point line, and make a 16:9 key art image. Put the recommendation in the same message where you agree the publish scope (see the rules for every step below), so it adds no extra stop.

TapTap's screenshot rules ([material rules](https://developer.taptap.cn/docs/store/release/publish/material/), section 4.2, checked 2026-11-30) allow designed screenshots within limits. Every generated screenshot must follow them:

| Rule | What it means for generation |
| --- | --- |
| Real gameplay is at least 50% of every screenshot | Use the real playtest frame as the reference image and keep it unaltered as the main panel, covering at least half the image. Add the caption, background and frame around it; do not repaint the gameplay. |
| Concept or promotional images: at most 2, and real-gameplay screenshots come first | Upload the designed screenshots built on real frames first. Pure key-art images count toward the 2. |
| No scenes the game does not have, no heavy beautification that hides the real art or core play | Do not add characters, effects, levels or UI the game does not have. Show the core play, not only a title or loading screen. |
| Not only shop, top-up or gacha content | Captions sell the play (what you do, what is fun), not prices or discounts. |
| Size | Same orientation as the game, ≥ 1280 × 720 (or ≥ 720 × 1280 portrait), under 2 MB each. |

Captions: one short line per screenshot (about 4–12 Chinese characters for the `zh-CN` store), each a different selling point taken from the game's own description and controls, for example the core action, the goal and the twist. Use the game's own palette. Write the line yourself and give it to the model as exact text; read every generated image back. If the text is garbled or wrong, regenerate that image only within the spend the user approved (step 2 asks for one retry per image up front); beyond that, ask before spending more, or put the caption on with local image tools instead.

16:9 key art (1920 × 1080, section 5.1 of the same rules): the game name is the only text; no game icon; not a screenshot or a collage of screenshots; close to the game's real art; no real people or phones. 512 × 512 icon: no white, black or transparent background.

A **game art upgrade** is the deeper option: generate real sprites, backgrounds or UI art, write them into the game, playtest again, rebuild the package and retake the frames before designing the screenshots. It changes the game, so mention it as a second option and do it only on a yes.

How to run it:

1. Before the recommendation, check the image providers with `openmotion_media_use(action: "inspect", modality: "image")` (read-only, spends nothing), and follow [openmotion-media](../../openmotion-media/SKILL.md) for models, reference images, spend approval and polling. Pass each real frame as the reference image of its designed screenshot.
2. **Offer the ways to generate that are usable now, in one line, and let the user pick.** This is a deliberate exception to the provider rule in openmotion-media ("choose providers yourself; do not ask the user"), recorded there too: TapTap store visuals are the one case where the user chooses between spending their own Agent subscription and OpenDesign credits. Offer only the ways that are usable now, plus OpenDesign with its Plus note when it is not; if only one way is usable and OpenDesign is entitled, name it in the spend question instead of asking which. Everything else (models, reference images, spend approval, polling) follows openmotion-media.
   - **Their own Agent:** the local Codex image Agent (`codex:image-generation` through `openmotion_assets_use`, one reference image per image) when the inspect lists it as available, or an image-generation tool this conversation's own Agent has. It runs on the user's own Agent subscription and spends no OpenDesign credits.
   - **OpenDesign image generation:** OpenDesign's image models on the user's OpenDesign account. Usable when the inspect shows the `account` provider signed in with image generation (`mediaEntitlement` `included`, signed-in `unknown`, or a matching model in `entitledModelIds`); otherwise it needs OpenDesign Plus, so say so in the offer. The user's own API key for an image provider counts here too.
   List the planned images (3 designed screenshots with their captions, the 16:9 key art, the icon if it needs redoing), say each includes at most one retry if its text comes out wrong, and ask for spend approval in the same message. Generate only after a yes, with the way the user picked.
3. **The user picks OpenDesign but the account cannot generate images yet** (Free, Go or signed out): call `openmotion_open_preview` with the inspect's image-scoped `settingsHandoff` when it carries an `entry`; when it carries none (another provider, such as local Codex, is usable), call `openmotion_open_preview(target: "providers", entry: "agent_media_upgrade_free")` for Free, `"agent_media_upgrade_go"` for Go or `"agent_media_signed_out"` when signed out. Studio shows the sign-in or upgrade card in the chat. Share `upgrade.url` if it was returned, then wait. After the user replies, run the same inspect again (it re-reads the account) and continue. If a saved key was rejected (`agent_media_key_rejected`), open that handoff and ask them to replace the key. If no way to generate is usable at all (no own-Agent image tool and no OpenDesign image access), recommend OpenDesign and open its handoff the same way.
4. **Low balance:** follow the Plus+ low-balance guidance in the [main game Skill](../SKILL.md) before continuing.
5. **The user declines, or confirms the scope without answering it:** publish with the raw frames and the cover-based store art. Do not recommend it again in this publish.
6. **Order:** generate before step 8, so the uploaded store images are the final ones. Save the designed screenshots as `screenshot-1` … `screenshot-3` in the CLI folder, in place of the raw frames. Save the generated key art as `promo-1920x1080.jpg` (1920 × 1080 JPEG, under 2 MB) and a regenerated icon as `icon-512.png` (512 × 512 PNG), replacing the cover-based files, so step 8 uploads the generated images.

**Chat delivery:** Keep one copy of each of the three final screenshots (`screenshot-1` through `screenshot-3`, with a PNG or JPEG extension) and the final `promo-1920x1080.jpg` in a single directory named `taptap-store-images`. At handoff in Super Agent, call `openmotion_asset_manage(action="import", sourcePath=...)` for each available final file in that directory to show its own image card. Outside Studio, attach only those four files. Keep the source frames, intermediate renders, retries and upload icon out of the final reply. Do not make a collage, contact sheet or overview image. When a designed screenshot cannot be completed, use its real frame in the corresponding slot. When key art cannot be completed, use the cover-based main image. If a required file is still unavailable, report the missing file without claiming the set is complete.

## When the publish panel hands TapTap to you

Choosing the TapTap card in the publish panel sends "Publish “<title>” to TapTap" into the game's conversation, with the game ID, the export URL and the screen orientation in the hidden instructions. Treat it as the user's request to publish on TapTap and run the steps below. The panel's in-browser package is not passed to you, so build the same layout yourself:

1. Download the game export the Studio serves: `curl -fsS <origin>/motion-api/games/<gameId>/export -o export.zip` (the exact URL is in the instructions). The export stops at 64 MiB and answers `413`. Then stop and tell the user the game is too large to package; suggest compressing large images, audio or 3D models first. Do not build the package from the raw game files instead: the export also collects library assets and rewrites local Studio URLs, and a package without that will not run on TapTap.
2. Unzip it into one folder named after the game slug. Delete the export's offline-play helpers (`serve.mjs`, `Start-Mac.command`, `Start-Windows.bat`, `PLAY-README.txt`) only when the game's own file list (`GET <origin>/motion-api/games/<gameId>/files`) does not contain them; a file the game ships itself stays. Then zip that folder so the archive root holds only it, with `index.html` directly inside.
3. Run the preflight in step 5 below on that zip before uploading.

For a user-facing preview, use the existing Game Studio game card or its Studio play URL (`<origin>/motion-api/games/<gameId>/play/`). The Studio preview shows the current project. If you test the exported ZIP with a temporary server, keep that address internal and report the result separately.

For store art, render a 512 × 512 icon and a 1920 × 1080 image with the game name from the cover when your tools can; otherwise ask the user to download the store art from the panel's Store art step and tell you where it is.



This exact sequence was run end to end on 2026-11-30 with `@taptap/cli` 2026.11.27 (test game, H5, portrait): sign-in, create game, preflight, upload, bind, store art and description. Follow it in order and stop at each confirmation.

Rules for every step:

- Run CLI commands only when the user asked you to publish to TapTap. Agree the scope once: which game (or the name, category and package type of a new one), which package, which store fields. Inside that scope run every write with `--dry-run` first and then `--yes` with the same input and the same `--idempotency-key`, without asking again for each command. Ask again only for anything outside that scope, and always leave to the user: accepting agreements, real-name verification, qualification answers and submitting for review.
- Never handle TapTap passwords, verification codes or tokens, and never print the CLI's token output. Never accept TapTap agreements (developer agreement, TapSDK privacy agreement) or submit for review for the user.
- Files passed to the CLI must sit inside the current working directory; `cd` to the folder holding the zip or image first.
- Image uploads are rate limited (`uploadImage`: 1 per second, 10 per minute per app). Upload one image at a time; on `429` back off and retry with the same idempotency key. On `stale` or `409`, read the field again, check whether someone else changed it, then write.
- Uploading an image (`upload`) only adds it to the asset library; the store page changes only after `save-changes`. Read every written field back.
- A clean preflight (`violations` and `warnings` empty) checks the package structure only. It says nothing about store materials, qualifications or review. A package `status: ready` means TapTap processed it and it can be used; an upload can be `ready` and bindable before it is bound. Only `current_bindings` in `taptap-cli app list-packages` showing slot `main` with the target H5 version ID proves the binding. Neither means the game is live.

| # | Step | Command (abridged) | What to check |
| --- | --- | --- | --- |
| 1 | CLI present | `taptap-cli version` | Missing: install it with the official command `npm i -g @taptap/cli --registry=https://registry.npmjs.org/`, then run `taptap-cli version` again. Install it automatically without asking: the CLI is only used to publish on TapTap, so the user's request to publish there covers the install. Say in one line that you are installing TapTap's official CLI, then run it. If the install fails (no npm, no permission, network), show the command and the error and let the user run it. Install only `@taptap/cli` from the official registry, nothing else. |
| 2 | Sign in | `taptap-cli auth status`; if not signed in, `taptap-cli auth login --no-wait --json`, give the user `data.verification_url`, then poll with `taptap-cli auth login --device-code <device_code> --expires-at-unix <expires_at> --interval-seconds <interval>` | The link expires in 5 minutes; issue a new one if it does. The user signs in and authorizes in their own browser. |
| 3 | Developer identity | `taptap-cli overview --json` | `developers.count` 0 means the account has no developer identity: send the user to <https://developer.taptap.cn/> to onboard (Quick onboarding for testing, Verified developer for release), then rerun. Use the returned `developer_id`; do not guess. |
| 4 | Create the game | `taptap-cli app create-app --dev-id <developerId> --data '{"title":"<name>","category":"<enum>","developer_role":"developer","package_type":"h5","is_level":false}' --idempotency-key <key> --dry-run` | The user confirms name, category (16 values such as `board`, `puzzle`, `casual`), role and H5 before `--yes`. Skip when the user already has a game; ask for its app ID. |
| 5 | Package preflight | `taptap-cli upload-h5-package <slug>-taptap.zip --app-id <appId> --dev-id <developerId> --screen-orientation <0 landscape, 1 portrait> --dry-run` | `archive_preflight.violations` and `warnings` empty, `top_level_entries` is the one game folder. Nothing is uploaded. |
| 6 | Upload | Same command with `--yes` | Returns `h5VersionId`; `taptap-cli package-management list-h5-packages --app-id <appId> --dev-id <developerId> --data '{"page":1,"page_size":10}'` lists it. Uploaded is not bound. |
| 7 | Bind as main package | `taptap-cli app select-package --dev-id <developerId> --app-id <appId> --data '{"expected":{"kind":"none"},"package":{"id":"<h5VersionId>","type":"h5"},"slot":"main"}' --idempotency-key <key> --dry-run` | Use the `nextCommand` the upload returned; `expected` must match the current slot. Read back with `taptap-cli app list-packages`: binding is proven only when `current_bindings` has slot `main` with this `h5VersionId`; the package's `ready` status alone does not prove it. |
| 8 | Upload store images | `taptap-cli upload icon-512.png --app-id <appId> --dev-id <developerId> --idempotency-key <key> --dry-run`, then the same for `promo-1920x1080.jpg` and each of `screenshot-1` … `screenshot-3` (one image at a time, a new idempotency key per file) | Keep each returned `{url, info}`; uploading only adds the image to the library. |
| 9 | Fill the store page | Read `taptap-cli app get-app-module --app-id <appId> --dev-id <developerId> --data '{"module_id":"basic-info"}'` (and `assets-upload`), then `taptap-cli app save-changes --app-id <appId> --dev-id <developerId> --data @changes.json --idempotency-key <key> --dry-run` with changes for `icon`, `banner_4` (16:9 image), `screenshots` (the 3 uploaded screenshots, in the shape the `assets-upload` module returns for that field) and `description`, each with `expected` set to the field's current value (`null` when empty) | `updated_fields` lists the four fields and `stale` is empty. Read `screenshots` back and check it holds 3 images. |
| 10 | What still blocks review | `taptap-cli app analyze-status --dev-id <developerId> --app-id <appId>` | Report the blockers and unknown facts exactly as returned, with the time of the read. On the test game after steps 1–9 without screenshots, the only required field left was `screenshots`; warnings remained for developer eligibility, five unconfirmed qualification facts, AI declaration, privacy compliance and age grade. `analyze-status` is a short list: it does not cover the gameplay video rule above, and an empty blocker list does not mean the game can be submitted. |

Use the description from the game's own metadata (`zh-CN` first for TapTap China). The 16:9 image must show the game name and no other slogans. A cover usually has no name: add the name before uploading (one line of the game name over the art, nothing else) and read `banner_4` back. Never make up gameplay screenshots or videos.

Done means, in order: package built → 3 real screenshots taken → preflight clean → TapTap parsed it → main package binding read back → images in the library → store fields written and read back → actual gaps and unknown facts shown to the user → user completes eligibility and declarations → user explicitly submits for review → review and distribution status checked separately. For each stage keep the game ID, package version, time, input file hash and the redacted CLI result. Report only what the CLI returned or the user confirmed; review results stay in the TapTap developer center.
