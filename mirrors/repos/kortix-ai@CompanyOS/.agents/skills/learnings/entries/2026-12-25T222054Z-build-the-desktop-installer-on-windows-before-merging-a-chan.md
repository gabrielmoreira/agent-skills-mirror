---
recorded: 2026-12-25T22:20:54Z
incident_date: 2026-12-24
---
# Build the desktop installer on Windows before merging a change to its toolchain

**Rule:** Dispatch the Desktop workflow (`desktop.yml`) from the branch and wait for its `windows-x64` job before you merge a change to the electron-builder toolset, the NSIS options or the signing steps. A cross-build on Linux or macOS runs another compiler launcher.

**Trigger surface:** `apps/desktop-electron/electron-builder.yml`, electron-builder upgrades, and the desktop build steps of `deploy-prod.yml` and `desktop.yml`.

**Incident:** 2026-12-24, v0.18.28. #14866 set the NSIS toolset to `1.2.1` (NSIS 3.12) and was tested with a cross-build only. On Windows that toolset starts makensis through a `.cmd` wrapper, and the prod build stopped with "unterminated string parsing line". The release went out with no Windows installer and no `latest.yml`. The prod roll itself was healthy, so nobody noticed until the next release. The toolset is back to the default.

**Enforcement:** None before the merge yet. TODO: a pull request that changes `electron-builder.yml` runs the `windows-x64` build. After a release, step 9 of the kortix-release skill counts 24 GitHub Release assets: look for `Kortix-Setup-<version>.exe` and `latest.yml` by name.
