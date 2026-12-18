# Repository configuration

Checked on: 2026-10-22. Settings on GitHub may change after this date.

| Area | Configuration |
| --- | --- |
| Visibility and licence | Public, MIT, main branch `main` |
| Main branch | Pull request required; no external approval needed; open review conversations must be resolved |
| Required checks | `Python 3.12 / ubuntu-latest` and `Python 3.12 / windows-latest`, branch must be up to date with the base |
| Protection scope | Applies to administrators too; force push and deleting `main` are blocked |
| Secrets | GitHub secret scanning and push protection enabled |
| Dependencies | Dependabot alerts enabled; automatic security updates are not enabled |
| Actions | Default token read-only; automatic PR approval by workflows disabled |
| Workflow dependencies | Actions in use are pinned to specific commit SHAs |
| Publishing | Only the release job has write access; a new version tag creates a draft with ZIP and SHA-256 file after the checks |
| Copilot environment | A separate read-only setup workflow prepares the Python/PDF dependencies; the GitHub skill entry points to the binding root file |

## ECC integration

ECC comments on the PR checks but reports a missing permission to publish its own GitHub checks. That would need the app operator to provide "Checks: read and write" and the installation owner to approve the change. This permission was not extended. ECC comments are therefore not required status checks; the two GitHub Actions checks that are actually published protect the merge.

## Release verification

Before a tag, the checks for the exact release commit must be green. After the release job, download the ZIP and `SHA256SUMS` from GitHub again, check the ZIP hash and compare every contained file byte by byte with the tag. Only then publish the draft and read the public release and its assets back. Do not move existing version tags.

## Manual release start from v1.5.0

The existing release action also supports `workflow_dispatch` with a version such as `v1.5.0`. It is started on `main` after the required CI has passed. It checks the version, self-test, platform test, vault and file hashes, then sets a new tag on the exact workflow commit and creates the ZIP, SHA-256 file and draft. Existing tags are not overwritten. Write access stays limited to the existing release job. Afterwards, still download and compare byte by byte with the tag before the draft is published.
