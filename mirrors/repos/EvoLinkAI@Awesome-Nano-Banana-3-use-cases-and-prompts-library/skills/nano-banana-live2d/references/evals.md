# Evaluation scenarios and measured results

Measured on 2026-12-10 with Nano Banana 3 on EvoLink, 2K, 3:4. Every scenario must run with only
`EVOLINK_API_KEY` set.

## Scenario 0: key and alignment smoke test

- Input: one master (opaque) and two transparent layers with the master as reference (`front_hair`,
  `head_base`)
- Pass: both layers have `channels=4` and transparent corners; `front_hair` differs from the master by less
  than 5/255 on its opaque pixels
- Measured: pass. Master 35 s, $0.054; layers 26 s and 35 s, $0.056 each; `front_hair` difference 2.4/255
  (pixel-level registration)
- Failure signals: HTTP 401/403 (key or model access), `files-api` upload error (no curl), `hasAlpha=false`

## Scenario 1: idea in Chinese, with an extra hair part

- Input: "扎双马尾、红色发带、穿水手服的元气少女" (an energetic schoolgirl with twin tails, red ribbons and a
  sailor uniform), standard, twin tails as `hair_tail` / `behind_body`
- Pass: audit PASS; re-composite difference < 2.5/255; no gaps in the turn matrix; no ghosting in the 7
  expressions; no empty strings in any language
- Measured: pass on the third round. 14 calls, $0.833, 0.58 MB HTML, 60 fps. Problems found and fixed on the
  way: open mouth redrawn as a whole character (→ edit-cut), back hair inventing a mane (→ silhouette clip),
  tail layer order, a remove hint leaking into the cutout, colour-lock ghosts (→ off by default), blink
  ghosting, hair rotating like a board on tilt, portrait framing

## Scenario 2: idea in Japanese, male, half-closed eyes, head accessory

- Input: "猫耳ヘッドホンをつけた黒髪の男の子、眠そうな目、オーバーサイズのパーカー" (a sleepy black-haired boy
  with cat-ear headphones and an oversized hoodie), headphones as `accessory_head` / `above_front_hair`
- Pass: no FATAL; face base A3 ≤ 12
- Measured: first round FAIL (face layers on the full canvas: the bald head was enlarged and shifted, A3 = 30,
  still wrong after one retry; the closed-eye layer was redrawn as a whole character). Pass after adding
  `faceBox` and generating face layers on the head crop: A3 7.9, re-composite 1.55/255, 0.33 MB HTML. Two
  WARNs accepted after review (headphones cover a few side strands; flat iris top, height/width 0.82).
  21 calls, $1.245, of which $0.489 was discarded

## Scenario 3: uploaded image (landscape, three-quarter view, holding a cup, busy background)

- Input: a simulated upload (4:3, a woman holding a latte in a café), `prepare` → normalize → standard,
  beret as an extra
- Pass: `prepare` reports a busy background; the normalized master is recognisably the same character (face,
  hair, outfit, style); audit PASS
- Measured: pass. `prepare` edge deviation 51.1 → one normalize pass (35 s, $0.062); 12 layers passed first
  time, re-composite 1.83/255; fixed "open-mouth patch includes the jaw line" (→ patch limited to the face
  interior). 13 calls, $0.740, plus $0.050 for the simulated upload

## Scenario 3b: fine split of an uploaded image (17 parts)

- Input: a front-facing anime girl with a large ribbon, long side locks and an ahoge; standard plus the
  [fine split](layer-prompts.md#fine-split-17-parts): `arm_L` / `arm_R`, `side_lock_L` / `side_lock_R`,
  `ahoge`, `ribbon_bow`, `ribbon_tails`, with `layerPrompts` redoing `front_hair` and `body`
- Pass: audit PASS; every new layer A3 under 8; no hole at the shoulders under wind or body twist; QA 0
  errors at 60 fps
- Measured: pass. 9 calls on top of the 14-call standard rig, $0.54 (23 calls, $1.33 in all); new layers A3
  2.3 to 6.4; re-composite 1.87/255; front_hair A1 WARN (background keyed by script). Nano Banana 3 returned
  the arms swapped (`arm_R` showed the screen-left arm): check the breakdown sheet and swap the raw files
  before `clean` if so. 0.73 MB HTML at `--height 2336`

## Scenario 4: lite tier

- Input: the scenario 0 master, `tier: lite`
- Pass: 8 generation calls; audit PASS; no Talk button in the page; blinking works
- Measured: pass. 55 s, $0.438, 0.30 MB HTML. The cutout came back without transparency; the background-key
  fallback worked (A1 WARN)

## Scenario 5: missing key

- Input: run `generate` with no EvoLink key in the environment
- Pass: exits non-zero with `Missing EVOLINK_API_KEY` before any network request

## Summary (scenarios 0 to 4)

| Item | Value |
| --- | --- |
| EvoLink calls | 60 (including 1 simulated upload); all returned an image, no HTTP failures |
| Billed | $3.47, of which $0.54 was discarded |
| Time per call | 23 to 56 s, about 28 s on average; 11 to 12 layers in about 100 s with 4 in parallel |
| No transparent background (fallback used) | 3 times |
| "Draw only a part" redrew the whole character | 2 of 3 → switched to edit-cut |
| Small part enlarged and re-framed | 2 of 2 (face base on the full canvas) → switched to the head crop |
| Final 4 characters | all audits PASS; 0 browser errors; 60 fps desktop and mobile emulation; HTML 0.30 to 0.59 MB |
