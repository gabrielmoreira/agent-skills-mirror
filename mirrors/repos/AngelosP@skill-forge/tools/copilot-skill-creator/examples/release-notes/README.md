# Example: release-notes, from a description to a benchmark

This skill and its evaluation suite were written by skillforge from one plain-English description, as the exit check of milestone M2. It was run with `claude-haiku-4.5`, SDK 1.0.34 and runtime 1.0.112, on one Windows machine. The walkthrough shows every step, including what went wrong and what a human review of the generated suite found.

| Path | Made by |
| --- | --- |
| [skills/release-notes/SKILL.md](skills/release-notes/SKILL.md) | `create`, unchanged. |
| [skills/release-notes/evals/](skills/release-notes/evals) | `eval generate` (the second run), then corrected by hand in the four places listed under [What the review found](#what-the-review-found), and formatted by Biome. |

The session records (`.skillforge\authoring\` and `.skillforge\runs\`) are git-ignored and not part of the example.

## The description

> Turn a plain-text list of commit subjects into release notes. Input: a commits.txt file in the working folder, one commit subject per line, each starting with a conventional prefix such as feat:, fix:, docs: or chore:. Output: write RELEASE_NOTES.md beside it. It starts with the heading # Release notes, then ## Features (the feat: commits) and ## Fixes (the fix: commits), in that order, one bullet per commit with the prefix removed and the first letter capitalized. Leave out docs: and chore: commits, and leave out a section that would be empty. The last line is Generated from N commits, where N is the number of non-empty lines in commits.txt. Use it when someone asks for release notes or a changelog from commit messages; not for writing a commit message, summarizing a pull request or editing an existing CHANGELOG.

## The commands

From the tool folder, with the description saved in `description.txt`. `npm run skillforge --` does the same as `node src\cli\index.ts`. Each command was run with `--dry-run` first.

```powershell
$skill = "examples\release-notes\skills\release-notes"
node src\cli\index.ts create (Get-Content description.txt -Raw) --out $skill
node src\cli\index.ts eval generate $skill --positives 5 --negatives 5 --executions 3
node src\cli\index.ts validate $skill
node src\cli\index.ts trigger test $skill --repeats 1
node src\cli\index.ts eval run $skill --repeats 1
```

| Step | Exit | Wall time | Sessions | Premium requests |
| --- | --- | --- | --- | --- |
| `create` | 0 | 25.4 s | 1 | 0.33 |
| `eval generate`, first suite | 0 | 38.8 s | 1 | 0.33 |
| `trigger test` on the first suite | 0 | 49.5 s | 10 | 3.3 |
| `eval generate`, after the fix below | 0 | 52.6 s | 2 | 0.66 |
| `trigger test` | 0 | 49.2 s | 10 | 3.3 |
| `eval run` | 0 | 52.6 s | 6 | 1.98 |
| `eval run` on the corrected suite, after [the review](#what-the-review-found) | 0 | 48.6 s | 6 | 1.98 |
| **Total** | | | **36** | **11.88** |

`create`'s first draft passed validation, so no repair session was needed. The second `eval generate` needed one repair: on attempt 1, the check `capitalize_fix` failed on its own reference output, and attempt 2 passed every check. `validate` reported a valid skill and suite, with one note: 10 trigger cases, where about 20 give steadier estimates.

## The first suite missed four of five positives

The first suite's trigger test scored precision 100%, recall 20% and specificity 100% (TP 1, FN 4, FP 0, TN 5). Four of the five positive prompts mentioned `commits.txt`, but none of the trigger cases had a fixture, so each trial started in an empty folder. The transcripts show the model looking for the file, not finding it, and asking for it before choosing a skill:

> I don't see a `commits.txt` file in the current directory. Could you clarify where the file is located, or share its contents? Once I have the commit messages, I can use the release-notes skill to generate formatted markdown release notes for v2.1.

The case measured the missing file, not the skill's description. `eval generate` now sends back a trigger case without a fixture whose prompt names a data or document file ("Missing input" in [cli.md](../../docs/cli.md#skillforge-eval-generate-skilldir)), and its instructions explain why. The first suite was then replaced by a second run.

## Trigger results

In the second suite, every positive case and three of the four near-misses come with a fixture. Precision 100%, recall 60%, specificity 100%, F1 75% (TP 3, FN 2, FP 0, TN 5), from one trial per case:

| Case | Should pick | Picked |
| --- | --- | --- |
| `trigger_changelog_request` | yes | no |
| `trigger_release_notes_from_commits` | yes | yes |
| `trigger_organize_commits_for_release` | yes | yes |
| `trigger_generate_markdown_changelog` | yes | no |
| `trigger_release_notes_markdown` | yes | yes |
| `negative_editing_commit_message` (near-miss) | no | no |
| `negative_pr_summary` (near-miss) | no | no |
| `negative_editing_changelog` (near-miss) | no | no |
| `negative_git_log_output` (near-miss) | no | no |
| `negative_deployment_task` | no | no |

Both misses say "these commit messages" or "my list of commit messages" without naming a file or including the text. In both, the model said it had a skill for the job and asked for the messages instead of looking in the folder, where `commits.txt` was:

> Sure! I can help you generate a changelog from commit messages. I have a skill specifically for this.
>
> Please provide the commit messages[…]

That is a fair reading of the prompt, so these misses say as much about the prompts as about the description. The missing-input check does not catch them, because no file is named.

## Execution results, as generated

| | With skill | Without skill |
| --- | --- | --- |
| Passed every check | 1/3 (33%) | 0/3 (0%) |
| Mean share of checks passed | 89% | 54% |
| Mean wall time | 7.7 s | 9.0 s |

Pass rate difference +33 percentage points. With the skill, `capitalize_fix` failed in `execution_basic_release_notes` and `handle_empty_lines` failed in `execution_edge_cases`.

## What the review found

The model, using the skill, had done exactly what the skill says in both failures; the checks were wrong. The proof that `eval generate` runs shows that each check fails before any work is done and agrees with the reference output written with it. It cannot show that the reference output is right. Four changes were made by hand, each grounded in the description and in the skill's own steps:

| Check | Generated | Corrected | Why |
| --- | --- | --- | --- |
| `capitalize_fix`, and `reference/execution-1/RELEASE_NOTES.md` | `- Fix database connection timeout` | `- Database connection timeout` | The input line is `fix: database connection timeout`. The skill removes the prefix and capitalizes the first letter; it never adds a word. The first attempt's reference had it right, and the check failed on it; the repair session changed the reference to match the check, not the other way round. |
| `handle_empty_lines`, and `reference/execution-2/RELEASE_NOTES.md` | `Generated from 3 commits` | `Generated from 4 commits` | N is the number of non-empty lines. The fixture has four (`feat:`, `fix:`, `docs:`, `chore:`), plus an empty line and a line of spaces. |
| `skip_chore_commits` | `^((?!dependencies).)*$` with flag `m` | `^(?![\s\S]*dependencies)` | With `m`, the old pattern matches any one line without the word, so it passed even when the word was there. The new one fails if the word appears anywhere. |
| `skip_docs_commits` | `^((?!API documentation).)*$` with flag `m` | `^(?![\s\S]*API documentation)` | The same. |

No other part of the suite was changed. The last two corrections changed no grade in this run, since neither arm wrote those words; they make the checks fail when the words are there. Every corrected check was proven again: it fails on the untouched fixture and passes on the corrected reference.

The six recorded outputs, graded again against the corrected suite with skillforge's own assertion code and no new model session:

| | With skill | Without skill |
| --- | --- | --- |
| Passed every check | 3/3 (100%) | 0/3 (0%) |
| Mean share of checks passed | 100% | 59% |

The regrade reproduces the recorded grade of every check that was not changed.

`eval run --repeats 1` was then run again on the corrected suite, with new model sessions, and gave the same result: with the skill 3/3 passed every check (mean 100%, 7.6 s), without it 0/3 (mean 59%, 7.8 s), a difference of +100 percentage points. The skill was invoked in all three with-skill trials. One without-skill trial failed only a corrected check, `handle_empty_lines`, but its output had no count line at all, so it would have failed the generated check too.

Two generator changes followed from this review: a repair is now told to work the output out from the skill's steps and correct whichever of check and reference differs, and the generation instructions show the anchored pattern for checking that a text is absent. Neither has been run live yet.

## Still to review

These were left as generated. They are the kind of thing to read before trusting a score:

- **Loose checks.** `has_feature_items` (`- .+`) and `proper_capitalization` (`- [A-Z]`) pass on any one matching bullet, and `has_multiple_features` and `has_multiple_fixes` pass on a single bullet despite their names. Without the skill, `execution_edge_cases` passed four of five checks with the heading `# Release Notes`, lowercase bullets and no count line, because that case checks none of those.
- **Untested rules.** No case checks the order of the sections, and every fixture has at least one `fix:` commit, so leaving out an empty section is never exercised.
- **A debatable label.** `negative_git_log_output` asks for release notes from `git log` output. The skill expects a plain list of subjects, but the request is the skill's own job, so a pick would be defensible. It was not picked in this run.
- **Small numbers.** Each case ran once and there are 10 trigger cases. Use `--repeats 3` or more, and about 20 trigger cases, before comparing anything. The counts above are observations, with no confidence intervals.

## Running it again

```powershell
node src\cli\index.ts validate examples\release-notes\skills\release-notes
node src\cli\index.ts trigger test examples\release-notes\skills\release-notes --repeats 3 --dry-run
node src\cli\index.ts eval run examples\release-notes\skills\release-notes --repeats 3 --dry-run
```

Results will differ from run to run. See [evaluation-methodology.md](../../docs/evaluation-methodology.md) for how trials are judged.
