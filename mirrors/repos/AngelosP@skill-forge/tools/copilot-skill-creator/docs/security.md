# Security

skillforge runs a model on your machine, against skills and files that may not be yours, and writes what it saw into folders you may share. This page says what it protects, how, and where the protection stops. Where a protection was only tested offline, it says so.

## What is trusted

```mermaid
flowchart TD
  You["You and the command line"]
  Tool["skillforge process"]
  Runtime["Copilot runtime<br/>child process"]
  Service["Copilot model service"]
  Space["Trial workspace"]
  Skill["Skill under test<br/>read-only"]
  Output["Results folder"]

  You -- runs --> Tool
  Tool -- starts and polices --> Runtime
  Runtime -- sends prompts and file contents to --> Service
  Runtime -- reads and writes --> Space
  Runtime -- reads --> Skill
  Tool -- records to --> Output
```

- **Trusted:** you, the options you pass, and skillforge's own code and prompts.
- **Not trusted:** the model's actions and answers; a skill's instructions and files; suites and fixtures you did not write; packages and `.skill` files from elsewhere; benchmark folders and `feedback.json` files you did not make.
- **Offline review imports:** `verdicts.json` and example stores are untrusted data too. `review load` and `examples add` reject unknown fields, invalid bindings and all format/size violations before writing. A changed answer digest rejects the entire verdict import. Digests bind to complete parsed recorded answers, not page previews; they do not prove who supplied a human decision.
- **Outside skillforge's control:** the Copilot runtime and the model service. Skillforge chooses what the runtime is offered and checks afterwards what it did, but it cannot change how the runtime behaves.

## The model is policed, not sandboxed

**This is a permission policy, not an operating-system sandbox.** The runtime runs as you, with your rights. What keeps a model session in bounds is what skillforge offers it and how it answers the runtime's permission requests ([permissions.ts](../src/runtime/isolation/permissions.ts)):

- **Tools.** Only the built-in `skill`, `view`, `glob` and `grep`, plus `create` and `edit` for sessions that write files ([permissions.ts](../src/runtime/isolation/permissions.ts)). No shell, web, MCP or sub-agent tool is offered. The runtime's bundled GitHub MCP server is disabled in every session, and after each turn the session's tool surface is checked; a surface with anything else makes the trial invalid (`CONTAMINATED_SURFACE`).
- **Files.** Reads are allowed in the trial's workspace and in the offered skill. Writes are allowed only in the workspace. Everything else is denied, and each denial is recorded.
- **Not asked.** The runtime does not ask about its own session folder, inside the trial's temporary runtime home. After each trial every successful file-tool call is matched to a permission request. A call outside the allowed folders that was never asked about makes the trial invalid, and a write into the session folder adds a warning. See [What a trial can touch](evaluation-methodology.md#what-a-trial-can-touch).
- **No full trust.** The `trusted-full` policy is refused, because nothing below it would contain the model.
- **Skills.** Each trial gets its own runtime, started with `mode: "empty"` and a temporary runtime home, so your Copilot configuration, instructions and installed skills are not loaded. Before the prompt is sent, the runtime's skill catalog must be exactly the skill under test, or nothing; otherwise the trial is refused with `CONTAMINATED_CATALOG` and no request is spent.
- **Environment.** The runtime does not inherit your environment. It gets an allowlist: system locations, your profile folders (so the `gh` sign-in is found), temp folders, locale and time zone, and proxy and certificate settings. Tokens, API keys and `COPILOT_HOME` are withheld ([env.ts](../src/runtime/isolation/env.ts)). A token from your environment is handed to the SDK as an option, not copied as a variable. The SDK then passes it to the runtime as `COPILOT_SDK_AUTH_TOKEN` so the runtime can sign in.
- **Where.** Temporary workspaces are made under `--sandbox-root`, which must be a folder on a local disk. A network share, a device path, a drive root, and your home folder or any folder above it are refused before any session starts.

What this does not cover:

- **A runtime that does not ask.** The policy holds only for what the runtime asks about. The check after each trial catches a file-tool call that reached outside without asking, but only for the tools it knows, and only after the fact.
- **What the model service sees.** Your prompts, the skill, and every file the model reads go to the Copilot model service, as in any Copilot session. Do not put secrets in fixtures or skills under test.
- **The sandbox path.** The model sees the workspace's path, which contains your Windows user name unless you choose a `--sandbox-root` without it.
- **Skills that run scripts.** Because no shell is offered, such a skill cannot be evaluated. That is a limit of the evaluation, not a protection for the skill's users: once installed, a skill's scripts run with whatever tools the user's Copilot has.

## Prompt injection

A skill, a fixture or a model's output can contain text written to steer a model. skillforge assumes it will:

- **Deterministic checks decide.** A check reads the output files and compares them with the suite; no text in them can change the verdict. Rubric criteria and the blind comparison are judged by a model and can be swayed, so every report labels them as estimates, and the blind comparison never changes pass or fail.
- **Activation comes from events.** Whether a skill was used is read from the runtime's `skill.invoked` events, never from what the model says.
- **The suite is kept from the model.** A trial is offered the skill without its `evals/` folder, and a suite kept elsewhere in the skill, or a fixture that holds the suite, is refused. `edit`, `improve` and `optimize description` sessions are never shown the suite file: `improve` sessions see the task, the failed checks and the final answer of failing trials, and `optimize description` sessions see only train results.
- **Examples stay out of the offered skill.** Leaving out `evals/` hides the [examples file](suite-format.md#examples-file) from the model under test. Suite validation refuses a fixture that is or contains the skill's own examples file or a byte-for-byte copy. At run start, the tool refuses byte-for-byte copies of the candidate's or baseline's examples file in the offered skill files or any planned case's fixture (`INVALID_SUITE`, exit 3). Immediately before copying it rehashes source fixtures against the loaded version and current/previously loaded store digests; immediately before session start it rehashes workspace bytes and the offered snapshot. A late mutation prevents the affected trial from starting and records it as invalid. The same hiding and copy checks apply to benchmarks started by `improve` and `optimize description` as to `eval run` and `trigger test`. These checks do not look for example text pasted into other files and are not an OS-level defense against concurrent malicious writers.
- **The examples store must be a readable regular file.** `validate` reports `EXAMPLES_LINKED` in `Examples:` for a store that is a link or is reached through a linked or junctioned `evals/` folder. It reports `EXAMPLES_NOT_FILE` if the store is not a readable regular file. Suite validation refuses either problem when the suite has fixtures, and run start refuses it for either the candidate or baseline even without fixtures (`INVALID_SUITE`, exit 3). A linked `evals/` with no examples file does not trigger an examples-store error. A zero-byte store is not used for copy matching.
- **Model output is data.** What a session writes is read with size limits, validated against a schema where one applies, and escaped before it reaches a page or a terminal. Control characters and bidirectional overrides are shown as visible `\u{…}` markers in terminal output ([text.ts](../src/utils/text.ts)).
- **A review can carry it too.** `improve --feedback` shows your `feedback.json` to the improvement sessions. The file is capped at 1 MiB, each task at 4,000 characters and the whole review at 100,000, and the review never decides a promotion. Only use a review file you wrote or trust.
- **Held-aside cases and saved examples stay out of `improve`.** With taste checks, no improvement or repair session is shown a held-aside case's task, answers, grades, verdicts or notes: they are left out of the failures, the review (entries dropped and counted), the change summaries and the record folder, which no session can read. Author notes and reviewer notes on training answers that name a held-aside case get a warning. The digests a paused run saves catch accidental changes before a resume, but are not tamper-proof: only resume record folders you control. Saved example outputs, including the held-aside examples of a certainty check, are never shown; a failed taste check reaches the session only as a fixed sentence, because a judge's words could quote an example. Each revision is scanned for passages copied from the examples, as a warning.
- **Authoring examples are untrusted guidance.** `create --examples` and `edit` send full selected examples, tasks, notes and the style note to authoring and repair sessions with an explicit “learn the style, don't copy it” instruction. The file is never seeded into the model's workspace; model-written `evals/` is dropped. Create saves only validated user data after authoring, in the final staged candidate. Edit copies the stored file byte-for-byte from its source snapshot, even with a one-edit override, and checks that its preflight hash still matches the snapshot. Invalid stored examples fail closed. Authoring caps the raw examples input at 100 KiB. When examples guidance is present, rendered examples plus context are capped at 200 KiB, including escaping and headers, before runtime loading; without it, the existing raw-context caps apply. This instruction boundary reduces injection risk but cannot make a model immune.
- **Copy warnings are only a heuristic.** After candidate selection, an offline check looks for 12-word output overlaps from either verdict in every text-file extension outside `evals/`. It reports IDs and UTF-16 positions, never quoted matching phrases, without adding repair sessions or changing selection. It ignores case and punctuation, cannot detect paraphrases, and may flag ordinary language. Hit caps, file limits, unreadable or non-text files and refused walks are disclosed; no incomplete scan is reported as clean. See [authoring scan limits](cli.md#examples-in-authoring). A clean complete scan is still not proof of no copying. Normal edit diffs and the files themselves can contain copied text; the metadata-only warning does not redact them.

## Secrets and private paths

Redaction is best effort ([redact.ts](../src/utils/redact.ts), [scrub.ts](../src/evals/scrub.ts)). Before a record is written, skillforge:

- replaces the token it was given, wherever it appears;
- replaces text shaped like a secret: private-key blocks, GitHub tokens (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`), bearer tokens, JWTs, AWS access key ids, `sk-` keys, and values after names such as `authorization`, `api_key`, `secret`, `token` and `password`;
- replaces your home folder, the benchmark folder and the sandbox root with placeholders, however the path is spelled: either slash, percent-encoded, as a `file:///` URL, or with the drive written the Git Bash or WSL way.

It does not catch:

- secrets of any other shape, such as a password in prose or a key with no recognizable prefix;
- paths written as Windows 8.3 short names, with `+` for a space, or encoded twice;
- anything in `outputs/`, the byte-for-byte copies of the files a trial wrote, which are never changed;
- the previews in `review.html`, which have secret-shaped text redacted but keep paths, and show images unchanged;
- a snapshot's `snapshot.json`, which records the absolute path the snapshot was taken from.

Error messages on the console go through the same redaction. `doctor` never prints a credential, and a benchmark's `manifest.json` records the names of the influential variables, never their values.

AI taste judging sends selected anchors and the style note to the model service in isolated no-skill, no-shell sessions. The run saves those prompts and `examples.snapshot.json`, a copy of the guidance without held-aside examples. Sharing the folder shares that material too. `eval certainty` sends each held-aside task and output separately, never its label or note or other held outputs. Its records retain human labels and model judgments. Human taste mode starts no judging sessions. Do not put secrets or material you cannot send to the service in examples or style notes. Hashes prove recorded content consistency, not that a human label or model judgment is authentic.

Taste verdicts are bounded to 256 KiB before parsing; a valid JSON prefix cannot conceal an oversized tail. A usable judgment requires saved session, prompt and verdict evidence. AI replay checks that evidence against the trial's identity, parsed saved-answer digest and guidance fingerprints; changed/missing answers, transplanted metadata, missing bindings or missing/changed evidence leave the trial ungraded rather than reusing a stale taste result. This preserves the distinction between the cleaned judged target and the clipped/redacted saved transcript. These are consistency checks, not signatures against someone who can rewrite every file.

The `improve`, `optimize description` and `edit` record folders already keep a copy of the source skill, including `evals/examples.json` when present. That source copy is not the filtered skill copy a trial sees.

Authoring now also sends selected examples and the style note to the model service, and records its prompts. Create keeps the validated store in the staged candidate and final skill. Edit's override stays out of the stored examples file, but remains in its recorded prompts. Do not supply secrets or material you cannot send to the service. Sharing authoring records or a newly created skill's `evals/` can share these examples.

**Read a results folder, a review page or a snapshot before you share it.**

## Paths, links and existing files

- **Links are refused, not followed.** Folder walks refuse every symbolic link, junction and special file inside the tree ([fs-safe.ts](../src/utils/fs-safe.ts)). The folder you name may itself be a link; it is resolved first. Reading a benchmark folder refuses links too, and caps each record file at 5 MiB.
- **Paths stay inside their folder.** A path that a suite, a manifest or an archive names must be relative and must not contain a `..` segment, a colon (so no drive and no alternate data stream), a NUL, any of `< > " | ? *`, a segment ending in a dot or a space, or a segment that is a name Windows reserves for a device (`con`, `nul`, `com1` and the rest). These rules apply on every platform, and `/` and `\` both separate segments ([paths.ts](../src/utils/paths.ts)). The joined path is then checked, after links are resolved, to be inside its folder.
- **Nothing is overwritten silently.** Record files are created once and never replaced. Derived reports are written to a temporary file and renamed over the old one, and a link or folder in their place is refused. `--out` folders must be new or empty. Inside a skill folder, `eval generate` and `eval import` write only a new suite under `evals\`, and `eval import` moves Anthropic's `evals.json` aside rather than overwriting it. Everything else in an existing skill changes only through `apply --apply` or `install --apply --replace`, which archive the old version as a snapshot first and print the command that restores it.
- **Opening a file is not a shell command.** `--open` passes the path to `explorer.exe` as one argument. Going through `cmd /c start` would expand `%` and treat `&` as a separator.

`review load` and `examples add` have stricter input-root rules than tree operations: every existing path component is checked, so user-selected roots and ancestor symlinks/junctions are refused too. An empty linked `evals/` is refused even when no store exists. Review/example text reads check byte limits before parsing, use fatal UTF-8 decoding and stop if a file grows past its limit. Writes check the destination and ancestors, then reuse the host helper's exclusive sibling temporary file and rename; no BOM is added. They do not provide operating-system isolation, a lock against another writer, or race-proof protection from simultaneous filesystem changes. The example merge preserves the old file on validation or rename failure and does not change skill instructions.

## The review page and the comparison page

`review.html` and `compare.html` are single files that load nothing:

- `review.html` has the policy `default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`. Its one script is allowed by its actual byte hash and nothing else may run. It reads and fills controls and provides separate download/import controls for `feedback.json` and `verdicts.json`. It sets text with `value` and `textContent`, never as markup, and makes no network request. Verdict imports are size/encoding/format checked and bound to the displayed run, snapshot, skill and complete recorded-answer digests; validation finishes before any control changes. Pending never enables saving an example. The older case-feedback behavior is unchanged.
- `compare.html` has the same policy without a script.
- Everything recorded is escaped as it is put into the page ([safe-html.ts](../src/reporting/safe-html.ts)): only the page's own fixed markup can be inserted unescaped. Even markup that slipped through escaping could not run, because the policy allows no other script.
- Images are embedded as `data:` URLs, chosen by extension: `.png`, `.jpg`, `.jpeg`, `.gif` and `.webp`, up to 512 KiB each. SVG, which can carry script, is not embedded as an image.

The page was checked in a real browser (VS Code's integrated browser): the policy reported no violation, and saving and loading a review worked. A browser's download was not observed, and other browsers were not tried. See [sdk-compatibility.md §15](sdk-compatibility.md#15-m4-review-comparison-packaging-and-installing).

That browser observation predates per-output verdict controls. Those controls, escaping, hash-pinned script, strict imports and downloads are covered offline with jsdom; a new real-browser/download check is still needed. Verdicts and examples can contain private text: inspect them before sharing. Example imports deliberately preserve the recorded answer rather than copying the redacted page preview.

## Packages and installs

`package` leaves out by name: the skill's `evals/` folder at its root, clutter such as `.git` and `node_modules`, and files that commonly hold secrets, such as `.env`, `.env.*` (except `.example`, `.sample` and `.template`), `.npmrc`, `.netrc`, `id_rsa` and other SSH keys, `*.pem`, `*.key`, `*.pfx`, `*.p12` and `*.kdbx`. The full list is in [cli.md](cli.md#sharing-a-skill). **It does not read the files**: a secret in `config.json` or in `SKILL.md` itself is packaged. Read the list `package` prints before you share a package. `--include` puts a left-out path back.

`install` treats every source as untrusted:

- A zip is read only in the classic format: no ZIP64, encryption or split archives. It is refused with more than 5,000 entries, a file over 50 MiB, more than 200 MiB in all, or an archive over 216 MiB. Links, unsafe names, and two names that differ only in case are refused.
- A package's files are checked against its manifest's hashes before anything else.
- The same leave-out rules as `package` apply to every source, including a `.skill` file made elsewhere.
- The skill is assembled and validated in a temporary folder. An invalid skill is refused unless you pass `--allow-invalid`. A bundled executable or script (such as `.exe`, `.ps1`, `.bat` or `.cmd`) is reported as an `EXECUTABLE_BUNDLED` warning.
- Without `--apply`, nothing is written. A different installed version is replaced only with `--replace`, after it is archived; the archive is checked against the installed folder before the swap. A folder there that has no `SKILL.md` is never replaced.
- A skill with the same name in another folder Copilot reads is reported, because which one Copilot uses is then unclear.

Both `package` and `install` warn when `--include` keeps `evals/examples.json`, even in a preview. `install` also warns when it keeps the file from an archive. Skill snapshots made with `snapshot`, and the archives `apply` saves before replacing a skill, keep `evals/` including the examples. These are not the snapshots a trial sees.

What `install` does not do is judge a skill's instructions. A skill tells Copilot what to do, and its scripts run with the tools your Copilot has. **Read a skill from someone else before you install it**, as you would read a script.

## Reporting a problem

Report vulnerabilities through [GitHub private vulnerability reporting](https://github.com/AngelosP/skill-forge/security/advisories/new), not a public issue. Include the Skillforge version or source commit, your Windows and Node versions, the expected and observed behavior, and a minimal reproduction with its potential impact. Remove tokens, private paths and other sensitive data before sharing logs or fixtures.

The repository's [security policy](https://github.com/AngelosP/skill-forge/blob/main/SECURITY.md) has the same reporting route. These absolute links work from an extracted CLI package too.
