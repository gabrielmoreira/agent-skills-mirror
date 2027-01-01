# What the scanner catches

| Rule | Shape |
|---|---|
| `aws-access-key-id` | the four-letter access key prefix followed by 16 upper-case letters or digits |
| `github-token` | the personal, OAuth, server or fine-grained token prefixes followed by a long token |
| `slack-token` | the bot, user or app token prefix followed by a dashed token |
| `stripe-live-key` | a live secret or restricted key prefix |
| `google-api-key` | the four-character API key prefix followed by 35 characters |
| `private-key` | a PEM private key header |
| `jwt` | three base64url parts where the first two start like a JSON object |
| `anthropic-api-key` | the Anthropic key prefix followed by a long token |
| `openai-api-key` | the OpenAI project, service account or legacy key shapes |
| `huggingface-token` | the Hugging Face token prefix followed by 34 or more characters |
| `groq-api-key` | the Groq key prefix followed by a long token |
| `npm-token` | the npm access token prefix followed by 36 characters |
| `pypi-token` | the PyPI upload token prefix with its fixed encoded header |
| `sendgrid-api-key` | the SendGrid two-part key shape |
| `mailgun-api-key` | the Mailgun key prefix followed by 32 hex characters |
| `twilio-api-key` | the Twilio API key prefix followed by 32 hex characters |
| `telegram-bot-token` | a numeric bot id, a colon and a 35-character token |
| `database-url-password` | a Postgres, MySQL, MongoDB, Redis or AMQP URL with a password inline (`scheme://user:pass@host`) |
| `generic-assignment` | a name such as key, secret, token or password assigned a value of 12 or more characters |

## Placeholders are skipped

`generic-assignment` skips values that look like placeholders: angle brackets, `${VAR}` references and words such as
example, changeme, placeholder, dummy, your-key-here and runs of x.

`database-url-password` skips the same placeholders plus common stand-ins such as `password`, `pass` and `user`.

## Known false positives

- `twilio-api-key` and `mailgun-api-key` can match other 32-hex ids that happen to share the prefix. Check the file.

- Hashes and checksums assigned to a name with "token" in it. Rename the field or add the file to `--skip`.
- Test fixtures with fake keys. Build them at run time from pieces so the source never holds the full shape.

## Tuning

- `--skip GLOB` (repeatable) leaves out paths such as vendored code.
- Binary files and files over 2 MB are skipped. `scan --staged` reads them too, because a commit keeps them.
- The first four characters of a value are shown only when it has 16 or more. A shorter one is `****`.
- For the full git history use `gitleaks`; this script only reads the working tree or the staged files.
