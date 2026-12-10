---
name: gas-cv-silhouette-outline
description: Use for /gas-cv-silhouette-outline. Use when drawing a real-time or offline outline just outside the exact silhouette of a moving person or object, from a per-frame mask, without identifying who they are.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Silhouette outline

Trace the visible outline and stroke a line outside it. This is not a pose skeleton (`gas-cv-pose`) and not face recognition (`gas-cv-faces`). Use video the operator is allowed to process.

Reference script: `silhouette_outline.py` in this folder. It installs with the skill (`.py` is copied). Run `python silhouette_outline.py --self-check` before trusting a camera.

## Default path

| Need | Mask source | Why |
|---|---|---|
| People, instances, IDs, a normal GPU or CPU | Ultralytics YOLO-seg, COCO person class (`yolo26n-seg.pt`) | Separate instances, so two people do not share one outline |
| People, on-device, one merged foreground is acceptable | MediaPipe Image Segmenter, selfie model | Light. All people in frame become one mask |
| Hair and motion blur, GPU available | Robust Video Matting (RVM) | Alpha is finer than a boxy seg mask. State is recurrent |
| An arbitrary object from a click or a box | SAM 2 video (`gas-cv-segmentation`) | Propagate the prompt. Do not `pip install sam2` |
| Static camera, any motion, no weights | `createBackgroundSubtractorMOG2` | Fast and coarse. Shadows and camera motion become false outlines |

Start with YOLO-seg unless the device cannot load it. Fall back to MOG2 only to prove the stroke, then replace the mask. RVM is the upgrade when the YOLO contour cuts through hair.

## Masks

YOLO-seg. `masks.xy` is already in original-image pixels. Rasterize that polygon, then run your own contour. Do not resize `masks.data` with a plain `cv2.resize` onto the frame: that tensor is the letterboxed network grid.

```python
from ultralytics import YOLO
model = YOLO("yolo26n-seg.pt")
result = model.predict(frame, verbose=False, classes=[0])[0]
h, w = result.orig_shape
for poly, cls in zip(result.masks.xy, result.boxes.cls.tolist()):
    if int(cls) != 0 or len(poly) < 3:
        continue
    layer = np.zeros((h, w), np.uint8)
    cv2.fillPoly(layer, [np.round(poly).astype(np.int32)], 255)
```

The YOLO polygon is a little simpler than a pixel mask. For hair, do not use it.

MediaPipe Tasks, not `mp.solutions` (removed in 0.10.31+). Download the selfie segmenter `.tflite` named on the Image Segmenter model page and pass the path. Guide: https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter

```python
import mediapipe as mp
options = mp.tasks.vision.ImageSegmenterOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path="selfie_segmenter.tflite"),
    running_mode=mp.tasks.vision.RunningMode.VIDEO,
    output_confidence_masks=True,
    output_category_mask=False,
)
with mp.tasks.vision.ImageSegmenter.create_from_options(options) as segmenter:
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
    result = segmenter.segment_for_video(mp_image, timestamp_ms)
    conf = np.squeeze(result.confidence_masks[0].numpy_view())
    mask = (conf >= 0.5).astype(np.uint8) * 255
```

`timestamp_ms` must increase. One confidence mask is the whole foreground, not one person.

RVM. Pin the repo https://github.com/PeterL1n/RobustVideoMatting and keep `rec` across frames. Reset `rec` on a cut.

```python
model = torch.hub.load("PeterL1n/RobustVideoMatting", "mobilenetv3").eval()
rec = [None] * 4
src = torch.from_numpy(rgb).permute(2, 0, 1).float().div_(255).unsqueeze(0)
with torch.no_grad():
    _fgr, pha, *rec = model(src, *rec, downsample_ratio=0.25)
mask = (pha[0, 0].cpu().numpy() >= 0.5).astype(np.uint8) * 255
```

If that call raises, open `inference.py` in the commit you loaded. Do not invent a new forward signature. `downsample_ratio` stays constant for a shot.

SAM 2. First frame: a box or points (`gas-cv-segmentation`). Later frames: the propagated mask becomes one instance. A new click is a new track, not a silent edit of the old id.

MOG2. `detectShadows=False`. Learn the background on an empty plate if you can. A moving camera invalidates it. One mask for the whole frame, so no per-person id.

## Exact outline, then a line outside

1. Binary mask, 0 or 255, uint8. Close tiny holes you do not want (a 3x3 close). Do not blur the mask before the contour if you care about fingers.
2. Source contour, no simplification:

```python
contours, hierarchy = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
```

OpenCV 4 returns two values. `CHAIN_APPROX_SIMPLE` deletes the edge you are trying to trace. `RETR_EXTERNAL` drops holes (the gap between an arm and the torso). Keep `RETR_CCOMP` and use hierarchy: parent `-1` is an outer silhouette. A child is a hole.

3. Subpixel. `cornerSubPix` is for sparse corners, not this curve. Upsample the mask 2x with nearest neighbor, run `findContours`, divide the points by 2. That is the refinement.
4. Outward offset by `offset_px`. Dilate each instance on its own so two people do not fuse:

```python
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * offset_px + 1, 2 * offset_px + 1))
outer = cv2.dilate(mask, kernel)
band_contours, _ = cv2.findContours(outer, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
```

The dilated contour is the iso-line about `offset_px` outside the original edge, including concave parts, without a hand-rolled normal that crosses itself. A distance-transform check belongs in the verify section. Do not draw the source contour and call it offset.

5. Stroke. `cv2.drawContours(..., thickness, lineType=cv2.LINE_AA)`. Glow is a thicker stroke on a black layer, `GaussianBlur`, then `addWeighted`. `LINE_AA` is weak on some builds. If the line looks jagged, draw at 2x and `resize` with `INTER_AREA`.
6. Color and thickness are config, not constants buried in the loop.

Holes: dilation of the person expands the outer boundary and shrinks holes, which is the outward line for both. Do not offset a hole with the same normal as the outer contour or the line falls into the body.

## Temporal stability

Smooth the mask, then re-extract the contour. Do not run a filter on contour index `i` across frames. Topology changes (an arm lifts, two legs cross) renumber the points.

- Track each instance. Greedy IoU is enough to start. Upgrade with `gas-cv-tracking` (ByteTrack) when IDs fragment. MOG2 and the selfie model have nothing to track until you split instances.
- Warp the previous mask with Farneback flow from the previous gray frame, then blend a small step toward the new mask (`0.35` new, `0.65` warped is a start). Flow at half resolution, then upsample the flow. Full-frame Farneback at 1080p will miss a 30 ms budget (`gas-cv-performance`).
- If IoU between the warped mask and the new mask is below about `0.2`, the object jumped or was occluded. Take the new mask and reset that track's filter.
- One Euro filter (Casiez 2012) only after you arc-length resample both contours to the same count and the raw point count did not jump. One filter state per point per track. `min_cutoff` near `1.0`, `beta` near `0.01`. If the count jumps, skip the point filter for that frame.
- Flicker: do not draw a new id until it has been seen for 2 frames. Keep a missing id for a few frames, then drop it. Do not freeze an outline through a long occlusion.
- A cut (hard shot change) resets flow, RVM `rec`, and every track.

## Performance and outputs

- Segment at a lower scale, rasterize the mask at full resolution, and keep the offset in full-resolution pixels so `offset_px` means the same thing on screen.
- Person class only, unless the user named other classes.
- Live preview: `gas-cv-realtime-camera` (drop stale frames). `cv2.imshow` is the debug window, not a service.
- File: `cv2.VideoWriter` with an explicit size and fps. `mp4v` does not store alpha.
- Transparent overlay: write BGRA PNGs (the line, or the line over nothing). A single alpha movie needs ffmpeg (`qtrle` or `prores_ks`), not `VideoWriter`.

## Verify

`python silhouette_outline.py --self-check` draws a disk, offsets it, and checks the median distance from the stroked contour back to the original disk. It also checks that two disks keep their ids when they move a few pixels.

On a real frame:

1. Paint the source mask edge in red and the offset line in green. They must not sit on the same pixels.
2. Distance transform of the inverse mask (0 on the person). Sample the green contour. The median should be within about 2 px of `offset_px`. The script prints this when `--measure` is set.
3. Scrub a clip where an arm lifts and where someone enters. The line should follow the new outline within a couple of frames, not stick to the old arm.
4. Two people walking past: two ids, two strokes, no bridge if the gap is greater than `2 * offset_px`.

## Checklist

- [ ] Mask source named, and instances are separate when the effect is per person
- [ ] Source contour is `CHAIN_APPROX_NONE`
- [ ] Offset is dilation or a distance iso-line, measured, not a thicker stroke on the raw edge
- [ ] Each instance is dilated alone
- [ ] Flow state and RVM `rec` reset on a cut
- [ ] Point filter is skipped when the contour count jumps
- [ ] Alpha export is PNG or an ffmpeg codec that stores alpha
- [ ] `--self-check` passed, and one real clip was measured
