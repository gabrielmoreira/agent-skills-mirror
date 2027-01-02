# Worked example (invented)

One founder, one small command line tool called Postbox, one quickstart of six commands. A new user wrote: "Does not work for me."
On the founder's machine everything works. The files are in `scripts/sample-docs/`.

## First run

```text
$ python3 scripts/run_docs.py scripts/sample-docs/quickstart.md --image node:22-alpine --copy scripts/sample-docs \
    --values scripts/sample-docs/values.txt --success "message sent" --no-network --yes
| 1 | quickstart.md:6 | `export POSTBOX_HOME=$PWD/box` | pass |
| 2 | quickstart.md:7 | `node cli.mjs init` | pass |
| 3 | quickstart.md:8 | `node cli.mjs login --token $POSTBOX_KEY` | FAIL: error: unknown option --token. Did you mean --api-key? |
| 4 | quickstart.md:14 | `node cli.mjs serve` | serves: port 8787, left running |
| 5 | quickstart.md:20 | `node -e "fetch('http://localhost:8787/send')..."` | pass, first success |
| 6 | quickstart.md:26 | `node cli.mjs invite <colleague-address>` | NOT RUN: needs <colleague-address> |

5 of 6 commands ran: 4 passed, 1 failed. 1 not run.
```

Shortened: folder names and seconds are cut. The founder signed in months ago, so the renamed flag never hurt on that machine. Command 4
never ends. The script sees the open port, leaves it running and goes on, as a person does with a second terminal.

## The fix

| Line | Before | After |
|---|---|---|
| 8 | `login --token $POSTBOX_KEY` | `login --api-key $POSTBOX_KEY` |
| 25 | nothing | the no-run comment, because the invite writes to a real person |

A search for `--token` finds the old flag nowhere else.

## Second run

```text
5 of 5 commands ran: 5 passed, 0 failed. 0 not run.
FIRST SUCCESS: command 5, after 3 seconds of machine time and 5 commands to copy.
```

The answer to the user names the changed line and the date. The guide may now say "tested", with image and date behind it. The invite
stays untested and the page does not claim more.

# A larger company: one week (invented)

A developer tool company with 18 people ships an API, a CLI and two SDKs. One week of developer relations work.
Every number below is invented.

## Monday: command audit

`python3 scripts/doc_commands.py docs/ README.md` lists 86 commands in 23 files. Run in a clean
container with a test account: 82 pass, 3 fail, 1 not run (production).

| # | File:line | Command | Result | Fix |
|---|---|---|---|---|
| 14 | docs/cli/auth.md:22 | `example login --token $TOKEN` | fail: flag renamed to `--api-key` | docs fix PR |
| 51 | docs/sdk/python.md:9 | `pip install example` | fail: package is `example-sdk` | docs fix PR |
| 77 | docs/admin/reset.md:4 | `example reset --all` | not run: production | marked no-run |

## Tuesday: quickstart run

Time to first successful call: 11 minutes (last month 8). Steps: 9. Over a quarter worse, so the quickstart is this
week's first fix: the run stalled at step 3, on the renamed flag.

## Wednesday: proof labels

The docs say three AI assistants are "tested". Records exist for two. The third becomes "documented" with the vendor
page and date until a connection test is run and recorded.

## Thursday: deprecation

The `--region` flag goes away in 60 days. Notice, migration snippet (run once) and date go to the Technical Writer
Agent. The changelog line is ready for the release.

## Friday: measures

Top docs pages that ended in a support question: auth (6), rate limits (4), webhooks (3). Auth gets a rewrite brief.
