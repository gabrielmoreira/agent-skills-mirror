# Open Artifacts for ChatGPT

**ChatGPT desktop** can install the Codex plugin from its Plugins tab. Follow the [Codex installation and upgrade guide](../codex/README.md).

**ChatGPT on the web** uses a connector that runs on your computer behind an HTTPS tunnel. With Node.js 22.18+
installed, run the connector and leave it running:

```bash
npx -y @openartifactsai/cli@latest chatgpt --workspace ~/Documents
```

With the command line installed (`npm install -g @openartifactsai/cli`), that is `open-artifacts chatgpt --workspace
~/Documents`. Without access to npm, download `open-artifacts-chatgpt.zip` from
[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases), extract it and run the same connector from it:

```bash
node "/path/to/open-artifacts-chatgpt/chatgpt/skills/open-artifacts/scripts/open-artifacts.mjs" chatgpt --workspace ~/Documents
```

It prints a local address with a secret path, `http://127.0.0.1:4891/mcp/<secret>`. Then:

1. Expose port 4891 over HTTPS: OpenAI's Secure MCP Tunnel, or `cloudflared tunnel --url http://127.0.0.1:4891`.
2. In ChatGPT (chatgpt.com/plugins), add a custom MCP server: the tunnel's `https://…` address followed by
   `/mcp/<secret>`, with no authentication.
3. In a chat, pick it and ask for a deck, a design, a board, a spreadsheet, a dashboard, a doc or a short animation.

The secret path is the only key: anyone who has it can make and change artifacts under the workspace. Keep it to
yourself; `--rotate` makes a new one. New artifacts go in `<workspace>/artifacts/`: the connector knows its artifacts
by that path, so it keeps them there ([Settings](../../docs/settings.md)).

To upgrade, stop the connector and run the same command again: `@latest` runs the newest release. For the ZIP, replace
the extracted folder with the one from the new ZIP first.

From the folder of 0.22 or earlier (`open-artifact-plugins/`), the command changes with the new names: run the one
above, `chatgpt/skills/open-artifacts/scripts/open-artifacts.mjs`, from the new folder.

## What it adds to the daemon's tools

- **`ShowArtifact {url}`** shows the artifact as a card in the conversation: pictures of its pages, taken by the Chrome,
  Chromium or Edge on the computer running the connector (`ArtifactPreview`, which only the card calls), a chart of a
  dashboard's saved tables, **Open in browser** (the page) and **Send comments**, which posts a message asking ChatGPT to
  read and handle the comments. ChatGPT cannot be woken from outside a conversation, so this button is how "Send to agent"
  reaches it; comments also arrive in the result of ChatGPT's next Open Artifacts call.
- A note in the instructions: ChatGPT has no file tools on your computer, so it writes and reads the artifact's files
  through `Artifact` (`publish` with `files`, `read` with `path`).

The page itself opens at `http://127.0.0.1:<port>/a/<id>`, so it opens on the computer running the connector.
