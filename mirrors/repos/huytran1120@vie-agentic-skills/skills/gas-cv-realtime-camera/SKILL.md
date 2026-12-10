---
name: gas-cv-realtime-camera
description: Use for /gas-cv-realtime-camera. Use when capturing a webcam, RTSP, or other live video stream for vision inference, including frame drops, threading, GStreamer, and latency.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Live camera pipelines

A live loop shows the newest frame it can finish. It does not queue a backlog of stale frames.

## Contract

1. Capture on one thread (or a GStreamer appsink with `drop=true`).
2. Inference reads the latest frame and a monotonic timestamp.
3. If inference is slower than the camera, drop frames. Do not grow a queue.
4. Log capture FPS and inference FPS separately. They are not the same number.
5. Reconnect when `read()` fails. Cameras and RTSP sessions die.

## OpenCV USB camera

```python
import cv2
import threading

class LatestFrame:
    def __init__(self, index=0):
        self.cap = cv2.VideoCapture(index)
        self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        self.lock = threading.Lock()
        self.frame = None
        self.running = True
        threading.Thread(target=self._loop, daemon=True).start()

    def _loop(self):
        while self.running:
            ok, frame = self.cap.read()
            if not ok:
                continue
            with self.lock:
                self.frame = frame

    def read(self):
        with self.lock:
            return None if self.frame is None else self.frame.copy()
```

`CAP_PROP_BUFFERSIZE` is a hint. Some backends ignore it. The thread overwrite above is the reliable drop policy.

`cv2.imshow` is for a local debug window. A service should not call it.

## RTSP

Prefer a GStreamer pipeline that drops late buffers when GStreamer is installed. Fall back to FFMPEG:

```python
url = "rtsp://user:pass@camera/stream"
cap = cv2.VideoCapture(url, cv2.CAP_FFMPEG)
```

- Put credentials in the environment, then build the URL. Do not commit them.
- TCP (`rtsp_transport=tcp`) when Wi-Fi drops UDP. FFMPEG options can be set with `OPENCV_FFMPEG_CAPTURE_OPTIONS`.
- Decode to the resolution you will infer. A 4K stream decoded to feed a 640 model wastes the CPU.

Example GStreamer (adjust caps to the camera):

```text
rtspsrc location=$RTSP latency=100 ! rtph264depay ! h264parse ! avdec_h264 !
videoconvert ! video/x-raw,format=BGR ! appsink drop=true max-buffers=1 sync=false
```

Open that string with `cv2.VideoCapture(pipeline, cv2.CAP_GSTREAMER)`.

## Raspberry Pi camera

On current Raspberry Pi OS use Picamera2 (`picamera2`), not the retired `picamera` module. Convert the array and the color once:

```python
from picamera2 import Picamera2
picam = Picamera2()
picam.configure(picam.create_video_configuration(main={"size": (1280, 720), "format": "RGB888"}))
picam.start()
rgb = picam.capture_array()
```

Confirm `RGB888` against the installed Picamera2 docs. If the preview looks swapped, fix the conversion in one place.

## Checklist

- [ ] Latest-frame drop, not an unbounded queue
- [ ] Timestamps on frames you measure
- [ ] Reconnect path
- [ ] No `imshow` in the service
- [ ] Credentials out of git
- [ ] Inference model loaded once, outside the loop (`gas-cv-performance`)

People on camera: state the purpose and retention. This skill is for a pipeline you are allowed to run, not covert surveillance.
