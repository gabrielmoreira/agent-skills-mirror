---
name: gas-cv-faces
description: Use for /gas-cv-faces. Use when detecting faces or matching face embeddings against an enrolled gallery the operator is allowed to process. Use for MediaPipe face tasks and InsightFace. Not for covert identification.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Faces

Two different tasks:

1. **Detection / landmarks:** where is a face, and where are the eyes and mouth.
2. **Recognition:** does this face match an identity in a gallery you were given.

Do the first without storing identity. Do the second only for a purpose the operator is allowed to run (their own access control, a consented dataset, a photo library the user owns).

## Do not

- Build covert identification, stalking tools, or a scraper that names people from public photos.
- Bypass a face-login or liveness check.
- Treat a similarity score as proof of identity. It is a distance you must threshold on a set you measured.
- Ship a gallery of embeddings without a deletion path and a retention limit.

## Detection (MediaPipe Tasks)

`mp.solutions.face_detection` is removed in current MediaPipe. Use the Face Detector task and a downloaded `.task` model.

```python
import mediapipe as mp
from mediapipe.tasks.python import vision

options = vision.FaceDetectorOptions(
    base_options=mp.tasks.BaseOptions(model_asset_path="face_detector.task"),
    min_detection_confidence=0.5,
)
with vision.FaceDetector.create_from_options(options) as detector:
    mp_image = mp.Image.create_from_file("photo.jpg")
    result = detector.detect(mp_image)
```

Guide: https://developers.google.com/edge/mediapipe/solutions/vision/face_detector/python

Landmarks (mesh) are the Face Landmarker task, a different model file. Detection boxes are not a mesh.

## Recognition (enrolled gallery)

InsightFace (`insightface`) is the usual open pipeline: detect, align, embed with an ArcFace model, compare cosine similarity.

```python
from insightface.app import FaceAnalysis

app = FaceAnalysis(name="buffalo_l")
app.prepare(ctx_id=-1)  # -1 CPU, 0 CUDA when the build supports it
faces = app.get(bgr_image)  # InsightFace expects BGR
```

`buffalo_l` is a model pack name documented by InsightFace. If `prepare` cannot download it, follow their model-zoo page for the installed version. Do not invent a pack name.

- Store embeddings, not a second copy of every frame, unless the product needs the frame.
- Same detector and alignment at enroll time and at query time. Mixing two detectors moves the score.
- Threshold: measure false accept and false reject on a hold-out of **your** gallery. A blog's 0.4 is not your threshold.
- One face below the threshold is "unknown", not the nearest celebrity.

## Quality

- Detection: precision and recall on a face box set, or a manual review with the count written down.
- Recognition: TAR at a stated FAR. Do not report only the best pair.

## Checklist

- [ ] Detection and recognition are not confused
- [ ] Purpose and retention stated
- [ ] MediaPipe Tasks, not `mp.solutions`
- [ ] BGR only where InsightFace wants it
- [ ] Threshold measured on the operator's gallery
- [ ] Unknown stays unknown
