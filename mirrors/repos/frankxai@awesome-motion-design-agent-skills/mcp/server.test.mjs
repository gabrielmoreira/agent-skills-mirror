import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("motion tools over stdio", async t => {
  const client = new Client({ name: "test", version: "1.0.0" });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("server.ts", import.meta.url))]
  }));
  const { tools } = await client.listTools();
  assert.equal(tools.length, 5);
  async function call(name, args) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, result.content[0].text);
    return JSON.parse(result.content[0].text);
  }

  const pattern = "card-hover-lift";
  const brief = await call("create_motion_brief", { purpose: "Highlight a card", pattern });
  assert.match(brief.reducedMotion, /color/);
  assert.equal((await call("generate_motion_tokens", { pattern })).tokens.durationMs, 140);
  assert.equal((await call("select_motion_stack", { pattern })).runtime, "motion");
  const scores = {
    purpose: 3, timing: 3, hierarchy: 3, brandFit: 3,
    accessibility: 0, performance: 3, implementation: 3
  };
  const result = await call("score_motion_quality", { scores });
  assert.equal(result.total, 18);
  assert.equal(result.passed, false);
  assert.ok(result.fixes.accessibility);
  assert.ok((await client.callTool({
    name: "score_motion_quality", arguments: { scores: { ...scores, timing: 4 } }
  })).isError);

  const recipe = await call("export_gif_recipe", { fps: 12 });
  assert.equal(recipe.command, "ffmpeg");
  assert.match(recipe.args.join(" "), /fps=12/);
  assert.ok((await client.callTool({
    name: "export_gif_recipe", arguments: { input: "../clip.mp4; echo bad" }
  })).isError);
});
