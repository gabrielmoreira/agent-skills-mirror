# Connect your own AI page

One page tells a developer or an agent every way in. It lists only what works today.

## Doors

MCP server, API with an OpenAPI file, agent-to-agent card, CLI, SDKs per language, webhooks and chat-tool apps. Each
door appears only when it has a passing test or a recorded connection run (`references/connection-test-record.md`).

## Each entry

- One line on what the door is for.
- A copy-ready install or connect line, quoted from its source (the package manifest, the OpenAPI file, the CLI
  help), never typed from memory. For a package, confirm the version and install line against the package registry
  the same day, because a manifest can name a version that was never published (rule kept by Technical Writer Agent,
  `technical-writer-agent`).
- A link to the full docs page.

## Not built yet

Doors that are planned go on the roadmap page, not this one. Never list a door as "coming soon" here.

## Pair it with

llms.txt and a Markdown copy of every page, owned by SEO Implementation Engineer Agent
(`seo-implementation-engineer-agent`). Hand them the page when it changes.
