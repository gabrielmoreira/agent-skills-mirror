# Skill provenance and reviews

Run `./vas sync` after editing skill metadata or the review ledger. Then run:

```sh
python3 scripts/audit_skill_metadata.py --details > /tmp/vas-gaps.jsonl
python3 scripts/audit_skill_metadata.py --base "$(git rev-parse HEAD)"
```

The first command lists evidence gaps, including historical imports. CI uses
the second form with the PR base or previous pushed commit. It rejects new
catalog IDs missing an explicit license, upstream owner/repo or full source
commit. For independently authored skills declare `source: local`, an author
and the applicable license. Do not substitute the VAS license for upstream
terms. Keep the actual license and notices in the distribution. A local
LICENSE file is evidence to inspect, not enough to infer a license identifier.
The check validates metadata shape, not legal permission or remote content.

When filling gaps use immutable upstream evidence. For example, the Glorious
batch manifest records `f50704da`; its [resolved upstream commit](https://github.com/SDF-01/GloriousAgentSkills/commit/f50704da7f6f3fd4018f0afbd9d158de7b7170f6)
applies only to matching IDs from that import. Do not use current HEAD to
fill missing historical revisions.

## Review lifecycle

The risk label is a declaration from the catalog or frontmatter, defaulting
to unknown. A scripts directory flags potential executable content. Other
files and instructions may also need review. Neither field indicates that a
maintainer has assessed the skill.

Before recording a review, compare the imported files with their pinned
source. Inspect instructions, references, scripts, file changes, dependencies,
permissions, outbound data and notices. Record evidence and scope in the PR.
For the exact reviewed folder, calculate the local revision from the repo root:

```sh
python3 -c "from pathlib import Path; from scripts.skill_reviews import tree_revision; print(tree_revision(Path('skills/example')))"
```

Replace `example` with the canonical ID. In `data/skill-reviews.json` map
that ID to an object with `last_reviewed` (actual YYYY-MM-DD date) and
`reviewed_revision` (the resulting SHA-256 of relative file paths and file
contents). Only add the entry after human review. Keep this ledger under
maintainer review. An empty ledger means no VAS reviews have been recorded.

A new scan omits review metadata when the tree changes. Reassess the diff
before updating a digest. A review does not endorse future upstream changes
or the behavior of third-party services.
