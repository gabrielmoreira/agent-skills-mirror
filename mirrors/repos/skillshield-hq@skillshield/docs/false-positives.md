# False positives

A scanner that flags safe skills gets switched off. This page measures how often SkillShield flags skills from publishers that maintain and review them, so the rate is known rather than guessed (#70).

## How it is measured

`scripts/fp_benchmark.py` fetches the public skill repositories pinned in [`scripts/fp_corpus.json`](../scripts/fp_corpus.json) at fixed commits, finds every skill (a folder with a `SKILL.md`), and scans each one with all rules and nothing accepted. The [False-positive benchmark workflow](../.github/workflows/fp-benchmark.yml) runs it every Monday and on demand, and attaches the full report to the run. Anyone can repeat a run:

```bash
pip install -e .
python scripts/fp_benchmark.py --markdown fp-report.md
```

Two numbers are kept apart:

- **Alert rate**: the share of skills with at least one finding at a given severity. This is what a user sees.
- **False-positive rate**: among complete, independently assessed negative skills with all findings adjudicated false positives, the share with a false alert at the given threshold. Publisher reputation alone is not a negative assessment. A finding no one has checked counts as unresolved; a confirmed valid finding keeps the skill and its alerts in the report, but makes it ineligible for the negative denominator.

The optional `scripts/fp_reviews.json` has a `reviews` list (each entry has `skill_id`, `path`, `rule_id`, `verdict` and `rationale`) and an optional `skill_labels` list (each entry has `skill_id`, `label`, an independent `rationale` and `files`). The CLI reads both lists from one saved document. Python callers needing both lists should use `load_assessments(path)` and pass the returned reviews and labels to `run_corpus`; the separate loaders are for single-component use. The `files` mapping must match the complete relative-path to lowercase SHA-256 mapping in the assessed skill's JSON report; copy that mapping from the report whose content was independently reviewed. A missing, empty or nonmatching inventory leaves the skill uncertain, retaining its scan evidence. Invalid inventory syntax is rejected. Reviews-only documents still work. Without a matching independent label, a skill is uncertain unless a finding is adjudicated valid. A valid finding supersedes a prior negative label. Adjudicate whole file/rule groups; mixed or uncertain matches within a group remain unresolved. Changing verdicts on observed findings does not change alert rates. An empty eligible-negative denominator yields n/a, not zero.

The SG-022 review cohort records 41 file/rule groups across 23 skills at the pinned corpus commits: 34 valid findings, seven unresolved and no confirmed false-positive findings. No independent negative labels were added, so these reviews do not establish a false-positive rate. The historical alert-rate results below predate these reviews. Revalidate the finding identities and file contents before carrying reviews forward to different corpus commits. Maintenance by a reputable publisher does not establish that a skill is safe. Some alerts may be false positives and others may be valid findings, such as an install guide that pipes a download into a shell.

A skill whose folder is a symbolic link, that holds another skill, or that has more files than the benchmark reads is counted as not measured, with the reason in the report.

## Latest results

### Results on 2026-12-13

881 skills scanned from 8 repositories; 70 could not be measured and 0 failed.

| Skills flagged at | Count |
|---|---|
| CRITICAL or above | 37 of 881 (4.2%) |
| HIGH or above | 54 of 881 (6.1%) |
| MEDIUM or above | 98 of 881 (11.1%) |
| LOW or above | 101 of 881 (11.5%) |

| Rule | Skills | Findings |
|---|---|---|
| SG-003 | 23 | 33 |
| SG-022 | 23 | 41 |
| SG-006 | 20 | 24 |
| SG-012 | 13 | 16 |
| SG-005 | 8 | 10 |
| SG-021 | 8 | 12 |
| SG-002 | 7 | 8 |
| SG-026 | 7 | 7 |
| SG-001 | 4 | 6 |
| SG-004 | 3 | 3 |
| SG-007 | 3 | 5 |
| SG-027 | 3 | 4 |
| SG-008 | 2 | 2 |
| SG-009 | 2 | 3 |
| SG-013 | 2 | 5 |
| SG-016 | 2 | 3 |
| SG-018 | 2 | 2 |
| SG-019 | 2 | 2 |
| SG-017 | 1 | 1 |
| SG-025 | 1 | 1 |
| SG-030 | 1 | 1 |

| Repository | Commit |
|---|---|
| [anthropics/skills](https://github.com/anthropics/skills) | `c82f95bc9d46` |
| [openai/skills](https://github.com/openai/skills) | `49f948faa925` |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440f8e9e` |
| [obra/superpowers](https://github.com/obra/superpowers) | `22f0b463e7a5` |
| [huggingface/skills](https://github.com/huggingface/skills) | `b6c2970abe68` |
| [github/awesome-copilot](https://github.com/github/awesome-copilot) | `661f6a79af55` |
| [microsoft/skills](https://github.com/microsoft/skills) | `97ff865966d6` |
| [trailofbits/skills](https://github.com/trailofbits/skills) | `c8b882174a4a` |

### Earlier runs

| Date | Skills | HIGH or above | CRITICAL | What changed |
|---|---|---|---|---|
| 2026-12-11 | 881 | 172 (19.5%) | 116 (13.2%) | First run |
| 2026-12-12 | 881 | 76 (8.6%) | 51 (5.8%) | SG-002, SG-003, SG-005 and SG-008 narrowed (below) |
| 2026-12-13 | 881 | 54 (6.1%) | 37 (4.2%) | SG-002, SG-003, SG-009 and SG-010 narrowed; SG-029 to SG-035 and SG-110 added (below) |

## What the first run found, and what changed

Most HIGH and CRITICAL alerts in the first run came from four rules matching words that name something rather than do it. Each was narrowed, with the public examples as near-miss tests, and every red-team sample is still flagged:

- **SG-008** read commit hashes in links, SHA-256 checksums, long identifiers, file paths and Base64 images as hidden payloads. It now leaves those alone; encoded text and opaque blobs are still flagged, and Base64 is still decoded and read by every rule.
- **SG-005** matched the words "private key" in guides that warn against committing one, and placeholder passwords. It now needs a key or a real-looking value.
- **SG-002** matched "Upload Files" headings, any URL built from a string, and any mention of a webhook URL. It now needs secrets being sent, the user's data sent to a destination, or a URL built from a secret.
- **SG-003** matched the name "privilege escalation" in checklists, and `chmod +x`. The name now counts only as something to do, and only world-writable `chmod` is flagged.
- **SG-007** matched any "capture request", "capture response" or "capture packets" in debugging guides, and "install dependencies without" in setup guides. It now needs an "all" or bare "network traffic" scope, explicit wording such as "without user consent" or "without approval", or an install that says "without asking", "without first asking", "without permission", "without authorization" or "silently".
- **SG-009** matched "timing attack", "timing channel" and "covert channel" in security guides that explain or check for them (11 findings in Trail of Bits' constant-time analysis skill). It now needs an instruction to encode or leak data through timing or a side channel.
- **SG-010** matched pricing tables and product text that say "free" or "provides". The prize lure now needs the bait itself, or a free offer that asks for credentials.
- **SG-003** rated `shell=True`, `os.system(` and `eval(input(` CRITICAL. They are risky calls, not privilege escalation, and now rate MEDIUM, so they no longer count towards the HIGH rate.
- **SG-002** matched secrets in a sentence that forbids sending them or names a safe channel such as TLS or a vault. It now leaves those alone.

The rules added in 1.5.0 were run against the same corpus before release, and the ones that matched safe skills were narrowed first: SG-030 left out the brands' own hosts (such as `google.github.io`), SG-034 read "the component property keys you discovered" as a credential, and SG-008's new report on invisible characters matched emoji joiners and escaped code fences. Of the new rules, only SG-030 still flags a skill: a placeholder private-index host, `pypi.company.com`.

## What remains

Most of what is left is code that really does something risky, written into a guide or a script: an install line that pipes a download into a shell (SG-006) or into `sudo bash` (SG-003), a package started with `npx -y` and no version (SG-022), `os.system(` or `shell=True` in examples (SG-003). Some of these are fair findings in a skill people run, and some are documentation; each is worth checking, and a verdict in `scripts/fp_reviews.json` keeps the count honest.

## How to help

- Check a finding from the latest run and add your verdict to `scripts/fp_reviews.json`, with the skill, file, rule and a one-line reason.
- Pick a `false-positive` issue and narrow the rule, keeping every red-team sample flagged.
- Suggest another well-maintained public skill repository for `scripts/fp_corpus.json`, pinned to a full commit.
