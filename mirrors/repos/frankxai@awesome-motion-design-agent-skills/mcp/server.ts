import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import registry from "../patterns/motion-pattern-registry.json" with { type: "json" };

const server = new McpServer({ name: "motion-designer", version: "1.0.0" });
const patterns = new Map(registry.patterns.map(item => [item.id, item]));
const pattern = z.enum([...patterns.keys()] as [string, ...string[]]);
const text = z.string().trim().min(1).max(500);
const annotations = { readOnlyHint: true, openWorldHint: false };

function output(data: object) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data) }] };
}

server.registerTool("create_motion_brief", {
  description: "Build a motion spec for a product goal and interaction pattern.",
  annotations,
  inputSchema: {
    purpose: text, pattern, audience: text.optional(), brandTokens: z.record(text).optional()
  }
}, input => {
  const { name, tokens, reducedMotion, qa } = patterns.get(input.pattern)!;
  return output({
    ...input, choreography: name, tokens, reducedMotion, qa,
    principle: "Guide attention toward the goal and keep content usable throughout."
  });
});

server.registerTool("select_motion_stack", {
  description: "Choose a runtime for a pattern. Use CSS for simple UI without JS dependencies.",
  annotations,
  inputSchema: { pattern, cssOnly: z.boolean().default(false) }
}, ({ pattern, cssOnly }) => {
  const { lane, defaultRuntime, useFor, avoidFor } = patterns.get(pattern)!;
  if (cssOnly && lane !== "product-ui") {
    return { isError: true, content: [{ type: "text", text: "CSS-only support is limited to product UI patterns." }] };
  }
  return output({ runtime: cssOnly ? "css" : defaultRuntime, useFor, avoidFor });
});

server.registerTool("generate_motion_tokens", {
  description: "Return registry tokens and the reduced-motion fallback for a pattern.",
  annotations,
  inputSchema: { pattern }
}, ({ pattern }) => {
  const { tokens, reducedMotion } = patterns.get(pattern)!;
  return output({ tokens, reducedMotion });
});

const score = z.number().int().min(0).max(3);
const thresholds = { demo: 15, launch: 18, premium: 20 };
const guidance = {
  purpose: "Tie motion to a user action or a change in meaning.",
  timing: "Shorten delays and tune easing for responsive feedback.",
  hierarchy: "Sequence the focal element first and keep reading text still.",
  brandFit: "Apply the brand's timing and easing tokens consistently.",
  accessibility: "Design a static alternative for prefers-reduced-motion.",
  performance: "Profile on target devices and simplify expensive effects.",
  implementation: "Extract reusable tokens and test the interaction."
};

server.registerTool("score_motion_quality", {
  description: "Score seven rubric categories from 0 to 3. Passing requires the target total and a reduced-motion path.",
  annotations,
  inputSchema: {
    target: z.enum(["demo", "launch", "premium"]).default("demo"),
    scores: z.object({
      purpose: score, timing: score, hierarchy: score, brandFit: score,
      accessibility: score, performance: score, implementation: score
    }).strict()
  }
}, ({ scores, target }) => {
  const total = Object.values(scores).reduce((sum, value) => sum + value, 0);
  const threshold = thresholds[target];
  const fixes = Object.fromEntries(
    Object.entries(guidance).filter(([key]) => scores[key as keyof typeof scores] < 3)
  );
  return output({ total, threshold, passed: total >= threshold && scores.accessibility >= 2, fixes });
});

server.registerTool("export_gif_recipe", {
  description: "Return an ffmpeg argument list for a local MP4 or WebM preview. No files are opened or commands run.",
  annotations,
  inputSchema: {
    input: z.string().max(128).regex(/^[a-zA-Z0-9_][a-zA-Z0-9_-]*\.(mp4|webm)$/).default("input.mp4"),
    output: z.string().max(128).regex(/^[a-zA-Z0-9_][a-zA-Z0-9_-]*\.gif$/).default("output.gif"),
    fps: z.number().int().min(1).max(30).default(15),
    width: z.number().int().min(1).max(1920).default(900)
  }
}, ({ input, output: filename, fps, width }) => {
  const filter = `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`;
  return output({ command: "ffmpeg", args: ["-n", "-i", input, "-vf", filter, filename] });
});

await server.connect(new StdioServerTransport());
