# Set up Sculta for the person you work with

You are a coding agent with a shell, and the person is in this chat. Sculta is a pure-Rust (~1.7 MB native / ~0.8 MB WASM) headless 3D polyhedral modeling engine with strict watertightness verification, a minimal 4-tool MCP server (`< 800` tokens), and a zero-GPU studio preview renderer. Follow these steps in order, and run each **Check** before moving on.

**Check you have all of it.** This file has six numbered steps, and its last line is `End of setup file.` If you see fewer steps or no such line, you were given a summary or a truncated copy. Do not start. Fetch the exact file with `curl -fsSL https://raw.githubusercontent.com/wrong-nebula/sculta/main/docs/agent-setup.md` and read all of it.

## Rules for you

- Never modify shell profiles (`~/.zshrc`, `~/.bashrc`, `~/.profile`) or agent/IDE config files (`~/.claude.json`, `~/.cursor/mcp.json`, `~/.codex/config.toml`, etc.) without asking the person first and showing the exact change.
- Never silently install system toolchains (Homebrew, Node.js, Rust/Cargo). Check what is already installed first and ask before installing anything.
- Do not rely on `cd` persisting between shell calls; pass explicit paths or chain commands inside a single shell invocation.
- Never pass `--no-strict` or work around a failed invariant check to make a smoke test pass. On an error, stop that step and show the person the exact command output.
- Write smoke-test artifacts into `/tmp/sculta-setup-check` rather than polluting the person's project directory, and clean them up when asked.
- If a step waits on the person (for example, restarting their MCP client), complete any independent steps first and list what is waiting in your final summary.

---

## 1. Ask the person, all at once

Ask these four questions together (some chat UIs cap multi-question prompts at four):

1. **Install mode:** Zero-install npm WASM (`npx -y sculta-3d`, ~0.8 MB, works immediately with Node 18+) or native Rust release build (~1.7 MB binary, ~4 ms studio renders, supports local filesystem `load()` and `sculta inspect`)?
2. **Integration:** MCP server (`sculta-mcp` / `sculta-mcp`), shell CLI (`sculta` / `sculta`), or both?
3. **Client configuration** (if using MCP or Agent Skills): Which client should be configured — Claude Code, Cursor, Codex, Antigravity, or print the config snippet only without editing files?
4. **Default model unit:** `mm` (recommended for 3D printing and mechanical CAD) or `m` (default for glTF / web / game engines)?

---

## 2. Check what is already installed

Run a non-mutating check for existing Sculta binaries and runtimes:

```sh
command -v sculta && sculta --version || true
command -v node && node -v || true
command -v cargo && cargo --version || true
```

**Check:**
- If `sculta` is already installed, report its version and path and ask whether to keep it or rebuild.
- For **npm WASM**, confirm Node.js is `v18.0.0` or newer. If Node is missing or too old, tell the person and ask before installing or switching to the native Rust build.
- For **native Rust**, confirm `cargo` and `git` are installed. If Cargo is missing, offer the npm WASM path or ask before installing Rust (`rustup`).

---

## 3. Install or build Sculta

### Path A — Zero-install npm WASM (`sculta-3d`)

No global install is required. Verify that `npx` can resolve and run `sculta`:

```sh
npx -y sculta-3d --version
```

**Check:** Prints `sculta <version>` (for example `sculta 0.4.4`).

If the person wants a persistent local CLI without `npx` startup overhead, ask before running `npm install -g sculta-3d`.

### Path B — Native Rust release build (`sculta` + `sculta-mcp`)

Ask the person where to clone the repo (suggest `~/src/sculta`). If that directory already exists, ask before touching or updating it.

```sh
git clone https://github.com/wrong-nebula/sculta.git ~/src/sculta
cd ~/src/sculta && cargo build --release
```

Record the absolute paths to both binaries (`~/src/sculta/target/release/sculta` and `~/src/sculta/target/release/sculta-mcp`) and use those full paths in all later steps unless the person asks to symlink them onto `PATH`.

**Check:**

```sh
~/src/sculta/target/release/sculta --version
~/src/sculta/target/release/sculta spec | head -n 3
```

Prints `sculta <version>` and the `Sculta-Pipe` header.

---

## 4. Wire up the MCP server (if requested)

Sculta's MCP server exposes **4 tools** (`eval`, `inspect`, `tx`, `export`) in under 800 tokens.

Choose the command matching Step 3 (pass `--root /path/to/project` to confine reads/writes to the project folder):
- **Path A (npm WASM):** command `"npx"`, args `["-y", "-p", "sculta-3d", "sculta-mcp", "--root", "/path/to/project"]`
- **Path B (native binary):** command `"/absolute/path/to/sculta-mcp"`, args `["--root", "/path/to/project"]`

Before editing any config file, show the exact snippet to the person and wait for approval:

- **Generic MCP JSON** (Cursor `.cursor/mcp.json` or `~/.cursor/mcp.json`, Antigravity, Windsurf, Claude Desktop):
  ```json
  {
    "mcpServers": {
      "sculta": {
        "command": "npx",
        "args": ["-y", "-p", "sculta-3d", "sculta-mcp", "--root", "/path/to/project"]
      }
    }
  }
  ```
- **Claude Code CLI** (ask before running):
  ```sh
  claude mcp add sculta -- npx -y -p sculta-3d sculta-mcp --root /path/to/project
  ```
- **Codex (`~/.codex/config.toml`)** (ask before editing):
  ```toml
  [mcp_servers.sculta]
  command = "npx"
  args = ["-y", "-p", "sculta-3d", "sculta-mcp", "--root", "/path/to/project"]
  ```

**Check:** Probe the MCP stdio server directly without touching the person's IDE (replace `npx -y -p sculta-3d sculta-mcp` with the native `sculta-mcp` path for Path B):

```sh
printf '%s\n%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
  | npx -y -p sculta-3d sculta-mcp
```

Confirm the second JSON line lists all 4 tools: `eval`, `inspect`, `tx`, and `export`. Tell the person if their MCP client needs a reload/restart to pick up the new server.

---

## 5. Install the Agent Skill (`SKILL.md`, optional)

Sculta ships a compact Agent Skill ([`skills/sculta/SKILL.md`](https://raw.githubusercontent.com/wrong-nebula/sculta/main/skills/sculta/SKILL.md)) with verified recipes and token-efficient modeling rules. Ask the person whether they want it installed:

- **Project-local:** `.agents/skills/sculta/SKILL.md`
- **User-global:** `~/.agents/skills/sculta/SKILL.md` (requires explicit approval since it is outside the workspace)

Install with:

```sh
mkdir -p .agents/skills/sculta
curl -fsSL https://raw.githubusercontent.com/wrong-nebula/sculta/main/skills/sculta/SKILL.md -o .agents/skills/sculta/SKILL.md
```

(On Path B, you may copy `~/src/sculta/skills/sculta/SKILL.md` instead of curling.)

**Check:** `head -n 5 .agents/skills/sculta/SKILL.md` shows `name: sculta`.

---

## 6. Run a verified end-to-end smoke test

Run a strict flanged-plate build, cross-section query, geometric feature compilation, GLB export, 4-view studio PNG render, and SVG blueprint into `/tmp/sculta-setup-check`.

Substitute `<SCULTA_CMD>` with either `npx -y sculta-3d` (Path A) or `~/src/sculta/target/release/sculta` (Path B). Use `units("mm")` if the person picked millimeters in Step 1 (scaling dimensions by 10x or keeping meters as below):

```sh
mkdir -p /tmp/sculta-setup-check
<SCULTA_CMD> eval --strict \
  --out /tmp/sculta-setup-check/flange.glb \
  --render /tmp/sculta-setup-check/flange.png \
  --draw /tmp/sculta-setup-check/flange.svg <<'EOF'
flange = box(4, 2, 0.4)
  | mat("steel", color=(0.55, 0.68, 0.85), metallic=0.9, roughness=0.25)
  | cut(cyl(0.5, 1))
  | cut(cyl(0.25, 1), at=[(-1.4,-0.5,0), (-1.4,0.5,0), (1.4,-0.5,0), (1.4,0.5,0)])
section(flange, 0.0)
features(flange)
EOF
```

If on Path B (native CLI), also verify direct mesh feature inspection on the exported `.glb`:

```sh
~/src/sculta/target/release/sculta inspect /tmp/sculta-setup-check/flange.glb
```

**Check:**
1. Exit code is `0` and stdout contains `WT=ok`, `NM=0`, `B=0`, `g=5`, `loops=6`, `planes(6):`, and `cylinders(5):`.
2. `ls -lh /tmp/sculta-setup-check/flange.{glb,png,svg}` shows three non-empty files.
3. Report to the person: installed mode/version, configured MCP/Skill paths, smoke-test verification results, and any remaining action waiting on them (such as reloading their IDE). Offer to delete `/tmp/sculta-setup-check` once they have inspected the preview.

End of setup file.
