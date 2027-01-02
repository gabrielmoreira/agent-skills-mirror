# Public repo hygiene

Many directories read a public repo that holds your manifests, icons and READMEs. Keep it to public metadata only.

## What may go public

- Manifests and config the directory needs.
- Icons and screenshots.
- READMEs and install guides.
- The licence file.

## What never goes public

- Reviewer or test account setup notes.
- Internal scripts and build output.
- Environment files, key files and OS clutter such as `.DS_Store`.

## Secret scan before every push

```bash
gitleaks detect --source <repo dir>
grep -rnE '(api|secret|private)[_-]?key|BEGIN [A-Z ]*PRIVATE|password *[:=]' <repo dir>
find <repo dir> -name '.env*' -o -name '*.pem' -o -name '.DS_Store' | head   # any output: stop and clean
```

Use `grep -E` for alternation. Basic grep on macOS treats `\|` differently and can silently match nothing.

## Commit identity

Commit with the account and email the organisation chose for public repos, such as a code host's no-reply address.
Never a personal address. If you switched accounts in the CLI to push, switch back afterwards.

## Before you ask for a go

- [ ] The rules page was fetched today and saved.
- [ ] The eligibility rule is quoted.
- [ ] Every tick is true today, with its fact.
- [ ] Text, files, commands and the proof command are ready.
- [ ] The cost is stated.
- [ ] The words are the approved description.
