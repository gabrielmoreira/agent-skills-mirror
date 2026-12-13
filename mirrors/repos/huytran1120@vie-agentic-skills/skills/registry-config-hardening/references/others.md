# RubyGems, Cargo, Maven, Go, Docker

## RubyGems (Bundler)

With several global `source` lines, Bundler can resolve a gem from any of them.
Keep one global source and scope internal gems:

```ruby
source "https://rubygems.org"

source "https://gems.internal.example.com" do
  gem "acme-billing"
end
```

Credentials: `bundle config set --global gems.internal.example.com "$GEM_TOKEN"`
or `BUNDLE_GEMS__INTERNAL__EXAMPLE__COM` in CI, never in the Gemfile URL.

## Cargo

Alternate registries are explicit per dependency, so confusion needs a dependency
without `registry =`:

```toml
# Cargo.toml
[dependencies]
acme-billing = { version = "1.2", registry = "internal" }
```

```toml
# .cargo/config.toml
[registries.internal]
index = "sparse+https://cargo.internal.example.com/"
```

Tokens go in `~/.cargo/credentials.toml` (user level, via `cargo login --registry
internal`) or `CARGO_REGISTRIES_INTERNAL_TOKEN`, never in a committed
`.cargo/config.toml` or `credentials.toml`. To route crates.io itself through a
mirror, use `[source.crates-io] replace-with = "<mirror>"`.

## Maven

- Passwords in `settings.xml` must not be committed; use
  `<password>${env.MAVEN_TOKEN}</password>` or Maven's encrypted passwords in the
  user's `~/.m2/settings.xml`.
- Prefer one `<mirror>` with `<mirrorOf>*</mirrorOf>` pointing at a registry that
  proxies Maven Central, so internal `groupId`s never resolve from a public
  repository. Internal `groupId`s should use a domain the company owns.
- `http://` repositories are blocked by Maven 3.8.1+ for a reason; do not
  re-enable them.

## Go

Go downloads modules through `GOPROXY` (default `proxy.golang.org`) and checks
them against `sum.golang.org`, which leaks private module paths and fails for
private repositories. Mark private paths:

```bash
go env -w GOPRIVATE='github.com/acme/*,go.internal.example.com'
```

Set the same in CI (`GOPRIVATE` environment variable). `GOPRIVATE` implies
`GONOSUMDB` and `GONOPROXY` for those paths. Keep `GOINSECURE` and `GOSUMDB=off`
out of shared configuration, and never list public module paths in `GOPRIVATE` or
`GONOSUMDB`, which turns off checksum verification for them. omni-audit does not
read Go environment settings; check them by hand (`go env GOPRIVATE GOPROXY GOSUMDB`).

## Docker

- `FROM node:22` resolves against Docker Hub. For internal images, always use the
  fully qualified name (`registry.internal.example.com/team/base:1.4`). An
  unqualified internal name can be published on Docker Hub by anyone.
- Pin base images by digest (`@sha256:...`) where the team can maintain it.
- `--build-arg` values and `ENV` lines are stored in the image history: pass
  registry tokens with BuildKit secrets (`RUN --mount=type=secret,id=npm_token`),
  not as build arguments.
- `insecure-registries` in `daemon.json` is plain HTTP; keep it to loopback.
