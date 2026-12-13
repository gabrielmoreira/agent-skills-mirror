---
name: omniline-connect
description: Point a project's package managers and CI at an Omni Line registry, with the access token kept out of the repository. Use whenever the user has an Omni Line instance (a URL like https://registry.example.com/<org>/<registry>/ or an omni_ token) and wants npm, Yarn, pnpm, pip, Poetry, Composer, Docker, Go, Cargo, Maven, RubyGems/Bundler, or Conan to install or publish through it, wants to move a project or CI pipeline from the public registries to Omni Line, or gets 401/403 errors from a package manager talking to Omni Line.
license: MIT
---

# Connect a project to Omni Line

Omni Line is a self-hosted package registry. Each registry lives at
`<base-url>/<org-slug>/<registry-slug>/` (Docker: `<host>/<org-slug>/<registry-slug>/<image>`,
served under `/v2/` by the OCI API). A registry is **hosted** (private packages),
**proxy** (cache of a public registry), or **virtual** (several registries behind
one URL; publishing needs one hosted member marked as the default upload).
Package managers authenticate with a **personal access token** (PAT) that starts
with `omni_`. Browser sign-in and SSO do not work for package managers.

Docs (source of truth for commands): https://omniline.app/llms.txt, with one
Markdown page per ecosystem at `https://omniline.app/docs/registries/<ecosystem>.md`.

## Rules

1. **The token never goes into a committed file.** Committed config holds the URL;
   the token goes in user-level config, an ignored file, or a CI secret named
   `OMNI_LINE_TOKEN`. Do not echo it back, put it in a command you show, or write
   it into a report.
2. **Ask for what you cannot read.** You need the base URL, the org slug (often
   `default`), the registry slug per ecosystem, and whether the user will publish.
   Read them from existing config first; ask for the rest. The user creates the PAT
   in the UI under Profile & PATs ("Allow publishing" only if they publish) and
   enters it themselves.
3. **Show the diff before editing** committed config, and do not commit or push
   unless asked.

## Step 1: Inventory

List the package managers the project uses (manifests and lockfiles), the current
registry settings (`.npmrc`, `.yarnrc.yml`, `pip.conf`, `pyproject.toml`,
`composer.json`, `Gemfile`, `.cargo/config.toml`, `pom.xml`, Dockerfiles), and the
CI files that install packages. Confirm with the user which Omni Line registry each
ecosystem should use. Prefer a **virtual** registry when one exists: one URL serves
internal packages and the proxied public ones, so nothing falls back to the public
registry.

## Step 2: Configure each ecosystem

Follow [references/clients.md](references/clients.md) for the exact project config,
token setup, publish command, and CI snippet per ecosystem. Read only the sections
you need.

## Step 3: Existing lockfiles

Lockfiles keep the URL each package came from, so a project can keep resolving
from the public registry after the switch.

- **npm:** add `replace-registry-host=always` to `.npmrc`, or regenerate the lockfile.
- **Composer:** rewrite dist URLs without changing versions (command in
  [references/clients.md](references/clients.md#composer)).
- **Others:** regenerate the lockfile with the new configuration and review the diff.

Every environment that installs (developers, CI, deploy servers) needs the token
before the new lockfile is merged, or installs fail with 401.

## Step 4: Verify

1. Install or resolve one known package through the registry, and show it came
   from the Omni Line host (for example `npm view <pkg> dist.tarball`).
2. Confirm lockfiles resolve only through Omni Line with the open-source
   [omni-audit](https://github.com/omni-line/omni-audit) CLI:

   ```bash
   omni-audit --agent --only shadow_registry,registry_config --expected-host <omni-line-host> .
   ```

   Any `shadow_registry` finding is a package still resolved from another host; any
   `plaintext_credential` finding is a token that reached a committed file (rotate it).

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| 401 | Missing or wrong token for that host, or the token's config key does not match the URL exactly (npm keys include the path). |
| 403 | The PAT has no access to that registry, publishing without "Allow publishing", or a version blocked by the registry's malicious-package or severity policy. |
| 404 on install | Wrong org or registry slug, or a registry of another kind at that slug. |
| Docker "server gave HTTP response to HTTPS client" | Plain HTTP instance: add it to `insecure-registries` only for local evaluation, and put TLS in front for anything shared. |
| Packages still come from the public registry | Lockfile URLs (Step 3), or an `--extra-index-url` / extra repository left in config. |

## Report

Per ecosystem: the registry URL configured, which files changed (committed) and
which hold the token (user-level or CI secret), the lockfile action, and the
verification result. List what the user still has to do: create or rotate the PAT,
add `OMNI_LINE_TOKEN` to CI, set the token on deploy servers.
