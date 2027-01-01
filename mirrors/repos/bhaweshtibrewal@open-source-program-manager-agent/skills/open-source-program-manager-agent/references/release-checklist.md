# Release checklist

One repo per item keeps install, versioning and issues simple. A hub repo or catalogue lists them all.

## Files every public repo ships

| File | What it holds |
|---|---|
| `LICENSE` | The full standard licence text the owner chose |
| `NOTICE` | Copyright line plus every upstream notice for kept third-party code |
| `README.md` | A one-line summary, the intended user, install, a first prompt or command, how to check it |
| `CHANGELOG.md` | One entry per version, newest first |
| `CITATION.cff` | Title, abstract, authors, repository link, licence, version, release date. No personal email |
| `llms.txt` | A short map of the repo for coding agents: name, one-line summary, links to docs and install |
| `AGENTS.md` | The same instructions for agents that do not read skill files |
| Repo metadata | A description under the platform's length limit and lowercase hyphenated topics |
| CI workflow | Lint, tests, format validation and a secret scan |

## README order

1. Name and one-line definition: the tool and its job in one line.
2. Quick install.
3. What it does (bullets).
4. When to use it.
5. Example prompt or command.
6. How it works.
7. FAQ.
8. Full install routes.
9. Repo layout.
10. How to check the repo.
11. Licence.

Keywords go only where a person reads them naturally: the heading, the definition, a few section titles, FAQ questions
and image alt text. Never hidden text or keyword lists.

## CI shape

- Pin every third-party action to a full commit hash.
- Give the job that reads the private term list nothing but the repo's own standard-library lint. Set the secret on
  that one step.
- Skip the private lint on pull requests from forks, with a notice that a maintainer runs it before merge.
- Run third-party tools (format validator, secret scanner) in a separate job with no secrets. Verify each download
  against a published checksum.
- Read-only permissions by default.

## Versions and names

- One name everywhere: repo, package, skill folder, catalogue entry. Lowercase words joined by hyphens.
- The version in the manifest, the skill metadata, the citation file and the changelog must match.
- Start at 0.1.0. Bump the minor version for new behaviour and the patch version for fixes.

## Catalogue registration

1. Add the entry to the catalogue file: name, title, one-line description, area, repo link, status.
2. Rebuild the catalogue manifest and the hub README with the hub's own tool.
3. Check every link resolves once the repo is public.

## Before going public

- Release check: 0 findings with the private term list loaded.
- Secret scan: clean on the tree and on the history.
- Independent review: CLEAN.
- Commit identity: a no-reply email and the publisher's chosen name. No tool or assistant trailers unless the owner
  wants them.
- The owner says go. Publishing is their call.

## After going public

- Upload the social preview image if the platform needs it set by hand.
- Watch the first issues. Point contributors to the contribution guide and the code of conduct.
- Full value stays free: do not move core features behind a form later.
