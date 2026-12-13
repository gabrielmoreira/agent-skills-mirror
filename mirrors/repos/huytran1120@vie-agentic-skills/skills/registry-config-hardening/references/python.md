# Python: pip, uv, Poetry, Pipenv

## The risk

pip has no index priority. With `--extra-index-url`, it collects candidates from
every index and installs the highest version, wherever it came from. If an
internal package name is uploaded to pypi.org with a higher version, pip installs
the public one. Hash pinning does not help when the lockfile is regenerated.

## pip (`pip.conf`, requirements files, `PIP_*` variables, Dockerfiles, CI)

Use exactly one index that serves internal and public packages:

```ini
# pip.conf / pip.ini
[global]
index-url = https://pypi.internal.example.com/simple/
```

- Remove every `extra-index-url` / `--extra-index-url` / `PIP_EXTRA_INDEX_URL`,
  including in Dockerfiles, Makefiles, and CI steps.
- If there is no index that mirrors PyPI, the safe alternatives are: publish
  internal packages under names you also register on pypi.org, or install internal
  packages in a separate step with `--index-url <internal> --no-deps` and pinned
  versions. Say which trade-off you chose.
- Credentials in the URL (`https://user:token@host/simple/`) must come from the
  environment (`PIP_INDEX_URL` set as a CI secret) or a keyring, not a committed file.
- `--trusted-host` disables TLS verification for that host; only keep it for a
  loopback development registry.

## uv

uv's default index strategy, `first-index`, takes a package only from the first
index that has it, which is safe. Remove `index-strategy = "unsafe-best-match"` or
`"unsafe-first-match"` (and the `UV_INDEX_STRATEGY` equivalent). Pin internal
packages to their index explicitly:

```toml
[[tool.uv.index]]
name = "internal"
url = "https://pypi.internal.example.com/simple/"
explicit = true

[tool.uv.sources]
acme-billing = { index = "internal" }
```

An `explicit = true` index is used only by packages that name it in
`[tool.uv.sources]`.

## Poetry

```toml
[[tool.poetry.source]]
name = "internal"
url = "https://pypi.internal.example.com/simple/"
priority = "explicit"

[tool.poetry.dependencies]
acme-billing = { version = "^1.2", source = "internal" }
```

`priority = "explicit"` means the source is searched only for dependencies that
name it. Avoid `supplemental` for internal packages: it is searched only after
PyPI, so a public name wins. Credentials go in `poetry config http-basic.internal`
or `POETRY_HTTP_BASIC_INTERNAL_USERNAME` / `_PASSWORD`, not in `pyproject.toml`.

## Pipenv

Remove `install_search_all_sources = true`. Give internal packages an explicit
`index = "internal"` in `[packages]`, and keep `verify_ssl = true` on every
`[[source]]`.

## Verify

```bash
pip download --no-deps -d "$(mktemp -d)" <internal-package>   # resolves from the one index
uv lock      # or: poetry lock; then review the lockfile diff for source URLs
```
