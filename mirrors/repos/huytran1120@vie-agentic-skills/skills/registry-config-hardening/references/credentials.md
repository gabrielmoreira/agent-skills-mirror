# Credentials and transport

## A committed token (`plaintext_credential`)

1. Tell the user to **rotate it first** at the registry (npm access tokens, PyPI
   API tokens, Packagist/Composer tokens, gem keys, Cargo tokens, the internal
   registry's tokens). Until it is rotated, assume it is public: anyone with read
   access to the repository, its forks, or CI logs has it.
2. Replace the value with an environment variable reference:

   | File | Reference |
   | --- | --- |
   | `.npmrc` | `//host/:_authToken=${NPM_TOKEN}` |
   | `.yarnrc.yml` | `npmAuthToken: "${NPM_TOKEN}"` |
   | `pip.conf`, requirements | move the whole URL to `PIP_INDEX_URL` |
   | `auth.json` (Composer) | stop tracking the file; use `COMPOSER_AUTH` in CI |
   | `settings.xml` (Maven) | `${env.MAVEN_TOKEN}` |
   | `.cargo/credentials.toml` | stop tracking; `CARGO_REGISTRIES_<NAME>_TOKEN` |
   | Gemfile source URL | `bundle config` / `BUNDLE_<HOST>` |

3. Store the value as a CI secret and expose it only to the job that installs.
4. Removing the line does not remove it from history. Rewriting history
   (`git filter-repo`) is optional and disruptive; rotation is what matters. Do not
   rewrite history without the user's explicit request.

Never echo the token in a terminal command, commit message, PR description, or
report. omni-audit already redacts it; refer to `file:line`.

## CI pipelines

- Tokens in workflow YAML (`run: npm config set ... npm_abc123`) are committed
  tokens. Use `${{ secrets.NPM_TOKEN }}` (GitHub Actions) or masked CI variables.
- Prefer short-lived or read-only tokens for install jobs; publishing tokens only
  in release jobs.
- `pip install --extra-index-url` inside a pipeline is `extra_index` even if the
  repository's config files are clean.

## Plain HTTP (`insecure_transport`)

`http://` registry URLs, `strict-ssl=false`, `--trusted-host`, Composer
`secure-http: false`, `verify_ssl = false` in Pipenv, and Docker
`insecure-registries` let anyone on the network path replace packages. Keep them
only for a loopback development registry; otherwise put TLS in front of the
registry and switch the URL to `https://`.
