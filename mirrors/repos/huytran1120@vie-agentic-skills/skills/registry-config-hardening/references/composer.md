# Composer

## The risk

Composer repositories are canonical by default: once a repository provides a
package, Composer does not look for that package in later repositories, and
Packagist comes last. `"canonical": false` turns that off, so a higher version of
an internal name on Packagist can win.

## Safe `composer.json`

```json
{
  "repositories": [
    {
      "type": "composer",
      "url": "https://composer.internal.example.com/",
      "only": ["acme/*"]
    }
  ]
}
```

- Remove `"canonical": false`. If it was there to let Packagist fill gaps, use
  `"only"` / `"exclude"` on the internal repository instead.
- Claim the `acme` vendor on Packagist. Packagist only lets a vendor's
  maintainers publish under an existing vendor, so claiming it blocks outsiders.
- If one registry proxies Packagist as well, list it alone and disable the
  default: add `{ "packagist.org": false }` to `repositories`.
- `"secure-http": false` in `config`, or `http://` repository URLs, are
  `insecure_transport`.

## Credentials

`auth.json` holds tokens: keep it out of version control (`.gitignore`), or use
the `COMPOSER_AUTH` environment variable in CI:

```bash
composer config http-basic.composer.internal.example.com token "$COMPOSER_TOKEN"
```

Run that without `--global` to write the project's `auth.json`, and never commit it.
A committed `auth.json` is `plaintext_credential`: rotate the token.

## Lockfile

`composer.lock` keeps each package's dist URL. After changing repositories,
rewrite the URLs without changing versions by updating every locked package to
its own locked version:

```bash
composer update --no-install --no-scripts $(php -r '$lock = json_decode(file_get_contents("composer.lock"), true); foreach (array_merge($lock["packages"], $lock["packages-dev"] ?? []) as $p) { echo "--with={$p["name"]}:{$p["version"]} "; }')
```

Then check `git diff composer.lock`: only URLs should change.

## Verify

```bash
composer validate
composer show -a acme/some-package   # the source should be the internal repository
```
