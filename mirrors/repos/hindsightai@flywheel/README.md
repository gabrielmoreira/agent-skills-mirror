<h1 align="center">
  <img src="apps/web/public/flywheel-wordmark.svg" alt="Flywheel" width="380" />
</h1>

<p align="center"><strong>A memory-first agentic operating system.</strong></p>

<p align="center">Give an AI team a business outcome to own. Put its experience to work every time it decides what to do next.</p>

[Quick start](#quick-start) · [How it works](#how-it-works) · [Build your own team](#build-your-own-team)

## Outcomes over activities

An agent can do everything you ask and still leave you doing the hardest part. When the work falls short, who figures out what to try next? If you have to remember what failed last month, interpret this week's results, and write the next prompt, you're still running the function.

Flywheel gives that responsibility to the team. We built it on **Hindsight**, our open-source agent memory platform, so a team can spend months working toward a goal and bring those months of experience to its next decision. [Explore Hindsight](https://github.com/vectorize-io/hindsight)

Say you want ten qualified sales meetings a week. One audience replies to almost every email but rarely books a meeting. Another barely replies, yet sends buyers who show up. Which audience gets next week's effort? A team that remembers who it contacted, why it chose them, and which replies became meetings has a reason to change course. Without that experience, the same model can make the same perfectly reasonable mistake every Monday.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/feedback-loop.svg">
  <source media="(prefers-color-scheme: light)" srcset=".github/images/feedback-loop-light.svg">
  <img src=".github/images/feedback-loop-light.svg" width="800" alt="With Hindsight memory, the team sets a goal, plans and executes, measures results, identifies improvements, and adapts its plan.">
</picture>

When a team runs an experiment, the lead picks what to vary, the measure to watch, and a day to review the result. Flywheel brings the decision back to the lead on that day. The lead can keep a choice or extend the test if the evidence is thin. [Experiment review tests](apps/server/test/services/experiments.test.ts)

When the team reviews a finished piece of work, its lead can record what happened, what you corrected, and what another agent should know before attempting similar work. Hindsight lets a later lead find that account and open the exact review behind it. That gives the team a way to question an old lesson when the circumstances change. [Review and recall tests](apps/server/test/services/lookback-reports.test.ts)

## Build your own team

Decide what work the team owns, which tools it can use, and which decisions need you. You can give agents your own skills and documents, schedule recurring work, and define the results you want to track. The team dashboard shows work in progress. Its inbox brings you the draft, question, or decision that needs your attention.

<p align="center"><img src=".github/images/inbox-north-star-approval.png" width="800" alt="The inbox with a request from the team lead to confirm the north star. The request lists the measures and has the buttons Approve, Decline, Request changes and Ask a question."></p>

The catalog is a shortcut for a team someone has already designed. Inspect its roles, skills, and routines, adapt it to your organization, or package your own setup for others to install. [Browse catalog packages](packages/skills-catalog/entries/hindsight) · [Package authoring guide](packages/skills-catalog/entries/README.md)

<p align="center"><img src=".github/images/team-catalog.png" width="800" alt="The Team catalog. Each card is a team you can install, such as Answer support tickets or Book sales meetings, with the first measure it reports."></p>

## Quick start

You’ll need Node.js 22.19 or newer. Onboarding detects Claude Code and Codex on your path and lets you choose a subscription or API key for each harness.

On Windows, Flywheel runs in your terminal instead of as a background service. Read the [Windows notes](flywheel-docs/docs/get-started/install.md#windows) before you start.

```bash
npx @hindsightai/flywheel onboard
```

Onboarding starts local Postgres and the Hindsight memory service, installs a background service, and opens the [web app](http://localhost:3200). The first local Hindsight startup downloads a few gigabytes. If you already run Hindsight or use Hindsight Cloud, you can select it during onboarding.

For Claude Code, the API key option saves the key in the instance’s private `.env` as `FLYWHEEL_CLAUDE_API_KEY`. To switch back, select the Claude subscription option during onboarding. A successful sign-in clears the saved harness key.

In the web app, create a team from scratch or install one from the catalog. For a catalog team, the install preview lists the accounts, downloads, and optional paid services it uses.

## How it runs

Flywheel coordinates the team. It keeps plans, tasks, work products, and approval history in Postgres. Agents wake for assignments, replies, and scheduled routines. Between runs, you can inspect what they produced, what they’re waiting on, and what each run cost.

<p align="center"><img src=".github/images/plan-review.png" width="800" alt="A team plan open beside its task. The lead’s activity is on the right. The bar at the foot has the buttons Ask for a change and Accept the plan."></p>

The default installation runs on your own computer. Model providers and connected tools receive the data needed for the work you assign. [Docker setup](docker/app/README.md) · [Kubernetes deployment](deploy/kubernetes/control-plane/README.md)

### Backups on a native installation

With the default embedded database, `flywheel update` backs up the stopped instance in `<instance>/upgrade-backups/`. Each new backup includes Postgres, managed memory data, `config.json`, the instance’s `secrets.key` and `.env`, and local attachment bytes under `assets/` when present. If you run Flywheel in a terminal, stop it before updating to get a backup. A normal `flywheel rollback` restores the previous version and its snapshot together. Keep these backups private because they contain the key that decrypts stored credentials.

Back up external databases, external memory services, shared attachment storage, and any key or data directory you supply outside the instance separately. The database backup in Settings produces a PostgreSQL dump. An organization export carries portable definitions and lists required secrets by name. To use an export on another installation, supply the secret values and transfer any files you need separately.

## Run from source

```bash
pnpm install
pnpm dev
```

The development instance runs the web app on port 3200 and the API on port 4800, or the next available ports. Its configuration is in `~/.flywheel/dev/config.json`.

Flywheel is open source under the [MIT license](LICENSE).
