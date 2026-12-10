---
name: gas-cv-depth-pointcloud
description: Use for /gas-cv-depth-pointcloud. Use when estimating monocular depth with Depth Anything or working with point clouds in Open3D.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Depth and point clouds

Relative depth says "closer or farther". Metric depth says metres. Do not use a relative map as a measurement.

## Depth Anything V2 (Transformers)

```bash
pip install -U transformers accelerate pillow
```

```python
from transformers import pipeline
from PIL import Image

pipe = pipeline(
    "depth-estimation",
    model="depth-anything/Depth-Anything-V2-Small-hf",
)
image = Image.open("scene.jpg").convert("RGB")
out = pipe(image)
depth_vis = out["depth"]             # PIL preview
depth_tensor = out["predicted_depth"]  # model resolution, not metres by default
```

Docs: https://huggingface.co/docs/transformers/model_doc/depth_anything_v2

- `Depth-Anything-V2-*-hf` checkpoints are **relative** unless the id says Metric (`Depth-Anything-V2-Metric-Indoor-*` or `Outdoor`).
- Metric indoor and outdoor checkpoints are not interchangeable. A outdoor metric model on a desk will not be in room-scale metres.
- The tensor is not the same size as the image until you resize it. Use the image processor `post_process_depth_estimation` path from the model card when you need pixel alignment.
- `predicted_depth` from the pipeline is not automatically metres on the relative checkpoints. Read the card before multiplying by a constant you made up.

MiDaS is the older relative family (`intel/dpt-large` and similar). Prefer Depth Anything V2 unless the project already pinned MiDaS.

## Open3D point clouds

```bash
pip install open3d
```

```python
import open3d as o3d

pcd = o3d.io.read_point_cloud("scan.ply")
if pcd.is_empty():
    raise RuntimeError("no points")
pcd = pcd.voxel_down_sample(voxel_size=0.01)  # metres, if the file is metres
pcd, ind = pcd.remove_statistical_outlier(nb_neighbors=20, std_ratio=2.0)
```

- `voxel_size` uses the file's units. A scan in millimetres with `voxel_size=0.01` deletes almost everything, or keeps everything, depending on scale. Check the bounding box:

```python
print(pcd.get_axis_aligned_bounding_box())
```

- Registration: `o3d.pipelines.registration.registration_icp` needs an initial transform that is already close. ICP will not find a 180 degree flip.
- Depth image to cloud: `o3d.geometry.PointCloud.create_from_depth_image` needs intrinsics (`o3d.camera.PinholeCameraIntrinsic`). Without the real focal length the cloud is a qualitative shape, not a measurement. Get intrinsics from calibration (`gas-cv-opencv`) or the sensor datasheet.

## Fusion of monocular depth and a cloud

A monocular metric model and a lidar are different sensors. Align them with a known scale and extrinsics before you claim a fused measurement. If you do not have extrinsics, show them as separate outputs.

## Checklist

- [ ] Relative vs metric named
- [ ] Indoor vs outdoor metric checkpoint matches the scene
- [ ] Point units checked via the bounding box
- [ ] Intrinsics present before a depth image becomes metres
- [ ] No invented scale factor
