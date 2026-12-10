---
name: gas-cv-tracking
description: Use for /gas-cv-tracking. Use when assigning persistent ids to detected objects across video frames with supervision and ByteTrack.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Multi-object tracking

Tracking is detection plus association. It does not find objects the detector missed forever. If the box is wrong, fix `gas-cv-detection` first.

## Current supervision API

`sv.ByteTrack` and `update_with_detections` were removed in supervision 0.31.0. Use the external `trackers` package.

```bash
pip install -U supervision trackers ultralytics
```

```python
import supervision as sv
from trackers import ByteTrackTracker
from ultralytics import YOLO

model = YOLO("yolo26n.pt")
tracker = ByteTrackTracker(track_activation_threshold=0.25, minimum_consecutive_frames=1)
box_annotator = sv.BoxAnnotator()

def callback(frame, _index):
    results = model(frame)[0]
    detections = sv.Detections.from_ultralytics(results)
    detections = tracker.update(detections)
    return box_annotator.annotate(frame.copy(), detections=detections)

sv.process_video("in.mp4", "out.mp4", callback=callback)
```

Docs: https://supervision.roboflow.com/latest/how_to/track_objects/

`tracker.update` expects `detections.confidence`. If it is missing, the tracker cannot run. Do not pass raw boxes with no scores.

Create the tracker once. A new tracker every frame resets every id.

## Tuning

| Argument | Effect |
|---|---|
| `track_activation_threshold` | Higher starts fewer tracks and drops weak boxes. |
| `minimum_consecutive_frames` | Higher waits before showing an id (less flicker, more lag). |
| lost-track buffer (if the installed class exposes it) | Higher survives short occlusions and can also swap ids. |

ByteTrack uses low-score detections for association. That helps occlusion. It also sticks an id to a false box if your detector is noisy. Raise the detector threshold before raising the buffer.

## Identity swaps

- Count ID switches on a clip. MOTA and IDF1 are the formal scores when you have frame-level ids. Do not claim them without a tool run (TrackEval or the equivalent you actually executed).
- Camera cuts need a tracker reset. A hard cut will glue a person to the wrong track.
- Class changes on one track (person becomes a dog) mean the association is using boxes only. Filter by class before `update` if ids must stay in one class.

## Real time

`process_video` is for files. A camera uses `gas-cv-realtime-camera` and calls `tracker.update` on the latest frame only. Skipping frames changes motion. If you drop frames, expect more id switches, and say so.

## Checklist

- [ ] `trackers.ByteTrackTracker`, not `sv.ByteTrack`
- [ ] One tracker instance for the stream
- [ ] Confidence present
- [ ] Reset on cuts
- [ ] ID-switch count or an honest "not scored"
