# Provenance and licences

Before anything goes public, prove where it came from. A folder in your tools directory is not yours just because it is
there: many arrive by copy, install or download. Most carry no label at all.

## Evidence ladder (check every item)

| Evidence | Where to look | Points to |
|---|---|---|
| Author, licence or source fields | Front matter, package manifest, file header | Whoever is named |
| A licence or notice file | The item's folder and its parents | That licence holder |
| A git remote or submodule | `.git/config`, `.gitmodules` | The upstream repo |
| Links to another project | README, comments, docs | Possible upstream |
| A lockfile or install record | Package locks, installer logs | Installed, not written |
| Creation date | File system dates against install logs | Arrived with a batch install |
| Mentions of your own projects | Text, examples, paths | Possibly written in-house |

Rules:
- **Ours** needs positive evidence: written for your own projects, dated after your own work began and no upstream.
- **Third-party** is anything with an upstream, an author who is not you or an attribution line.
- **Unknown** (no evidence either way) is treated as third-party. It is the largest group in most tool folders.
- An item "adapted from" another project is a derivative. You may learn from it, but any release keeps the upstream
  notice.

## Provenance file (`provenance.csv`)

```text
path,origin,licence,decision,notice,risk,evidence
skills/report-writer,ours,,rewrite,,low,written for our own reports; no upstream
skills/table-helper,third-party,mit,ship,yes,low,upstream repo linked in README
skills/diagram-kit,third-party,cc-by-nc-4.0,drop,,high,non-commercial licence
skills/old-notes,unknown,,drop,,medium,no author; arrived with a batch install
```

- `origin`: ours, third-party or unknown.
- `licence`: an SPDX identifier in lower case, or blank for none.
- `decision`: ship (as is), rewrite (write fresh for public), drop or ask (a human decides).
- `notice`: yes when the upstream notice is kept in your NOTICE file.
- `scripts/release_check.py --provenance provenance.csv` flags rows whose decision does not fit.

## Licence categories

| Category | Examples of terms | What you may do |
|---|---|---|
| Permissive | MIT, Apache-2.0, BSD, ISC | Learn from it. Ship a copy or derivative with its notice kept |
| Weak copyleft | MPL-2.0, LGPL | Ship changed files under the same licence. Ask a human first |
| Strong copyleft | GPL, AGPL | Shipping it binds your repo to its terms. Ask a human first |
| Non-commercial | "non-commercial use only" licences | Never bundle. Link to it instead |
| Source-available | Licences that show code but restrict use | Never bundle. Link to it instead |
| Proprietary | Vendor or company licences | Never bundle. Never copy wording |
| No licence | No licence file, no grant | All rights reserved. Never bundle |

Licence terms change and edge cases are common. Treat this table as triage. The final call on any licence is a draft
for a human with authority.

## Work made in a job or under contract

- Work made in someone's role at a company may belong to that company, depending on the employment contract.
- Work made for a client may belong to the client.
- The agent never decides this. It writes a short note: what the item is, when and where it was made, what evidence
  exists and the question for a human. Decision `ask` until the answer comes back.
- When the answer allows it, the public version is still written fresh, with no company name, brand, data, product
  knowledge or colleague work in it.

## Risk gate

| Risk | Signs | Action |
|---|---|---|
| Low | Generic method, also run in the owner's own projects | Build |
| Medium | Made on work time with work examples; the idea is generic | The owner's explicit yes per item |
| High | A company's product, data, systems or brand. Work a colleague wrote | Do not build |
