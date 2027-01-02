# export

Lays a finished video out for posting on many platforms in one pass: a checked copy of the video for each platform,
its title, description, hashtags, chapters, thumbnail and ad breaks, and one manifest. It never uploads anything and
never re-encodes or edits the video. No AI label or disclosure is added anywhere.

```bash
export <project-dir> --out DIR [--platforms spotify,facebook-reel,facebook-video,youtube,instagram,tiktok] [--video FILE]
```

`<project-dir>` is a finished build: `out/NAME.mp4`, `build/timeline.json` and the upload text, which is
`recipe/upload-text.md` for long form and `recipe/packaging.md` for a Short (the other name is accepted when it is
the only one). `--video` names the video when `out/` holds more than one final (drafts and `-no-captions` files do not
count). Natural ad-break points come from `build/timeline.json` (`ad-breaks`, in the video-engine README); a build from
before they were recorded gets them worked out on the spot.

## What it writes

```
DIR/export.json                       the manifest
DIR/thumbnail.jpg                     16:9 videos only
DIR/<platform>/NAME-<platform>.mp4    a bit-for-bit copy of the source (the sha256 is checked)
DIR/<platform>/title.txt
DIR/<platform>/description.txt
DIR/spotify/ad-breaks.txt             one `mm:ss  reason` a line
DIR/spotify/README.txt                what to enter in Spotify for Creators
```

`export.json` holds the source's sha256, the ffprobe facts, `title`, `description`, `hashtags`, `tags` (YouTube's
comma-separated tags, when the text lists them), `chapters` (`[{t, name}]`, and `chapters_from`), `thumbnail`,
`ad_breaks`, each platform's files and sha256, the platforms skipped with the reason, and warnings.

- Title, description, hashtags and chapters are read from the upload text, whichever layout the editor used (title
  under a `Title` heading or after a `Working title` label, description in a fenced block after a `Description`
  label, hashtags in a `Hashtags` section or on the description's last line). A missing part is empty, except that a
  text with no title and no description is an error.
- Chapters come from the upload text. They fall back to the timeline's chapter titles when the text has fewer than two,
  does not start at 0:00, does not increase, or runs past the end of the video (a warning says so).
- The thumbnail is `recipe/thumbnail.jpg` when it exists, copied unchanged. Otherwise a 1280x720 JPEG is cut a second
  into the second chapter, for a 16:9 video.

## Platform checks

ffprobe facts are checked before anything is written. With `--platforms`, one failing platform stops the export and
the message lists every failure. Without it, the platforms the video fits are exported and the others are listed as
skipped.

| Platform | Needs |
|---|---|
| `spotify` | MP4 or MOV; one H.264 High video and one AAC-LC stereo audio stream, audio 192 kbit/s or more; at most 25 Mbit/s; 16:9; long form only; at least one ad break |
| `facebook-reel` | H.264 and AAC, 9:16. Over 90 s warns (90 s is the length Reels always take) |
| `facebook-video` | H.264 and AAC, any shape |
| `youtube` | a video stream; the file is used unchanged. A vertical or square video over 180 s warns that it is not a Short |
| `instagram` | H.264 and AAC, at most 15 minutes. A video that is not 9:16, or over 3 minutes, warns that it is not a Reel |
| `tiktok` | H.264 and AAC, at most 10 minutes. A video that is not 9:16 warns |

The Spotify audio check allows for the 190 to 192 kbit/s that ffprobe reports for a 192k AAC encode: it refuses
below 188 kbit/s. A video that is too short for the Spotify break rule (no pause between sentences from 2:00 to the
last minute) fails with that reason.

Exit status 0 on success, 2 when the input cannot be used (the message says what to change). Needs ffmpeg and ffprobe;
standard library only. The tests (`tools-test export`) build small synthetic videos with ffmpeg.
