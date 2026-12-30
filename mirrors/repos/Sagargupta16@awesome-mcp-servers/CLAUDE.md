# CLAUDE.md

> Stacks on the workspace root `CLAUDE.md`, which loads by itself. Only what the code does not show.

Curated awesome-list of MCP servers, frameworks, clients and resources, maintained by Sagar and open to community PRs. `README.md` is the product; `scripts/` keeps its promises true. It is also published as a searchable site on GitHub Pages, built from the README.

## Run and check

```bash
python scripts/validate.py          # structure, format, duplicates, conflict markers, split tables (ordering is a note)
python scripts/validate.py --fix    # auto-repair ordering, table alignment, blank lines inside tables, whitespace, dashes; refuses a file with conflict markers
npx --yes awesome-lint README.md     # sindresorhus/awesome's linter, not run in CI; pass the relative name (an absolute C:\ path reads as a URL)
GITHUB_TOKEN=$(gh auth token) python scripts/check_submission.py --base-ref origin/main
python scripts/check_new_links.py --base-ref origin/main   # only the links a change adds
GITHUB_TOKEN=$(gh auth token) python scripts/thank_contributors.py --dry-run   # who the thank-you bot would comment on
GITHUB_TOKEN=$(gh auth token) python scripts/staleness_report.py
GITHUB_TOKEN=$(gh auth token) python scripts/rebuild_conflicts.py   # starred PRs only a conflict blocks; --push rebuilds them
GITHUB_TOKEN=$(gh auth token) python scripts/build_site.py      # site into _site/; without a token it builds with no stars
python -m http.server 8766 --directory _site                   # preview it
```

For a change to the scripts (`.python-version` is the interpreter the workflows use):

```bash
pip install --require-hashes -r requirements-dev.txt
pytest tests/ -q
ruff check scripts/ tests/
ruff format --check scripts/ tests/
```

`requirements-dev.in` is the source of the hash lock and carries the regeneration command.

## Not visible in the code

Each workflow explains itself in its header comment; read it before changing one. These settings and contracts are not in those files:

- The `main` ruleset requires `Validate format`, `Lint and test the gate scripts`, `Check links`, `Check submitted entries` and `GitGuardian Security Checks`. Auto-merge is the only merge path for content PRs and these checks are the only gate. A renamed job or a `paths` filter on a required check leaves auto-merge waiting forever, so change a job name and the ruleset in the same pass. Checks are not strict, and `repository_admin` can bypass so an emergency fix on `main` is never locked out.
- `pull_request_target` needs a repository Actions policy (Settings, Actions, Policies; id 37533, not in version control) because GitHub blocks that event in public repositories by default; without it a run ends in `startup_failure` with no jobs. It names auto-merge, star-check, format-comment and thanks, and allows `pull_request_target`, `schedule`, `watch`, `workflow_dispatch` and `workflow_run`: a new trigger on one of them, or a new `pull_request_target` workflow, must be added there. Read it with `gh api repos/Sagargupta16/awesome-mcp-servers/actions/policies/37533`.
- Fork PR workflow approval is `first_time_contributors_new_to_github` (repo setting; GitHub has no "never"). `star_check.py` approves the held runs of a starred author's list-only PR; any other held run needs a maintainer: `gh api -X POST repos/Sagargupta16/awesome-mcp-servers/actions/runs/<id>/approve`.
- `issue-to-pr.yml` needs the repository setting "Allow GitHub Actions to create and approve pull requests". A form PR and the `tidy.yml` PR are opened with `GITHUB_TOKEN`, so their runs wait for Sagar's approval; only a GitHub App token would make them unattended.
- No contributor PR merges itself without its author's star (`tidy.yml`'s own PR is the exception). A star never gets past a failing required check, and a maintainer can merge any PR by hand.
- A `GITHUB_TOKEN` merge starts no push run, and GitHub runs the "hourly" crons only every few hours. Anything that must follow a merge hangs off `workflow_run` of Lint, Submission check, Auto merge and Star check; the crons are only a fallback.
- The daily `lint.yml` schedule is the only thing that holds `main` to the full bar, because PR checks judge only what the PR introduces and an auto-merge runs nothing afterwards. Do not thin it out, and do not read a green PR as a green `main`.
- `scripts/rebuild_conflicts.py --push` is meant to run daily on Sagar's PC, because `GITHUB_TOKEN` cannot push to a fork (Windows task `awesome-mcp rebuild conflicts`, script `~/.claude/scripts/awesome-mcp-rebuild.sh`, registered by `register-awesome-mcp-rebuild.ps1` beside it). The task was not registered when checked 2026-12-29.
- `skills/find-mcp-server/` ships to users (`npx skills add Sagargupta16/awesome-mcp-servers`) and searches the live `servers.json`: add fields, never rename them.
- `renovate.json` turns the pip manager off, because it rewrites a pinned version without the `--hash=` block. Bump `ruff` or `pytest` in `requirements-dev.in` and recompile.
- `site/social.png` is a 1280x640 render of `site/banner.svg`; the repo's Social preview setting takes the same file by hand.
- When a workflow shown in `docs/diagrams/submission-pipeline.yaml` changes, re-render both SVGs with the command in its header.
- No git tag or GitHub release exists for any `CHANGELOG.md` version.

## Gotchas

- Tables are padded to fixed widths (`validate.COLUMN_WIDTHS`). Never re-pad them or let a width follow the contents: that changes every row and puts every open PR in conflict. If all open PRs turn dirty at once, look for a README commit with 1,000+ changed lines and undo its padding with `--fix` before pushing to any fork.
- awesome-lint shapes the README: the Awesome badge sits on the H1, no CI or licence badge, the blockquote under the H1 describes MCP rather than the list, Contents is the first `##` section, there is no License section, and every list item is `[link](url) - description`. Prose that is not part of the list goes under `## Footnotes`.
- The link check is split by event: on a PR only the links the change introduces can fail it, on push, schedule and dispatch the whole file can. `lychee.toml` is the single source of accept codes and excluded hosts; a link on an excluded host is never verified.
- A `Remote` row skips the licence, 180-day and stub checks; its endpoint is probed with an MCP `initialize` and only the MCP `Accept` header, because with `text/html` in it a server on its website's host served the website.
- This machine's IPv6 hangs instead of failing, so a local probe loses about 10 s per dual-stack host and can hit the deadline. For a local audit, filter `socket.getaddrinfo` to `AF_INET` in the harness, not in the script.
- `star_check.py` reads the stargazer list with `GITHUB_TOKEN`. Its fallback (the author's starred list, capped) misses heavy starrers and fails safe. If a sweep log says "stargazer list unavailable", a read-only fine-grained `STARGAZERS_TOKEN` restores the exact lookup.

## Rules here

- Entries follow `CONTRIBUTING.md`: the most fitting existing category, alphabetical order where convenient. Neither one server per PR nor ordering is enforced.
- Only add servers that meet the quality bar: open source, documented, actively maintained, working, not a duplicate. A hosted server with closed source meets CONTRIBUTING's "Hosted servers" rules instead; a closed-source server you run yourself has no written rule yet.
- On a PR whose author has not starred, the star-check comment is the only comment. Post no status or hold note beside it, and put a change the contributor must make in one review.
- Don't remove an entry without a stated reason (broken link, abandoned, no longer MCP, over the 180-day bar, no licence). The community depends on the list.
- A new category needs an issue discussion first, and `SERVER_CATEGORIES` in `scripts/validate.py` changes together with the table in `CONTRIBUTING.md` (a test fails otherwise).
- A rule changed in `CONTRIBUTING.md` changes `scripts/check_submission.py` in the same commit. A documented bar the gate does not enforce, or a gate stricter than the docs, is the defect this repo keeps producing.
- No `pull_request_target` workflow checks out or runs anything from the PR.
