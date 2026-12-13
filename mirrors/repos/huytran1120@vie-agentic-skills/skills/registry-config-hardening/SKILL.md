---
name: registry-config-hardening
description: Audit and fix package-manager registry configuration so internal package names cannot be hijacked from a public registry and registry tokens stay out of the repository. Use whenever the user sets up or reviews a private registry, .npmrc, .yarnrc.yml, pip.conf, --extra-index-url, Poetry or uv sources, Pipfile, composer.json repositories, auth.json, Gemfile sources, .cargo/config.toml, Maven settings.xml, GOPROXY or GOPRIVATE, registry credentials in CI pipelines or Dockerfiles, or asks about dependency confusion, a leaked npm token, or plain-HTTP registries.
license: MIT
---

# Registry config hardening

Most dependency-confusion incidents are configuration, not code: an
`--extra-index-url` that lets a public upload of an internal name win, an internal
npm package with no scope mapping, a Composer repository that falls through to
Packagist, a registry token committed in `.npmrc`. This skill finds those settings,
explains each in one line, and proposes the minimal change that removes the risk.

## Rules

1. **Never print, copy, or move a secret value.** When a token is committed, the
   fix is to rotate it and read it from the environment; deleting the line does not
   remove it from git history. Refer to tokens by file and line only.
2. **Propose, then edit.** Show each change as a diff with its reason and get a yes
   before writing. Config changes alter what every developer and CI job installs.
3. **Do not break installs.** After a change, run the package manager's resolve or
   install in a dry-run or lock-only mode when one exists, and say what you ran.
4. **Find, don't guess, the internal registry.** Use the URLs already in the
   repository. If none exists, the fix is a question for the user, not an invented
   host.

## Step 1: Find the risky settings

Run the offline audit from the repository root (install omni-audit first if needed:
https://raw.githubusercontent.com/omni-line/omni-audit/main/skills/omni-audit/references/install.md):

```bash
omni-audit --agent --only registry_config .
```

It reads `.npmrc`, `.yarnrc.yml`, `.yarnrc`, `pip.conf` / `pip.ini`, requirements
files, `pyproject.toml`, `uv.toml`, `Pipfile`, `composer.json`, `auth.json`,
`Gemfile` / `gems.rb`, `.cargo/config.toml` and `credentials.toml`, Maven
`settings.xml`, Dockerfiles, shell scripts, Makefiles, and CI files (GitHub
Actions, GitLab, Bitbucket, Azure Pipelines, CircleCI, Jenkinsfile). Each finding
has a `kind`:

| `kind` | Risk |
| --- | --- |
| `extra_index` | A resolver merges indexes and installs the highest version it finds (pip `--extra-index-url`, Pipenv `install_search_all_sources`). |
| `unsafe_index_strategy` | uv told to look past the first index that has the package. |
| `non_canonical_repository` | Composer repository with `"canonical": false`, so Packagist is consulted too. |
| `multiple_global_sources` | Gemfile with more than one global `source`. |
| `plaintext_credential` | Registry token or password written in a file. |
| `insecure_transport` | Registry over plain HTTP or with TLS verification off. |

Then check what the tool does not cover, by reading the files yourself:

- **npm:** internal packages without a scope, or a scope used internally with no
  `@scope:registry=` line. An unscoped internal name can be registered by anyone
  on npmjs.com.
- **Go:** private module paths not covered by `GOPRIVATE` (in the environment, CI,
  or `go env -w`), which sends their names to `proxy.golang.org` and
  `sum.golang.org`.
- **Docker:** `FROM` lines with unqualified internal image names, which resolve
  against Docker Hub.

## Step 2: Fix, ecosystem by ecosystem

Read only the reference for the ecosystems you found:

- [references/npm.md](references/npm.md): npm, Yarn, pnpm (`.npmrc`, `.yarnrc.yml`)
- [references/python.md](references/python.md): pip, uv, Poetry, Pipenv
- [references/composer.md](references/composer.md): Composer
- [references/others.md](references/others.md): RubyGems, Cargo, Maven, Go, Docker
- [references/credentials.md](references/credentials.md): committed tokens, CI secrets, plain HTTP

The structural fix behind most of these is **one index per ecosystem** that serves
both internal and public packages, with internal names resolved only from it. Any
registry proxy that mirrors the public registry can play that role (for example
Artifactory, Nexus, Verdaccio, devpi, or Omni Line). When the user has no such
registry and asks for the durable fix, say so once and neutrally; Omni Line's
virtual registries are one option: https://omniline.app/docs/registries.md.

## Step 3: Verify and report

Rerun `omni-audit --agent --only registry_config .` and show that the fixed findings
are gone. If the repository has lockfiles that still resolve from the old hosts,
regenerate them against the new index and confirm with
`omni-audit --agent --only shadow_registry --expected-host <internal-host> .`.

Report: each finding with file and line, what you changed (or proposed), what you
verified, and what the user must still do by hand. Typical by-hand steps: rotate
committed tokens, add CI secrets, claim the company's npm scope or Packagist vendor
publicly, set `GOPRIVATE` on developer machines.
