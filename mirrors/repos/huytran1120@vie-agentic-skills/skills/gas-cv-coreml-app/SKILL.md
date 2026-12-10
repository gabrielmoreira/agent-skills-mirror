---
name: gas-cv-coreml-app
description: Use for /gas-cv-coreml-app. Use when putting a Core ML vision model in an iOS or macOS app.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Core ML app

The conversion is `gas-cv-export-runtimes` (`format=coreml` on a Mac that has the toolchain). This skill is the app.

## App

Add the `.mlmodel` or `.mlpackage` to the Xcode target. Load it with the generated class or `MLModel(contentsOf:)`. The input image size and color space are the ones in the model description. Do not resize in the app to a different side length than export.

Run the same images as desktop val on a device, not only the simulator (`gas-cv-metrics`). A simulator FPS is not the phone.

Camera frames are oriented. Apply the buffer's orientation before inference or the boxes will be rotated. People in the camera follow `gas-cv-consent`.

## Checklist

- [ ] Converted on a Mac with the toolchain
- [ ] Input size matches export
- [ ] Device val, not only the simulator
- [ ] Orientation handled
