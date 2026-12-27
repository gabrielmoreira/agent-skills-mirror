# An app that carries Open Artifacts

My App offers Open Artifacts as a part of its own product. It has an Open Artifacts home of its own, offers two of the
built-in types, brings its own templates, and has its own page for them. The person never sees the Open Artifacts home
page. The agent is a scripted stand-in: a real app has its model there.

```bash
node examples/host-app/main.mjs [--data <folder>] [--port <port>]
```

It needs Node 22.18 or later, the repository's dependencies (`npm install` at the root) and a runtime to start: the
installed `@openartifactsai/cli` package, or in this repository the built skill (`npm run build`, then
`node scripts/build-skill.mjs`). Everything it keeps is in the data folder (default `.my-app`).

Open the address it prints, and try:

- **Meeting brief** is there from the first start, without a network: it is preinstalled from the app's own folder.
  **Use** opens the app's own form; the artifact opens beside the chat.
- Write `make status-report@my-app: Week 30`. That template is not installed, so the agent stops and the app asks you.
  Press **Install**: the agent goes on by itself. With **Not now** it is told so.
- **Sprint review** installs with one click. **Landing page** is marked with the reason My App does not offer it: it
  makes pages, and the app offers docs and slides.

## Files

| File | What it shows |
| --- | --- |
| `declaration.mjs` | What the product offers: the `host` of `createHarness`. |
| `app.mjs` | The app: the connection, one scripted session, the calls its page makes (`oa.templates`), and a small server for the page. |
| `page/` | The app's own page: templates, the question from the agent, the start form, the chat, and the artifact in a frame (`embedArtifact`). |
| `templates/` | The app's own marketplace: `marketplace.json` and four templates. |
| `main.mjs` | Starts it in your browser. |

It uses the agent, tools and wake modules of [`harness-node`](../harness-node/README.md).

`node --test examples/host-app/host-app.test.mjs` runs it against a real daemon (part of `npm test`), and
`e2e/host-app.test.mjs` runs its page in Chrome.

The guide is [Carry Open Artifacts as part of your app](../../docs/integrating/host-app.md).
