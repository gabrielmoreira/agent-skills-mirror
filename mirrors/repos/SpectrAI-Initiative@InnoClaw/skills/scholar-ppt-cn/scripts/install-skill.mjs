import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractFrontmatter } from "./core.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(__dirname, "..");
const SLUG = "scholar-ppt-cn";

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
}

const BASE = (arg("--base", process.env.INNOSCALE_BASE) || "http://127.0.0.1:3000").replace(/\/$/, "");
const EMAIL = arg("--email", process.env.INNOSCALE_EMAIL);
const PASSWORD = arg("--password", process.env.INNOSCALE_PASSWORD);
const COOKIE = arg("--cookie", process.env.INNOSCALE_COOKIE) || null;
const WS = arg("--workspace", process.env.INNOSCALE_WORKSPACE_ID) || null;
const PROMPT_FILE = arg("--prompt-file", null);
const DRY = process.argv.includes("--dry-run");

if (!COOKIE && (!EMAIL || !PASSWORD)) {
  console.error("需要 --cookie（或 INNOSCALE_COOKIE），或 --email/--password（线上已改为 Keycloak 登录时请用 cookie）");
  process.exit(2);
}

function cookieFrom(res) {
  const get = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return get.map((c) => c.split(";")[0]).join("; ");
}

async function api(pathname, { method = "GET", body, cookie } = {}) {
  const res = await fetch(BASE + pathname, {
    method,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* 保留原文 */ }
  return { status: res.status, json, text, cookie: cookieFrom(res) };
}

async function login() {
  if (COOKIE) return { cookie: COOKIE, mode: "existing-session" };
  const reg = await api("/api/auth/register", {
    method: "POST",
    body: { email: EMAIL, password: PASSWORD, name: "InnoScale 技能安装" },
  });
  if (reg.status === 201) return { cookie: reg.cookie, mode: "registered" };
  const res = await api("/api/auth/login", { method: "POST", body: { email: EMAIL, password: PASSWORD } });
  if (res.status !== 200) throw new Error(`登录失败 ${res.status}: ${res.text.slice(0, 200)}`);
  return { cookie: res.cookie, mode: "logged-in" };
}

function buildPayload() {
  const md = fs.readFileSync(path.join(SKILL_DIR, "SKILL.md"), "utf8");
  const { data, body } = extractFrontmatter(md);
  const systemPrompt = PROMPT_FILE
    ? fs.readFileSync(PROMPT_FILE, "utf8").trim()
    : body.trim();
  return {
    name: "中文学术 PPT",
    slug: SLUG,
    description: data.description,
    systemPrompt,
    steps: [
      { order: 1, instruction: "Classify the request internally, then give a plain-language production-path summary (scope, template relationship, path, stop point, deliverables, assumptions) before any costly production action.", toolHint: "conversation" },
      { order: 2, instruction: "Select the narrative preset; when a visual reference is active extract Template DNA and inspect reusable native assets; build the evidence inventory and production planning table.", toolHint: "readFile/searchArticles" },
      { order: 3, instruction: "Read references/fallback_layout_archetype_library.md and layout_repetition_control.md from .skills/scholar-ppt-cn/; map every slide to a distinct archetype. Hard rule: no more than 2 consecutive content pages share a skeleton and bullets must be <=35% of content pages. Build the mockup family + variants blueprint only when authorized.", toolHint: "readFile/planning" },
      { order: 4, instruction: "Follow the selected route. When Route B or image-reference reconstruction is used in this deployment, write the embedded zero-dependency writer verbatim to ./build_deck.py and run python3 build_deck.py plan.json deck.pptx; the writer rejects repetitive plans with exit code 3 — fix the plan, never weaken the check.", toolHint: "writeFile/bash" },
      { order: 5, instruction: "Render every slide when a renderer exists, inspect montage, fix and re-render; run deterministic static QA and hash verification; deliver pptx, preview, qa-report.json and a concise QA note. Report every skipped check.", toolHint: "qa-static/hash" },
    ],
    parameters: [
      { name: "scenario", label: "使用场景", type: "select", required: false, defaultValue: "conference", options: ["conference", "defense", "lecture", "lab-meeting", "grant"] },
      { name: "outputDir", label: "输出目录（工作区内相对路径）", type: "string", required: false, defaultValue: "./学术演示", placeholder: "如 ./学术演示" },
    ],
    ...(WS ? { workspaceId: WS } : {}),
  };
}

async function main() {
  const payload = buildPayload();
  if (DRY) {
    console.log(JSON.stringify({ dryRun: true, base: BASE, ...payload, systemPrompt: payload.systemPrompt.slice(0, 160) + "..." }, null, 2));
    return;
  }
  const { cookie, mode } = await login();
  const list = await api(WS ? `/api/skills?workspaceId=${encodeURIComponent(WS)}` : "/api/skills", { cookie });
  if (list.status !== 200) throw new Error(`读取技能列表失败 ${list.status}: ${list.text.slice(0, 200)}`);
  const existing = (list.json || []).find((s) => s.slug === SLUG);
  const result = existing
    ? await api(`/api/skills/${existing.id}`, { method: "PATCH", body: payload, cookie })
    : await api("/api/skills", { method: "POST", body: payload, cookie });
  if (![200, 201].includes(result.status)) {
    throw new Error(`写入技能失败 ${result.status}: ${result.text.slice(0, 300)}`);
  }
  console.log(JSON.stringify({
    ok: true,
    base: BASE,
    mode,
    action: existing ? "updated" : "created",
    skill: { id: result.json?.id, name: result.json?.name, slug: result.json?.slug, enabled: result.json?.isEnabled },
    total: (list.json || []).length + (existing ? 0 : 1),
  }, null, 2));
}

main().catch((e) => { console.error("安装失败:", e.message); process.exit(1); });
