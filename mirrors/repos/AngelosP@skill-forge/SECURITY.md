# Security policy

Last updated: 2026-12-05

## Report a vulnerability

Use [GitHub private vulnerability reporting](https://github.com/AngelosP/skill-forge/security/advisories/new) to report a suspected vulnerability privately to the maintainer. Do not open a public issue or post exploit details in a discussion.

Include:

- the Skillforge version or source commit, and your Windows and Node versions;
- the expected and observed behavior;
- a minimal reproduction and the potential impact.

Remove credentials, private paths and personal data from logs and fixtures before sharing them. Do not attach a full run folder without checking its contents.

## Security boundaries

Skillforge's model sessions are policed, not operating-system sandboxes. Read the tool's [security documentation](tools/copilot-skill-creator/docs/security.md) for its trust boundaries, permission checks, redaction limits and treatment of untrusted skills.

Official CLI downloads come from [GitHub Releases](https://github.com/AngelosP/skill-forge/releases), not the npm registry. Compare a downloaded tarball with the release's `SHA256SUMS` before installing it. A matching checksum confirms the downloaded bytes, not that an untrusted skill is safe.
