#!/usr/bin/env python3
"""Adaptive silhouette outline.

Trace a binary instance mask and stroke a line offset outside it.
Default mask is YOLO-seg person when ultralytics is installed, else MOG2.

  python silhouette_outline.py --self-check
  python silhouette_outline.py --source video.mp4 --output out.mp4 --measure
  python silhouette_outline.py --source 0 --mask mog2 --offset 8 --show

See SKILL.md for MediaPipe, RVM, and SAM 2. This file does not identify people.
"""

from __future__ import annotations

import argparse
import math
import os
import sys
from dataclasses import dataclass, field

import cv2
import numpy as np


def smoothing_factor(t_e: float, cutoff: float) -> float:
    r = 2.0 * math.pi * cutoff * t_e
    return r / (r + 1.0)


class OneEuroFilter:
    """Scalar One Euro filter (Casiez, Roussel, Vogel, CHI 2012)."""

    def __init__(self, min_cutoff: float = 1.0, beta: float = 0.01, d_cutoff: float = 1.0) -> None:
        self.min_cutoff = min_cutoff
        self.beta = beta
        self.d_cutoff = d_cutoff
        self.x_prev: float | None = None
        self.dx_prev = 0.0
        self.t_prev: float | None = None

    def __call__(self, t: float, x: float) -> float:
        if self.t_prev is None or self.x_prev is None:
            self.t_prev = t
            self.x_prev = x
            return x
        t_e = max(t - self.t_prev, 1e-3)
        a_d = smoothing_factor(t_e, self.d_cutoff)
        dx = (x - self.x_prev) / t_e
        dx_hat = a_d * dx + (1.0 - a_d) * self.dx_prev
        cutoff = self.min_cutoff + self.beta * abs(dx_hat)
        a = smoothing_factor(t_e, cutoff)
        x_hat = a * x + (1.0 - a) * self.x_prev
        self.x_prev = x_hat
        self.dx_prev = dx_hat
        self.t_prev = t
        return x_hat


@dataclass
class Track:
    track_id: int
    mask: np.ndarray
    missed: int = 0
    hits: int = 1
    last_raw_count: int = 0
    point_filters: list[OneEuroFilter] = field(default_factory=list)
    resampled: np.ndarray | None = None


def parse_bgr(text: str) -> tuple[int, int, int]:
    parts = [int(p) for p in text.split(",")]
    if len(parts) != 3:
        raise argparse.ArgumentTypeError("color must be B,G,R")
    return parts[0], parts[1], parts[2]


def contours_of(mask: np.ndarray) -> tuple[list[np.ndarray], np.ndarray | None]:
    found = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    # OpenCV 4 returns (contours, hierarchy).
    if len(found) == 3:
        _image, contours, hierarchy = found
    else:
        contours, hierarchy = found
    hier = None if hierarchy is None else hierarchy[0]
    return list(contours), hier


def dilate_outside(mask: np.ndarray, offset_px: int) -> np.ndarray:
    if offset_px <= 0:
        return mask.copy()
    k = 2 * int(offset_px) + 1
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.dilate(mask, kernel)


def offset_distance_px(source_mask: np.ndarray, contour: np.ndarray) -> float:
    """Median distance from contour pixels to the source foreground."""
    if contour is None or len(contour) == 0:
        return float("nan")
    # distanceTransform measures distance to the nearest zero.
    # Zero on the person, 255 outside, so background pixels report
    # how far they are from the silhouette.
    outside = np.where(source_mask > 0, np.uint8(0), np.uint8(255))
    dist = cv2.distanceTransform(outside, cv2.DIST_L2, 5)
    pts = contour.reshape(-1, 2)
    h, w = dist.shape
    vals = []
    for x, y in pts:
        xi = int(np.clip(x, 0, w - 1))
        yi = int(np.clip(y, 0, h - 1))
        vals.append(float(dist[yi, xi]))
    if not vals:
        return float("nan")
    return float(np.median(vals))


def resample_closed(contour: np.ndarray, count: int) -> np.ndarray:
    pts = contour.reshape(-1, 2).astype(np.float64)
    if len(pts) == 0:
        return np.zeros((0, 2), np.float64)
    if len(pts) == 1 or count < 2:
        return np.repeat(pts[:1], count, axis=0)
    closed = np.vstack([pts, pts[:1]])
    seg = np.linalg.norm(np.diff(closed, axis=0), axis=1)
    perimeter = float(seg.sum())
    if perimeter < 1e-6:
        return np.repeat(pts[:1], count, axis=0)
    targets = np.linspace(0.0, perimeter, count, endpoint=False)
    cum = np.concatenate([[0.0], np.cumsum(seg)])
    out = np.empty((count, 2), np.float64)
    j = 0
    for i, target in enumerate(targets):
        while j < len(seg) - 1 and cum[j + 1] < target:
            j += 1
        span = max(cum[j + 1] - cum[j], 1e-9)
        t = (target - cum[j]) / span
        out[i] = closed[j] * (1.0 - t) + closed[j + 1] * t
    return out


def filter_resampled(track: Track, samples: np.ndarray, t: float) -> np.ndarray:
    if samples.shape[0] == 0:
        return samples
    # Two filters per point (x and y). Rebuild only when the count changes.
    if len(track.point_filters) != 2 * len(samples):
        track.point_filters = [OneEuroFilter() for _ in range(2 * len(samples))]
    smoothed = np.empty_like(samples)
    for i, (x, y) in enumerate(samples):
        smoothed[i, 0] = track.point_filters[2 * i](t, float(x))
        smoothed[i, 1] = track.point_filters[2 * i + 1](t, float(y))
    track.resampled = smoothed
    return smoothed


def draw_outline(
    frame: np.ndarray,
    contour: np.ndarray,
    color: tuple[int, int, int],
    thickness: int,
    glow: int,
) -> None:
    if contour is None or len(contour) < 3:
        return
    poly = np.round(contour).astype(np.int32).reshape(-1, 1, 2)
    if glow > 0:
        layer = np.zeros_like(frame)
        cv2.drawContours(layer, [poly], -1, color, thickness + glow, lineType=cv2.LINE_AA)
        layer = cv2.GaussianBlur(layer, (0, 0), sigmaX=glow)
        cv2.addWeighted(layer, 0.85, frame, 1.0, 0, frame)
    cv2.drawContours(frame, [poly], -1, color, thickness, lineType=cv2.LINE_AA)


def mask_iou(a: np.ndarray, b: np.ndarray) -> float:
    inter = np.logical_and(a > 0, b > 0).sum()
    union = np.logical_or(a > 0, b > 0).sum()
    if union == 0:
        return 0.0
    return float(inter) / float(union)


def associate(tracks: list[Track], masks: list[np.ndarray], iou_min: float) -> list[tuple[int | None, np.ndarray]]:
    """Greedy IoU match. Returns (track index or None, mask) in mask order."""
    if not tracks:
        return [(None, m) for m in masks]
    pairs: list[tuple[float, int, int]] = []
    for ti, track in enumerate(tracks):
        for mi, mask in enumerate(masks):
            score = mask_iou(track.mask, mask)
            if score >= iou_min:
                pairs.append((score, ti, mi))
    pairs.sort(reverse=True)
    used_t: set[int] = set()
    used_m: set[int] = set()
    match: dict[int, int] = {}
    for score, ti, mi in pairs:
        if ti in used_t or mi in used_m:
            continue
        used_t.add(ti)
        used_m.add(mi)
        match[mi] = ti
    out: list[tuple[int | None, np.ndarray]] = []
    for mi, mask in enumerate(masks):
        out.append((match.get(mi), mask))
    return out


def warp_mask(prev: np.ndarray, flow: np.ndarray) -> np.ndarray:
    h, w = prev.shape[:2]
    grid_x, grid_y = np.meshgrid(np.arange(w), np.arange(h))
    map_x = (grid_x + flow[..., 0]).astype(np.float32)
    map_y = (grid_y + flow[..., 1]).astype(np.float32)
    warped = cv2.remap(prev, map_x, map_y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    return (warped >= 127).astype(np.uint8) * 255


def smooth_mask(prev: np.ndarray | None, new: np.ndarray, prev_gray: np.ndarray | None, gray: np.ndarray, mode: str, new_weight: float) -> np.ndarray:
    if prev is None or mode == "none":
        return new
    base = prev
    if mode == "flow" and prev_gray is not None:
        small_prev = cv2.resize(prev_gray, (0, 0), fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        small_now = cv2.resize(gray, (0, 0), fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        flow = cv2.calcOpticalFlowFarneback(small_prev, small_now, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        flow = cv2.resize(flow, (gray.shape[1], gray.shape[0])) * 2.0
        base = warp_mask(prev, flow)
        if mask_iou(base, new) < 0.2:
            return new
    blended = (1.0 - new_weight) * base.astype(np.float32) + new_weight * new.astype(np.float32)
    return (blended >= 127).astype(np.uint8) * 255


def mog2_masks(subtractor: cv2.BackgroundSubtractor, frame: np.ndarray) -> list[np.ndarray]:
    fg = subtractor.apply(frame)
    fg = np.where(fg == 255, 255, 0).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, kernel)
    # One foreground for the whole frame. Split into components so ids exist.
    n, labels, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    masks = []
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 400:
            continue
        layer = np.where(labels == i, np.uint8(255), np.uint8(0))
        masks.append(layer)
    return masks


def yolo_masks(model: object, frame: np.ndarray, conf: float) -> list[np.ndarray]:
    result = model.predict(frame, verbose=False, classes=[0], conf=conf)[0]
    if result.masks is None:
        return []
    h, w = result.orig_shape
    masks = []
    classes = result.boxes.cls.tolist() if result.boxes is not None else []
    for poly, cls in zip(result.masks.xy, classes):
        if int(cls) != 0 or len(poly) < 3:
            continue
        layer = np.zeros((h, w), np.uint8)
        cv2.fillPoly(layer, [np.round(poly).astype(np.int32)], 255)
        masks.append(layer)
    return masks


def render_instances(
    frame: np.ndarray,
    tracks: list[Track],
    t: float,
    offset_px: int,
    thickness: int,
    color: tuple[int, int, int],
    glow: int,
    point_count: int,
    measure: bool,
) -> tuple[list[np.ndarray], list[float]]:
    drawn: list[np.ndarray] = []
    distances: list[float] = []
    for track in tracks:
        if track.hits < 2:
            continue
        if track.missed > 0:
            if track.resampled is not None:
                draw_outline(frame, track.resampled, color, thickness, glow)
                drawn.append(track.resampled)
            continue
        outer = dilate_outside(track.mask, offset_px)
        contours, _hier = contours_of(outer)
        if not contours:
            continue
        contour = max(contours, key=cv2.contourArea)
        raw_n = len(contour)
        if track.last_raw_count and abs(raw_n - track.last_raw_count) / track.last_raw_count > 0.5:
            track.point_filters = []
        track.last_raw_count = raw_n
        samples = resample_closed(contour, point_count)
        smoothed = filter_resampled(track, samples, t)
        draw_outline(frame, smoothed, color, thickness, glow)
        drawn.append(smoothed)
        if measure:
            distances.append(offset_distance_px(track.mask, np.round(smoothed).astype(np.int32)))
    return drawn, distances


def step_tracks(
    tracks: list[Track],
    masks: list[np.ndarray],
    next_id: int,
    smooth: str,
    prev_gray: np.ndarray | None,
    gray: np.ndarray,
    new_weight: float,
) -> tuple[list[Track], int]:
    paired = associate(tracks, masks, iou_min=0.3)
    used: set[int] = set()
    updated: list[Track] = []
    for ti, mask in paired:
        if ti is None:
            updated.append(Track(track_id=next_id, mask=mask))
            next_id += 1
            continue
        used.add(ti)
        track = tracks[ti]
        track.mask = smooth_mask(track.mask, mask, prev_gray, gray, smooth, new_weight)
        track.missed = 0
        track.hits += 1
        updated.append(track)
    for ti, track in enumerate(tracks):
        if ti in used:
            continue
        track.missed += 1
        if track.missed <= 5:
            updated.append(track)
    return updated, next_id


def self_check() -> None:
    canvas = np.zeros((220, 220), np.uint8)
    cv2.circle(canvas, (110, 110), 50, 255, thickness=-1)
    offset = 12
    outer = dilate_outside(canvas, offset)
    contours, _ = contours_of(outer)
    contour = max(contours, key=cv2.contourArea)
    dist = offset_distance_px(canvas, contour)
    if not (offset - 2.0 <= dist <= offset + 2.0):
        raise SystemExit(f"self-check offset median {dist:.2f} px, expected about {offset}")

    # Two disks, then a small move. Ids must stick.
    def disk(cx: int) -> np.ndarray:
        layer = np.zeros((120, 240), np.uint8)
        cv2.circle(layer, (cx, 60), 20, 255, thickness=-1)
        return layer

    tracks, next_id = step_tracks([], [disk(60), disk(180)], 1, "none", None, np.zeros((120, 240), np.uint8), 1.0)
    tracks, next_id = step_tracks(tracks, [disk(66), disk(186)], next_id, "none", None, np.zeros((120, 240), np.uint8), 1.0)
    ids = sorted(t.track_id for t in tracks if t.missed == 0)
    if ids != [1, 2]:
        raise SystemExit(f"self-check ids {ids}, expected [1, 2]")
    print(f"self-check ok: offset median {dist:.2f} px (target {offset}), ids {ids}")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Draw an offset silhouette outline.")
    parser.add_argument("--self-check", action="store_true")
    parser.add_argument("--source", default="0", help="Camera index or a video path")
    parser.add_argument("--mask", choices=("auto", "yolo", "mog2"), default="auto")
    parser.add_argument("--output", default="", help="mp4 path. Alpha is not stored in mp4v.")
    parser.add_argument("--alpha-dir", default="", help="Directory of BGRA PNGs")
    parser.add_argument("--offset", type=int, default=8)
    parser.add_argument("--thickness", type=int, default=2)
    parser.add_argument("--color", type=parse_bgr, default=(0, 255, 255))
    parser.add_argument("--glow", type=int, default=0)
    parser.add_argument("--smooth", choices=("ema", "flow", "none"), default="flow")
    parser.add_argument("--new-weight", type=float, default=0.35)
    parser.add_argument("--points", type=int, default=128)
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--measure", action="store_true")
    parser.add_argument("--show", action="store_true")
    parser.add_argument("--weights", default="yolo26n-seg.pt")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if args.self_check:
        self_check()
        return 0

    source: int | str
    source = int(args.source) if args.source.isdigit() else args.source
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        print(f"cannot open {args.source}", file=sys.stderr)
        return 1

    mode = args.mask
    model = None
    subtractor = None
    if mode == "auto":
        try:
            from ultralytics import YOLO

            model = YOLO(args.weights)
            mode = "yolo"
        except Exception as exc:
            print(f"YOLO unavailable ({exc}); using MOG2", file=sys.stderr)
            mode = "mog2"
    if mode == "yolo" and model is None:
        from ultralytics import YOLO

        model = YOLO(args.weights)
    if mode == "mog2":
        subtractor = cv2.createBackgroundSubtractorMOG2(history=500, varThreshold=16, detectShadows=False)

    writer = None
    if args.alpha_dir:
        os.makedirs(args.alpha_dir, exist_ok=True)

    tracks: list[Track] = []
    next_id = 1
    prev_gray = None
    index = 0
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        if mode == "yolo":
            masks = yolo_masks(model, frame, args.conf)
        else:
            masks = mog2_masks(subtractor, frame)
        tracks, next_id = step_tracks(tracks, masks, next_id, args.smooth, prev_gray, gray, args.new_weight)
        drawn, distances = render_instances(
            frame, tracks, index / fps, args.offset, args.thickness, args.color, args.glow, args.points, args.measure
        )
        if args.measure and distances:
            med = float(np.median(distances))
            print(f"frame {index} offset median {med:.2f} px target {args.offset}")
        if args.output:
            if writer is None:
                h, w = frame.shape[:2]
                writer = cv2.VideoWriter(args.output, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
            writer.write(frame)
        if args.alpha_dir:
            bgra = np.zeros((frame.shape[0], frame.shape[1], 4), np.uint8)
            ink = (args.color[0], args.color[1], args.color[2], 255)
            for contour in drawn:
                poly = np.round(contour).astype(np.int32).reshape(-1, 1, 2)
                if len(poly) < 3:
                    continue
                cv2.drawContours(bgra, [poly], -1, ink, args.thickness, lineType=cv2.LINE_AA)
            cv2.imwrite(os.path.join(args.alpha_dir, f"{index:06d}.png"), bgra)
        if args.show:
            cv2.imshow("silhouette", frame)
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break
        prev_gray = gray
        index += 1

    cap.release()
    if writer is not None:
        writer.release()
    if args.show:
        cv2.destroyAllWindows()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
