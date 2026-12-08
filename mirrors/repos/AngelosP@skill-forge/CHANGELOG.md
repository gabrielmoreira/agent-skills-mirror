# Changelog

Notable user-visible changes to Skillforge. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

## 1.2.0 - 2026-12-07

### Changed

- The chat helper now tells Copilot to draft in the project's `.skillforge\drafts` first, show a free preview of each command that spends premium requests, state the most sessions it can start, and wait for your yes to that command. It tells Copilot to show the draft and its assumptions, help you review and test it, and never write into a skills folder without naming the exact destination and asking again. You don't have to ask for those steps. Reinstall the helper from the updated source to pick up the change: [Install the chat skill](docs/DEPLOY.md#install-the-chat-skill).

## Unreleased

## 1.1.0 - 2026-12-07

### Added

- **Optional human-led evaluations.** A skill can carry your own labelled examples in `evals/examples.json`: for each, a task, an output, your verdict (liked or not-me) and an optional note, plus an optional style note for the whole skill. Skills without examples, and their scores and saved records, behave as before. `validate` checks the file. The AI under test never sees it, and `package` and `install` leave it out by default and warn when it is included.
- `create --examples <file>` uses examples as style guidance and saves them in the new skill. `edit` uses a skill's stored examples automatically; `edit --examples <file>` replaces them for that one edit and never changes the store. Authoring is told to learn the style, not copy it, and afterwards warns about runs of 12 words shared with an example's output. The warning is a heuristic and adds no sessions.
- A `taste` check for execution cases, judging the final answer by your examples. `eval run` requires `--taste-judge human` or `--taste-judge ai`; there is no default. In human mode taste stays pending until you review it, and never falls back to an AI judge. In AI mode taste counts only with a current certainty result that meets the bar; otherwise it is labelled "judge unverified". Pending or unverified taste stays out of pass/fail rates. `--dry-run` and `--max-runs` count judge sessions.
- `eval certainty` measures how often an AI judge agrees with your held-aside examples, with a 95% Wilson range, and can compare several judge models. By default the first 2 examples guide the judge, and the bar is at least 20 held-aside examples with a lower bound of at least 0.8. Repeated judgments of one example are not extra evidence, and a result above the bar is not a guarantee.
- Newly generated review pages, for any run, let you approve or reject each output, add a note and mark it to save as an example, with separate `verdicts.json` download and import. `review load` saves a validated download beside the run and prints the `report` command to run next; it does not rebuild the report itself. `examples add` merges a full examples file or only the review outputs you marked, skipping duplicates. None of this changes automatic grades or case feedback, and historical reports keep their exact bytes.
- Reports show taste results: the judge (human review, or the AI judge and its model), the certainty state, and how many outputs are approved, rejected, pending, unverified, invalid or missing. Human decisions count only in runs judged by human review. With an AI judge the cost is split into trials, taste judge and total.
- `compare` compares taste only when both runs used the same judge (for an AI judge, also the same model, prompt and examples); otherwise it is withheld with `DIFFERENT_TASTE_JUDGE`. A case is a taste regression when a smaller share of its outputs is approved, and unknown if any are pending, unverified, missing or invalid.
- Anthropic export leaves taste checks out with a warning naming them, and refuses a case whose only check is taste. Anthropic import never creates a taste check.
- `improve` works with taste checks (`--taste-judge ai|human`). It holds a seeded quarter of the cases aside, which no improvement session sees, and never promotes a version that loses a liked output or does worse on the held-aside cases. With an AI judge it stops as `judge-not-verified` without a current certainty check that meets the bar. With a human judge it pauses for review and continues with `--resume <record>` without rerunning finished sessions. Copy warnings never block.
- The Copilot chat helper walks through adding examples, taste checks and choosing a judge, previewing and asking before each command that starts sessions.

### Changed

- **Privacy:** examples, style notes and review notes are sent to the Copilot service whenever authoring, judging or a certainty check needs them, and run records under `.skillforge/` can keep them in full. Snapshots and `apply` archives keep `evals/`. Leaving examples out of a package does not make them private.
- Suites and runs with taste checks, and `verdicts.json` and `certainty.json` records, need Skillforge 1.1.0 or later: earlier versions refuse them.
- Lead the landing page with both benchmark wins: fewer mistaken activations and more matching-request activations, alongside a short introduction to Skillforge.

## 1.0.0 - 2026-12-05

### Added

- First official GitHub release, with a CLI tarball, checksum verification and an explicit strict-lock installation path. The npm package remains private and is not published to the npm registry.
- A dependency-free GitHub Pages landing page and source-ZIP onboarding for Copilot chat, with the CLI tarball documented as an optional CLI-only setup.
- Separate offline site checks and public-`main` Pages deployment, plus a private vulnerability reporting policy.

### Changed

- Published the sealed Copilot look-alike follow-up: **BETTER over 31 complete tasks**, with 3/1,116 false loads for Skillforge against 68/1,115 for archived Anthropic drafts, and 90/93 correct outputs for each. Execution remains `incomplete` because one interrupted correctness trial excluded the 32nd task; the original decision rule permits a verdict from 24 complete tasks. The report preserves the interruptions, unscored trials, separate calibration and final charge of $13.884346. See the [results](tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md).
- Built and sealed the comparison harness, including task-ID length checks and narrow retries of launches that provably stop at the tool's pre-flight check before sending a prompt. The two halted development runs remain unchanged, with their $0.979537 and $1.479559 charges and partial results reported separately from the successful $1.901922 development gate.
- Final request and packet paths enforce private directory/file permissions or Windows ACLs, refuse insecure existing paths, and redact private paths from failure and result records.
- New skills get tighter descriptions. A first draft's description is now anchored on the requested result and the output file. Its exclusions target nearby jobs that use the same data. In a 9-task pilot, a skill was still chosen for 9/9 of the requests it was meant for. Look-alike requests that chose it fell from 1/18 to 0/18. See [BENCHMARKS.md](docs/BENCHMARKS.md#description-guidance-pilot).
- Skillforge moved from `AngelosP/my-copilot-config` to this repository. Point `SKILLFORGE_ROOT` at the new checkout and reinstall the chat skill: [Upgrading from my-copilot-config](docs/DEPLOY.md#upgrading-from-my-copilot-config).

### Fixed

- Under Windows PowerShell 5.1, the chat skill's launcher passes arguments that contain double quotes, backslashes, blank lines or empty strings to the CLI unchanged. If the launcher falls back to a `skillforge.cmd` on `PATH`, line breaks and `%VAR%` in arguments are still not safe: see [PowerShell](tools/copilot-skill-creator/docs/windows.md#powershell).
