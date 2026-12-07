# Example: a 21.6-second launch film shipped and checked

A real run, 30 Nov 2026, on a Mac: the launch film for `cutnote`, a made-up CLI, from build-hyperframes-video's delivery render (1440 × 960, 30 fps, 21.6 s, 1,700,723 bytes). Every command is from this skill; the output is what it printed.

## Decide

The film shows on a 3:2 home tile, a card and its skill page, so the master is 3:2 and one file serves phones too: at 390 wide it is 342 × 228, with its read text still about 10 px. It does not loop (it ends on its install card). The poster is the claim at 17.6 s, "One line. The whole changelog.": the largest words in the film, and no cursor.

## Encode

```bash
bash scripts/encode-web.sh cutnote-master.mp4 out cutnote 17.6 3MB
```

| File | Bytes |
| --- | ---: |
| cutnote.mp4 | 694,867 |
| cutnote.webm | 983,847 |
| cutnote-poster.webp | 16,390 |
| cutnote-poster.jpg | 45,553 |
| cutnote-poster.png | 96,697 |

Both video files passed the 3 MB film budget (`ok    694867  out/cutnote.mp4`). An earlier run with the poster at 12.0 s made a 695,553-byte MP4 from the same master: x264 on several threads is not byte-for-byte repeatable, so record the bytes of the files you ship. The master stays out of the shipped folder.

## Probe the files

```text
$ bash scripts/probe.sh out/cutnote.mp4 1440x960 30 21.6 no 1.9
OK        size                         1440x960
OK        fps                          30.000
OK        duration                     21.600000s
OK        audio                        no audio stream
OK        final hold 1.9s              19.700s vs last frame 60.402040 dB

$ ffprobe -v trace out/cutnote.mp4 2>&1 | grep -o "type:'\(moov\|mdat\)'" | head -2
type:'moov'
type:'mdat'
```

The WebM audio probe printed nothing. With a hold of 2.0 the probe failed (41.84 dB at 19.6 s): the end card's wipe settles at 19.65 s, so the film's still ending is 1.95 s. The probe was right; the hold is 1.9 s, not the 2.0 the beat sheet asked for.

## Check the page

The markup and CSS from SKILL.md with `data-loop="false"` and `film.js`, on a small server that answers byte ranges with 206. Playwright drove its Chromium headless shell; `film.js` was held back 1000 ms to catch any shift it causes.

| Case | Layout shift | Ratio | Sideways scroll | Playing | Button | Requests |
| --- | ---: | ---: | --- | --- | --- | --- |
| In view, 1440 wide | 0 | 1.5 | no | no | Play | poster |
| In view, 390 wide | 0 | 1.5 | no | no | Play | poster |
| Play pressed, 1440 | 0 | 1.5 | no | yes | Pause | poster, cutnote.mp4 |
| Play pressed, 390 | 0 | 1.5 | no | yes | Pause | poster, cutnote.mp4 |
| 9000 px below the fold, 390 | 0 | 1.5 | no | no | Play | none |
| Reduced motion, 390 | 0 | 1.5 | no | no | Play | poster |

A film that does not loop waits on its poster: no video byte moved until Play, and then only the MP4, the first source.

## What was not checked

The real-phone cases: Save-Data, autoplay refused by the browser, a coarse pointer. Real GPU decoding. The checks were not mutation-tested.
