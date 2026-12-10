---
name: gas-cv-recipe-site-camera
description: Use for /gas-cv-recipe-site-camera. Use when placing an authorized site camera for intrusion or occupancy alerts, with privacy limits and no covert identification.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Site camera

A camera on a site the operator controls: a door, a yard, a shop floor. The product is an alert or a count. It is not a covert identification system.

## Limits

- Purpose, notice where the law requires it, and a retention limit. Default is short.
- Faces are blurred in stored video unless a separate, explicit enrollment exists under `gas-cv-faces`. This recipe does not enroll anyone.
- Do not track a person off the site, and do not join this camera to a plate reader (`gas-cv-recipe-traffic`) to name someone.
- Refuse a request whose purpose is following a private individual.

## Order

1. Mount and exposure so the zone of interest is in frame. A model will not see around a column.
2. Person or vehicle boxes (`gas-cv-detection`) inside a polygon zone. The zone is config.
3. Occupancy is `gas-cv-counting` with a tracker id, not raw boxes per frame.
4. False alarms are the metric that matters on a quiet night. Report precision at the operating threshold (`gas-cv-calibration`) on a held-out night.
5. A new camera angle is `gas-cv-domain-shift`.

## Checklist

- [ ] Purpose and retention written
- [ ] Stored faces blurred by default
- [ ] Zone polygon is data, not a hardcoded crop
- [ ] Precision on a held-out night, not a daytime demo
