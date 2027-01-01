# Worked example: four internal tools, one release

Everything here is invented to show the method. The team, the tools and the client do not exist.

## The ask

> "We have a tools folder with helpers our small studio built up over a year. We want to open-source the good ones.
> Start with these four: meeting-notes, csv-tidy, slide-theme and invoice-match."

## Step 1: inventory and provenance

| Item | Evidence found | Origin |
|---|---|---|
| meeting-notes | Written for the studio's own weekly notes; examples name studio projects; no upstream | ours |
| csv-tidy | README links an upstream repo; MIT licence file in the folder | third-party |
| slide-theme | No author, no licence; arrived on the same day as a large batch install | unknown |
| invoice-match | Written by a team member while on a client contract, from the client's data | ours, made under contract |

`provenance.csv`:

```text
path,origin,licence,decision,notice,risk,evidence
tools/meeting-notes,ours,,rewrite,,low,own weekly notes; no upstream
tools/csv-tidy,third-party,mit,ship,yes,low,upstream linked; MIT file present
tools/slide-theme,unknown,,drop,,medium,no author or licence; batch install date
tools/invoice-match,ours,,ask,,high,made under a client contract with client data
```

A note for a human went with `invoice-match`: what it is, when it was made, under which contract and the question
"may a generic version be published?". It stays out of this release.

## Step 2: write fresh

`meeting-notes` held real project names and a teammate's name in its examples. It was not cleaned. It was rewritten:
the method (agenda, decisions, owners, dates) was noted in plain words, the source was closed and a new skill was
written with an invented "Harbour Bakery website" project as the example.

## Step 3: the release check

The first run, with the studio's private term list loaded:

```text
python3 scripts/release_check.py ../meeting-notes --terms ~/private/terms.txt --provenance provenance.csv

CITATION.cff: files: missing release file
README.md:41: leak: private term #3 found
README.md:52: leak: email address
references/example.md:9: leak: personal home path
4 finding(s)
read 14 file(s)
```

- Term 3 was the studio's internal project code. It had survived in a section heading.
- The email was the author's own, in a "contact" line. It was replaced with a link to the issue tracker.
- The home path was in a sample command. It became `~/notes/`.
- A citation file was added.

Second run: `0 finding(s)`. The secret scan was clean on the tree. After the commit it was clean on the history too.

## Step 4: independent review

A fresh reviewer got the repo, the job line and the threat model. It returned:

```text
assets/banner.svg:12, medium, the SVG text still says "Studio internal", replace with the product name
README.md:20, low, claims it works in two editors; only one was tested, name only the tested one
HOLD
```

Both were fixed in one round. The release check and the secret scan were run again: clean.

## Step 5: ship and register

- `meeting-notes` shipped with licence, notice, readme, changelog, citation, llms.txt, agent instructions, metadata
  and CI.
- `csv-tidy` shipped as a separate repo with the upstream MIT notice kept in NOTICE.
- `slide-theme` was dropped. The release report says why.
- Both new repos went into the catalogue and the manifest was rebuilt.
- The owner said go, then the repos were made public.

## Hand-offs used

- The contract question went to Head of Legal Agent (`head-of-legal-agent`).
- The review went to Code Reviewer Agent (`code-reviewer-agent`).
- README polish went to Technical Writer Agent (`technical-writer-agent`).
