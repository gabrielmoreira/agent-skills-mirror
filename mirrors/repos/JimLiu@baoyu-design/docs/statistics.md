# Anonymous statistics

[中文](statistics.zh-CN.md)

Open Artifacts counts two things about how it is used, to help decide what to improve: how often each official template
is installed, and a few numbers for each day a computer used it. Both are anonymous, both are told to you before
anything is counted, and one switch turns both off. This page says exactly what is sent, when, and what happens to it.

It is about versions of Open Artifacts from the first one that has Settings → Statistics. Earlier versions count and send
nothing, and what they did is not counted afterwards.

- [What is sent](#what-is-sent): [an install of an official template](#an-install-of-an-official-template),
  [the day's report](#the-days-report), [the counts on the cards](#the-counts-on-the-cards)
- [What is never sent](#what-is-never-sent)
- [When it starts](#when-it-starts)
- [See what was sent](#see-what-was-sent)
- [Turn it off](#turn-it-off)
- [What the service keeps](#what-the-service-keeps)
- [Downloads](#downloads)
- [The public numbers](#the-public-numbers)

## What is sent

Everything goes to `https://open-artifacts.ai`, over HTTPS. A request has no cookie, no account, no token and no
identifier of any kind. Its headers name the program as `open-artifacts`, with no version, and nothing else about your
computer.

### An install of an official template

When you install a template of the official marketplace that is not on your computer yet, one request is sent after the
install succeeded. The install dialog and the command line say so before you confirm.

```http
POST https://open-artifacts.ai/api/v1/stats/installs

{"schema":1,"marketplace":"open-artifacts","template":"translate","version":"2.1.0"}
```

| Field | What it is |
| --- | --- |
| `schema` | The format of this request. Always `1`. |
| `marketplace` | Always `open-artifacts`, the official marketplace. |
| `template` | The template's name in the official marketplace. |
| `version` | The version that was installed. |

These are not counted: an update, installing a template again over the installed one, a template of any other
marketplace (that of an app which [carries Open Artifacts](integrating/host-app.md) included), and one installed from a file, a folder, a web address or a GitHub repository. An install that nobody was
shown that line for (an agent's, or `--yes` in a script) is counted only once you were told of the statistics
([below](#when-it-starts)). A request that fails is not sent again.

### The day's report

At most one request for each day (UTC) on which Open Artifacts was used, sent after the day is over:

```http
POST https://open-artifacts.ai/api/v1/stats/usage

{"schema":1,"day":"2026-12-22","version":"0.35.0","platform":"darwin-arm64","first":["week"],"created":{"type":{"docs":1,"slides":2},"agent":{"claude-code":3},"template":{"translate":1}},"comments":4}
```

| Field | What it is |
| --- | --- |
| `schema` | The format of this request. Always `1`. |
| `day` | The day the counts are of, in UTC. |
| `version` | The version of Open Artifacts, as `x.y.z`. |
| `platform` | `darwin-arm64`, `darwin-x64`, `win32-x64`, `win32-arm64`, `linux-x64` or `linux-arm64`; anything else is `other`. |
| `first` | Which longer periods this is the first report of from this computer: `ever`, `month`, `week` (ISO weeks), or none. It lets computers be counted without an identifier: your computer remembers the last day it reported and sends only these words. |
| `created.type` | How many artifacts were made that day, by built-in type (`docs`, `slides`, …). One of your own types, or of anyone else's, is `other`. |
| `created.agent` | The same artifacts, by the agent app that made them: the name of an app Open Artifacts comes with a plugin or profile for (`claude-code`, `codex`, …), `none` for one you made on the home page, `other` for any other app. |
| `created.template` | Those made with a template: the name of an official one, `other` for any other. |
| `comments` | How many comments were sent to an agent that day. Left out when there were none. |

A count is a whole number from 1 to 1000; more than 1000 is sent as 1000, and what is 0 is left out. The three counts
under `created` are separate: the report does not say which app made which type.

A day counts as used when you opened the home page or an artifact, or an agent worked with one. A day on which Open
Artifacts only ran in the background is not reported. When the report cannot be delivered (no network), it is tried again
later, for up to 35 days, and then dropped. One the service answered is not sent again, whatever the answer was.

### The counts on the cards

To show how often each official template was installed, on the template's card in **Templates**, in its details and in
its tooltip on the home page, the home page reads the public counts, at most once an hour:

```http
GET https://open-artifacts.ai/api/v1/stats/templates
```

It sends nothing of yours. While the statistics are off, or before you were told of them, it is not asked, and no counts
are shown.

### Not part of the statistics

The list of official templates comes from GitHub. The first time, when GitHub does not give it, a copy is read from
`https://open-artifacts.ai/templates/official.json`. That is a plain download: it sends nothing of yours, nothing is
counted from it, and the switch below does not affect it.

## What is never sent

- What is in your artifacts, their titles, folders and file names.
- Prompts, the text of comments, and anything an agent wrote.
- The names of your own types, templates, projects and marketplaces, and of agent apps Open Artifacts does not know. They
  become `other` before they are counted, so they are not even in the file with the counts on your computer.
- Your name, account or e-mail address, your computer's name, and any identifier of you, the computer, the install or a
  session.
- Your language, your time zone and the time of day.

## When it starts

You are told once, by a notice at the top of the home page or, if you use the command line first, in an interactive
terminal. Nothing is counted on your computer before that, not even for later. The first report is sent 24 hours after
the notice was first shown, at the earliest, so there is a day to turn it off before anything of it leaves.

The notice counts as shown only when it was on a page you could see. A command an agent runs, or one whose output goes to
another program, does not show it.

## See what was sent

**Settings → Statistics** on the home page shows the counts waiting to be sent and the last 100 requests that were sent,
word for word, each with its time and the answer. In a terminal:

```bash
open-artifacts statistics          # whether they are on and why, what is sent next, the last requests
open-artifacts statistics --json   # the same, with every request kept
```

Both read three small files on your computer, in `~/.agents/open-artifacts/statistics/`: `state.json` (when you were told,
the last day that was reported), `days.json` (the counts not sent yet) and `sent.json` (the record of what was sent,
which **Clear** in Settings empties).

## Turn it off

Any one of these is enough. It turns off both requests and the reading of the counts:

| How | For |
| --- | --- |
| **Turn off** in the notice, or the switch in **Settings → Statistics** | Your computer |
| `open-artifacts statistics off` | Your computer |
| `open-artifacts config set statistics off`, or `"statistics": false` in [`settings.json`](settings.md) | Your computer |
| `DO_NOT_TRACK=1` in the environment | Every program that respects it |
| `OPEN_ARTIFACTS_STATISTICS=off` in the environment | Open Artifacts, where it is started with it |

What was counted and not sent yet is deleted at once. The record of what was sent stays until you clear it.

The environment is that of the background service, which keeps the one it was started with: after adding a variable to
your shell's profile, run `open-artifacts daemon restart` in a new terminal (or quit and open the Desktop app).
`open-artifacts statistics off` works at once.

They are always off in continuous integration (`CI` is set), on a [site](hosting.md) (a server that hosts artifacts), and
when the marketplaces are read from somewhere other than GitHub. A project's settings file cannot turn them on or off. An
agent can change the switch only when you gave it [full access](settings.md#agent-permissions), and turning them on that
way does not count as telling you.

An app that builds on Open Artifacts turns them off for its users with the same variable
([Integrating: anonymous statistics](integrating/runtime.md#anonymous-statistics)).

## What the service keeps

The service is open-artifacts.ai, run by the Open Artifacts team on Cloudflare.

- **Totals only.** A request adds to that day's totals (the day, what is counted, the name, the number) and is then
  forgotten. Its body is neither stored nor logged, and the parts of one report cannot be put together again.
- **Your internet address** comes with every request, as on any website. It is not part of the statistics. To limit how
  much one address can send, the service keeps a keyed hash of it for about an hour (a job that runs every ten minutes
  removes it), apart from the counts and without the template's name.
- **Backups** of the database may still hold that hash. They expire after 30 days.
- **Cloudflare's request logs** hold the address, the time and the web address that was asked for, never the body. They
  are kept for up to seven days.

## Downloads

How often the Desktop app, the plugins and the npm packages were downloaded is read once a day from the public counters
of GitHub Releases and npm. Your computer sends nothing for that, and no download passes through open-artifacts.ai.
These numbers count downloads, not people: updates, automatic builds and mirrors are in them.

## The public numbers

The installs of each official template and the downloads are at <https://open-artifacts.ai/stats/>, with what is counted
and how. The totals of the daily reports are shown there once they are published.
