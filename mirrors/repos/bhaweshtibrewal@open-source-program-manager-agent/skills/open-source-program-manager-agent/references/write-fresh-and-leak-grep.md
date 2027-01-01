# Write fresh, then grep for leaks

## Why fresh beats sanitized

Cleaning a large private document for public use looks faster. It is not. Every cleaning pass finds a new class of
trace: first names, then account ids, then internal numbers, then a path in an example. A scripted find-and-replace
also breaks sentences that then need a manual re-read.

Writing fresh avoids this:

1. Read the private source once to learn the method. Take notes in your own words on the steps, the decision rules
   and the checks.
2. Close the source.
3. Write the public version from your notes, sized to the question the public item answers. A short skill for one job
   beats a long dump of everything.
4. Use invented examples only. Make up a product, a team and the numbers. Mark them as invented.
5. Run a phrase-overlap check against the private source: no run of six or more words in a row should match it.

Prefer a source the owner wrote in their own name over one written in a workplace, when both describe the same method.

## The private term list

A plain text file, one term per line, kept outside the repo and never committed:

```text
# people
<colleague name>
<client contact name>
# organisations and brands
<employer name>
<client name>
<internal product code name>
# systems
<internal host name>
<account or workspace id>
<private folder name>
```

- In CI, store the list as a repo secret and write it to a temporary file only in the step that needs it. Pull
  requests from forks never get the secret.
- Add a term the moment a reviewer finds a new leak class, so it can never come back.
- `scripts/release_check.py --terms <file>` reports the line and the term's number in the list, never the term itself,
  so the check output is safe to paste into an issue. It finds a term that wraps over a line and a term in a file name.
- It reads every file that holds text, whatever its ending. It cannot read text inside images, PDFs or archives: it names
  those files, so look at them by hand. A file it cannot read at all is a finding.

## Built-in leak patterns

The release check also looks for:

| Pattern | Why it matters |
|---|---|
| Email addresses (except no-reply and example domains) | Personal contact details |
| Personal home paths (a user folder under the system's users or home directory) | A user name and folder layout |
| Private network addresses | Internal network layout |
| Licence files below the root | Vendored code whose notice must be kept |
| Non-commercial, proprietary or confidential wording | Material you may not have the right to publish |

Placeholders written with angle brackets, such as `<name>` in place of the user name, are allowed. The licence-wording
check reports one finding per line. Lines that only discuss licences can be listed as regexes in an `--allow` file;
the leak checks still run on them.

## Secret scan

- Run a secret scanner on the working tree before the first commit.
- Run it again on the full history after committing.
- A secret found in history is not fixed by a new commit. Rewrite history or start a fresh repo, and tell the owner
  which credential to rotate. Never print the secret in a report: give the file, line and type.

## Places leaks hide

- Image text and SVG source (an SVG is text: grep it).
- Citation files, package manifests and repo metadata.
- Test fixtures and example outputs.
- Commit author names and emails: use a no-reply address.
- Comments, to-do notes and changelog entries.
- File and folder names.
