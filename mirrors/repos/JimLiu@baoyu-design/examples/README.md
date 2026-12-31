# Examples

Runnable code for the ways people extend Open Artifacts: agent apps that integrate it, plugins for a self-hosted site, and
a blog that docs can be sent to.

| Folder | What it is | Tested |
| --- | --- | --- |
| [`harness-node/`](harness-node/README.md) | The smallest complete agent app on `@openartifactsai/harness-kit`: one chat session, no window. Connect, attach, register tools, install the skill, make an artifact, take wakes; optionally answer pages' model calls from an OpenAI-compatible endpoint (`sample.mjs`) and lend pages an in-memory MCP server (`mcp.mjs`). | yes: `node --test examples/harness-node/harness-node.test.mjs` runs it against a real daemon (part of `npm test`); `sample.mjs` and `mcp.mjs` against the kit's fake daemon and a local stand-in endpoint |
| [`harness-electron/`](harness-electron/README.md) | An Electron app that shows artifact pages in a top-level `WebContentsView` beside the chat, using the modules of `harness-node`. | no: written and bundled, never started in Electron |
| [`harness-stdio/`](harness-stdio/README.md) | A host in Python (standard library only) over `open-artifacts harness --stdio`: hello, attach, tools, publish, and answering wakes and `host.open`. | yes: `node --test examples/harness-stdio/harness-stdio.test.mjs` runs it against a real daemon (part of `npm test`; skipped without `python3`) |
| [`host-app/`](host-app/README.md) | An app that offers Open Artifacts as a part of its own product: a home of its own, only some types, its own templates preinstalled, installs in its own page, and an agent that asks the person through the app. | yes: `node --test examples/host-app/host-app.test.mjs` runs it against a real daemon (part of `npm test`), `e2e/host-app.test.mjs` its page in Chrome |
| [`host-plugins/`](host-plugins/README.md) | Six plugins for an Open Artifacts host (sign-in, roles, invitations, webhooks). | yes: their own tests and `packages/host-plugin` |
| [`blog-endpoint/`](blog-endpoint/README.md) | A blog in one file, without dependencies, with the Micropub endpoint a doc can be sent to: token, configuration, files, new posts, drafts, updates. What to copy when you add [the endpoint](../docs/integrating/blog-endpoint.md) to a site. | yes: `node --test examples/blog-endpoint/blog-endpoint.test.mjs` makes every request (part of `npm test`) |

For other languages, [docs/integrating/non-node.md](../docs/integrating/non-node.md) explains the stdio bridge that
`harness-stdio/` uses.

The guide that ties the agent-app examples together is [docs/integrating.md](../docs/integrating.md).
