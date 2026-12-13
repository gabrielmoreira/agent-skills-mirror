# npm, Yarn, pnpm

## The risk

npm resolves every unscoped name from one registry. If an internal package is
called `billing-utils` and the project ever installs from npmjs.com, anyone who
publishes `billing-utils` there with a higher version can be installed instead.
Scopes fix this, because a scope maps to exactly one registry.

## Safe `.npmrc` (committed, project level)

```ini
; Internal packages: one scope, one registry
@acme:registry=https://npm.internal.example.com/

; Everything else: either the public registry, or a proxy that mirrors it
registry=https://registry.npmjs.org/

; Token from the environment, never a literal value
//npm.internal.example.com/:_authToken=${NPM_TOKEN}
```

- Rename unscoped internal packages to `@acme/...`, or route **all** traffic
  through one proxy (`registry=` pointing at it) so no request reaches npmjs.com
  directly.
- Claim the `@acme` scope on npmjs.com as an npm organization, even if nothing is
  published there. An unclaimed scope can be registered by anyone, who can then
  publish every `@acme/*` name.
- `${VAR}` interpolation is done by npm, pnpm, and Yarn 1 when reading `.npmrc`.
  The variable must be set where the install runs (CI secret, shell profile).
- `strict-ssl=false` and `http://` registries are `insecure_transport`; remove them.

## Yarn Berry (`.yarnrc.yml`)

```yaml
npmScopes:
  acme:
    npmRegistryServer: "https://npm.internal.example.com/"
    npmAuthToken: "${NPM_TOKEN}"
```

Yarn Berry ignores `.npmrc`; the scope mapping must be here. Leave
`npmRegistryServer` at the top level pointing at the public registry or the
proxy. Do not set `enableStrictSsl: false`.

## Lockfiles

A lockfile keeps the URL each package was resolved from. After changing the
registry, regenerate it (`npm install`, `yarn install`, `pnpm install`) and check
the hosts with `omni-audit --only shadow_registry --expected-host <host> .`. With
npm, `replace-registry-host=always` in `.npmrc` makes npm fetch lockfile entries
from the configured registry instead of the host written in the lockfile.

## Verify

```bash
npm config get @acme:registry
npm view @acme/some-package version   # resolves from the internal registry
```
