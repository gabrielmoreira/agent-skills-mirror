# Check a captioned export

Use this check when a composition ships a separate SRT or WebVTT file. For captions burned into the video, inspect the rendered frames and playback at each target ratio.

## Check cue boundaries

Probe the **video stream** to get the duration of the delivered cut. Probe the matching sidecar to read the cue start and duration in seconds.

```sh
ffprobe -v error -select_streams v:0   -show_entries stream=duration,width,height,avg_frame_rate -of json preview.mp4
ffprobe -v error -show_entries packet=pts_time,duration_time   -of json review.srt
```

On a 4.000 s cut, a cue starting at 1.450 s with a duration of 2.450 s ends at 3.900 s and fits. If the same cue lasts 2.650 s, it ends at 4.100 s and must be reviewed. Correct or split the cue at a speech boundary, or keep the intended final frame longer. Re-export the pair and repeat the check. If the video stream does not report a duration, confirm the exact render frame count and frame rate before judging the sidecar.

Flag empty sidecars, non-positive durations and unintended overlap. Timing checks do not measure transcription accuracy. Play the clip at its intended size and compare captions against speech, especially names, numbers and words around cuts. Review each aspect ratio independently for overlaps with lower thirds or cropped content.

## Check the static alternative

For an autoplaying web preview, honor `prefers-reduced-motion: reduce` by showing a still or short frame sequence instead. Preserve the essential message and provide a clearly labeled link or button for the captioned, controllable video. Check the reduced-motion path with the OS or browser emulation enabled, using keyboard navigation. If the web player loads a sidecar, supply WebVTT and verify that the track can be enabled.

This check runs locally with FFprobe. It needs a local cut and its matching sidecar.
