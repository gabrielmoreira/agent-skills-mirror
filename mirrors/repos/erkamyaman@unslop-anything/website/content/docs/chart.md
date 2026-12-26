title: The chart
nav: The chart
group: Use it
path: /docs/chart/
description: Tell Unslop Anything about your top tasks, your brand and the exceptions you accept, so it stops flagging them.
---
The chart is a short file in your project, `.unslop-anything/chart.md`. Every command reads it first. This is where you say that the purple gradient is your brand.

## Write it

```text
/unslop-anything chart
```

Your agent reads the project and fills in what the code shows. Then it asks at most four questions, in one message:

1. What do people open this app to do?
2. Who are they, and where are they when they use it?
3. Which parts of the look are the brand and must stay?
4. Is anything off limits?

You can also write or edit the file yourself.

## What it looks like

```markdown
# Chart

Stack: Expo 55, React Native
Platforms: iOS, Android
Visits: on

## Top tasks
1. See which plants need water, on Today

## Users and context
Home owners, one hand free, often next to the plant.

## Brand
- Color: #1F6F4A, from the logo
- Type: the system font
- Keep: the green gradient on the header, it comes from the app icon

## Accepted
- status-dot: the dot means "online", decided by Ada, 2026-12-01

## Off limits
- The payment screen: another team owns it
```

## Accept a finding

Say it in the chat ("keep the dots, they mean online"), and your agent adds it under **Accepted**. Later reviews don't bring it up again.

The scanner has its own list, because it also runs without an agent:

```json
{ "ignoreRules": ["status-dot"], "ignorePaths": ["src/legacy/"] }
```

Save that as `.unslop-anything/config.json`. To allow a pattern in one place only, [silence the line](/docs/scan/#silence-a-line).

## Saved visits

Reports go to `.unslop-anything/visits/`, one file per visit, so `follow-up` can compare. Write `Visits: off` in the chart to stop saving them.

Commit the chart and the config file if your team should share them.
