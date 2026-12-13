# Client configuration per ecosystem

Commands follow the public docs at `https://omniline.app/docs/registries/<ecosystem>.md`;
check the page if a command fails, since it is the source of truth.

Placeholders: `registry.example.com` is the Omni Line host, `default` the org
slug, and the last path segment (`npm`, `pypi`, …) the registry slug. Replace all
three with the user's values. `omni_your_token_here` stands for the user's PAT:
never write a real token into this file's commands when you show them; have the
user run the token step, or read it from `$OMNI_LINE_TOKEN`.

Contents: [npm](#npm) · [PyPI](#pypi) · [Composer](#composer) · [Docker](#docker) ·
[Go](#go) · [Cargo](#cargo) · [Maven](#maven) · [RubyGems](#rubygems) · [Conan](#conan) · [CI](#ci)

## npm

Project `.npmrc` (committed):

```ini
registry=https://registry.example.com/default/npm/
```

Token in the user's `~/.npmrc` (not committed):

```bash
npm config set //registry.example.com/default/npm/:_authToken "$OMNI_LINE_TOKEN"
```

Use `_authToken` only. Publish with `npm publish`. For an existing lockfile, add
`replace-registry-host=always` to `.npmrc`. Yarn Berry reads `.yarnrc.yml`
instead: `npmRegistryServer` with the same URL and `npmAuthToken: "${OMNI_LINE_TOKEN}"`.

## PyPI

Install (token in the URL, so set it as an environment variable, never in a
committed `pip.conf` or requirements file):

```bash
export PIP_INDEX_URL="https://__token__:${OMNI_LINE_TOKEN}@registry.example.com/default/pypi/simple/"
pip install your-package
```

Use only `index-url`, never `extra-index-url` (a virtual registry already serves
public packages). Publish:

```bash
TWINE_USERNAME=__token__ TWINE_PASSWORD="$OMNI_LINE_TOKEN" \
  twine upload --non-interactive \
  --repository-url https://registry.example.com/default/pypi/ \
  dist/*
```

Publishing needs a token with write access. Plain-HTTP instances need
`--trusted-host <host>`; only for local evaluation.

## Composer

`composer.json` (committed):

```json
{
  "repositories": [
    { "type": "composer", "url": "https://registry.example.com/default/composer/" },
    { "packagist.org": false }
  ]
}
```

Token in the project `auth.json`, which must be git-ignored (no `--global`; the
username can be any non-empty string):

```bash
composer config http-basic.registry.example.com token "$OMNI_LINE_TOKEN"
```

Rewrite an existing `composer.lock` to the new URLs without changing versions:

```bash
composer update --no-install --no-scripts $(php -r '$lock = json_decode(file_get_contents("composer.lock"), true); foreach (array_merge($lock["packages"], $lock["packages-dev"] ?? []) as $p) { echo "--with={$p["name"]}:{$p["version"]} "; }')
```

Check with `git diff composer.lock`. CI uses `COMPOSER_AUTH` (see [CI](#ci)).

## Docker

```bash
echo "$OMNI_LINE_TOKEN" | docker login registry.example.com -u unused --password-stdin
docker tag my-image:latest registry.example.com/default/docker/my-image:latest
docker push registry.example.com/default/docker/my-image:latest
docker pull registry.example.com/default/docker/my-image:latest
```

In Dockerfiles, use the full name (`FROM registry.example.com/default/docker/node:22`).
Kubernetes pulls need an `imagePullSecret` holding the PAT.

## Go

```bash
export GOPROXY="https://${OMNI_LINE_TOKEN}@registry.example.com/default/go,https://proxy.golang.org,direct"
go get example.com/acme/hello@v1.0.0
```

The docs list the public proxy and `direct` as fallbacks; drop them if every
module, public ones included, must come through Omni Line. Publishing has no `go`
command: upload `.zip` and `.mod` with HTTP PUT as shown in
https://omniline.app/docs/registries/go.md.

## Cargo

`$CARGO_HOME/config.toml` (user level) or `.cargo/config.toml` (project, without tokens):

```toml
[registries.omni-line]
index = "sparse+https://registry.example.com/default/cargo/"

[registry]
default = "omni-line"
```

```bash
cargo login --registry omni-line     # the user pastes the token at the prompt
cargo publish --registry omni-line
```

## Maven

`~/.m2/settings.xml` (user level; any username, token as password):

```xml
<settings>
  <servers>
    <server>
      <id>omni-line</id>
      <username>token</username>
      <password>${env.OMNI_LINE_TOKEN}</password>
    </server>
  </servers>
</settings>
```

`pom.xml` (the `id` must match):

```xml
<repositories>
  <repository>
    <id>omni-line</id>
    <url>https://registry.example.com/default/maven/</url>
  </repository>
</repositories>
<distributionManagement>
  <repository>
    <id>omni-line</id>
    <url>https://registry.example.com/default/maven/</url>
  </repository>
</distributionManagement>
```

## RubyGems

The registry kind and default slug are `ruby`.

```bash
gem sources --add "https://${OMNI_LINE_TOKEN}@registry.example.com/default/ruby/"   # user-level ~/.gemrc
bundle config set --local mirror.https://rubygems.org https://registry.example.com/default/ruby/
```

The token is the URL's username. For Bundler, keep it out of the Gemfile and the
project's `.bundle/config`: set it per host at user level
(`bundle config set --global registry.example.com "$OMNI_LINE_TOKEN"`) or as
`BUNDLE_REGISTRY__EXAMPLE__COM` in CI. Publish a built gem:

```bash
gem build your_gem.gemspec
curl -X POST https://registry.example.com/default/ruby/api/v1/gems \
  -H "Authorization: Bearer $OMNI_LINE_TOKEN" \
  -F "file=@your_gem-1.0.0.gem"
```

## Conan

Conan 2 only.

```bash
conan remote add omni-line https://registry.example.com/default/conan
conan remote login -p "$OMNI_LINE_TOKEN" omni-line any
conan upload "hello/0.1@demo/stable" --remote=omni-line --confirm
conan install --requires=hello/0.1@demo/stable --remote=omni-line
```

## CI

Store the PAT as a secret named `OMNI_LINE_TOKEN`; use a read-only token for
install jobs and a publishing token only in release jobs. GitHub Actions:

```yaml
- name: Configure Omni Line
  run: npm config set //registry.example.com/default/npm/:_authToken "$OMNI_LINE_TOKEN"
  env:
    OMNI_LINE_TOKEN: ${{ secrets.OMNI_LINE_TOKEN }}
```

Composer in CI:

```yaml
env:
  COMPOSER_AUTH: '{"http-basic":{"registry.example.com":{"username":"ci","password":"${{ secrets.OMNI_LINE_TOKEN }}"}}}'
```

Deploy servers run the same token step once as the deploy user (it writes
user-level config such as `~/.npmrc`).
