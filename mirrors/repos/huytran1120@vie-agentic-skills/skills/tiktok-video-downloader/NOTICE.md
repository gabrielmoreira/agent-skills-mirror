# Notice for tiktok-video-downloader

Required Notice: Copyright (c) 2026 bachdyon (https://github.com/bachdyon)

License: [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) (see bundled `LICENSE`).
For commercial licensing, contact the author at https://github.com/bachdyon.

## Provenance

- Upstream repository: [`VagabondKingsman/video-automator-skills`](https://github.com/VagabondKingsman/video-automator-skills)
- Pinned commit revision: `feec5e62a220fa5e3e86de34c4912cc184bc7406`
- Upstream path: `skills/video_downloader`
- Author: bachdyon (VagabondKingsman)

## VAS Adaptation Notes

- Standardized directory name to kebab-case (`skills/tiktok-video-downloader`) per the Open Agent Skills (`agentskills.io`) specification.
- Renamed from upstream `video-downloader` (`skills/video_downloader`) to `tiktok-video-downloader` in VAS to avoid colliding with existing `skills/video-downloader`.
- Colocated upstream `skills/_shared/pipeline_utils.py` into `scripts/pipeline_utils.py` where scripts import `pipeline_utils`, enabling standalone `--mode link` and `--mode copy` installations.
- Installation via `./vas install` only links or copies static files and writes `.vas-manifest.json`; no scripts, package installs, or network requests run during installation.
