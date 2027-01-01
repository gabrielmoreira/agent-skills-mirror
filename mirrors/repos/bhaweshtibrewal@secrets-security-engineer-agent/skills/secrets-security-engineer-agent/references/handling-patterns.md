# Handling patterns: store, use, read back, remove

The user runs the store step in their own terminal. A prompt that hides input is the point: the value never shows
on screen, in shell history or in an agent transcript.

## macOS keychain

| Step | Command |
|---|---|
| Store (user, own terminal) | `security add-generic-password -s my-service -a "$USER" -w` then type at the prompt |
| Use | `MY_KEY="$(security find-generic-password -s my-service -w)" some-tool` |
| Remove | `security delete-generic-password -s my-service` |

Some prompts keep only the first 128 characters. For a longer token, store from the clipboard in one step, clear the
clipboard and check the stored length, never the value.

## Linux (libsecret)

| Step | Command |
|---|---|
| Store | `secret-tool store --label "my-service" service my-service` then type at the prompt |
| Use | `MY_KEY="$(secret-tool lookup service my-service)" some-tool` |
| Remove | `secret-tool clear service my-service` |

## Windows

Use Credential Manager or the SecretManagement PowerShell module. Read the value into a variable inside the same
command that uses it.

## Environment files

- Real values live in `.env` or `.env.local`, ignored by git.
- `.env.example` lists every name with a placeholder such as `your-key-here`.
- Load env files in the process that needs them. Do not `cat` them.

## Read back without printing

```bash
# length only
printf %s "$MY_KEY" | wc -c
# compare two copies by hash
python3 secret_gate.py compare --a-env MY_KEY --b-env SERVER_COPY
```

## Things that leak quietly

- `set -x` or a debug flag that echoes commands with values inline.
- A CLI preview mode that creates a bypass secret behind your back. Read what a command does first.
- Error messages that include the request headers.
- Screenshots and screen shares of a terminal.

## Raw data pulls

Personal data leaks through git the same way keys do.

- Raw pulls (CRM exports, customer lists, survey answers) go only into a git-ignored folder such as `exports/` or
  `raw/`. Add the folder to `.gitignore` before the first pull.
- Commit only aggregates with no names, emails or phone numbers.
- Before merging any branch that pulled data, list every file it ever touched:

```bash
git log --name-only --format= main..my-branch | sort -u
```

  Confirm no data file appears. A data file that was committed and later deleted is still in the history: treat it
  like a leaked key and tell the owner.
- `secret_gate.py config-check` warns on tracked files in data-like folders and on tracked CSV or TSV files longer
  than `--max-csv-rows` (default 200).

## Run the scan every time

Pre-commit hook (one line, in `.git/hooks/pre-commit`, then `chmod +x` it):

```bash
#!/bin/sh
git diff --cached --quiet && exit 0   # nothing staged, for example when only the message is amended
python3 -I path/to/secret_gate.py scan --staged || { echo "secret_gate: commit blocked"; exit 1; }
```

GitHub Actions step (add to any job that checks out the repo):

```yaml
      - name: Secret scan (working tree and config)
        run: |
          python3 -I path/to/secret_gate.py scan .
          python3 -I path/to/secret_gate.py config-check .
```

Pair it with `gitleaks detect --source . --redact` for the full history.

## Normalise before you scan

- Strip invisible and zero-width characters before matching. A key split by zero-width characters passes a
  normaliser that only trims line ends.
- A regex with the global flag keeps state between `.test` calls in some languages. Use it only with replace, or
  reset its position before each test.

## Scans that pass silently

- On BSD grep (the default on some systems), `grep "a\|b"` matches nothing and exits quietly, so a privacy or leak
  scan passes when it should fail. Use `grep -E "a|b"` or a script.
- Prove every scan with a planted canary that must match before you trust a clean result.

## Secrets never in stack traces, dumps or string forms

- Use each language's mechanism: a sensitive-parameter marker, a custom debug output or a redacted repr.
- Add a test that raises an error with a secret in scope and asserts the trace does not contain it.

## Before code or URLs go to an AI model or an extractor

- Redact secrets first, strip user info from URLs (`user:pass@`) and mask long high-entropy path segments.

## Prompts with no keyboard

- Commands run through an agent get no typed input: read prompts exit silently and logins that need a terminal fail.
- For scripts that ask for a secret, open a real terminal window. Another way is to read from the clipboard when the
  user presses Enter and clear it straight after.
- When the agent sandbox refuses to read a keychain, ship a small script the human runs. Never route the value
  through the chat.
