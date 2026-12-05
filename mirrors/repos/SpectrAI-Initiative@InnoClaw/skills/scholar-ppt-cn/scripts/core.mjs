import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const CJK_RE = /[\u3000-\u303F\u3400-\u9FFF\uFF00-\uFFEF]/;

export function slugify(input) {
  return String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function textWidthEm(text) {
  let w = 0;
  for (const ch of String(text ?? "")) w += CJK_RE.test(ch) ? 1 : 0.55;
  return w;
}

export function estimateLines(text, { widthIn, sizePt }) {
  const emIn = Math.max(sizePt, 1) / 72;
  const perLine = Math.max(1, Math.floor(widthIn / emIn));
  return Math.max(1, Math.ceil(textWidthEm(text) / perLine));
}

export function fitFontSize({ text, widthIn, heightIn, base = 24, min = 12, max = 32, lineHeight = 1.35 }) {
  let size = Math.min(base, max);
  while (size > min) {
    const lines = estimateLines(text, { widthIn, sizePt: size });
    const hIn = (lines * size * lineHeight) / 72;
    if (hIn <= heightIn) return Math.round(size * 10) / 10;
    size -= 1;
  }
  return min;
}

export const LAYOUTS = ["cover", "section", "statement", "bullets", "two-col", "cards", "kpi", "timeline", "process", "comparison", "evidence", "image", "figure", "quote", "data", "summary", "end"];

export function chooseLayout({ bullets = [], images = 0, chart = false, quote = false, section = false, cover = false } = {}) {
  if (cover) return "cover";
  if (section) return "section";
  if (quote) return "quote";
  if (chart) return "data";
  if (images >= 2) return "two-col";
  if (images === 1) return "image";
  return "bullets";
}

export function validatePlan(plan) {
  const errors = [];
  if (!plan || typeof plan !== "object") return { ok: false, errors: ["plan 不是对象"] };
  const meta = plan.meta || {};
  if (!meta.title || !String(meta.title).trim()) errors.push("meta.title 缺失");
  if (!Array.isArray(plan.slides) || plan.slides.length === 0) errors.push("slides 为空");
  (plan.slides || []).forEach((s, i) => {
    const at = `slides[${i}]`;
    if (!s || typeof s !== "object") return errors.push(`${at} 不是对象`);
    if (!LAYOUTS.includes(s.layout)) errors.push(`${at}.layout 非法：${s.layout}`);
    if (s.layout === "bullets" && (!Array.isArray(s.bullets) || s.bullets.length === 0)) {
      errors.push(`${at}.bullets 不能为空`);
    }
    if (s.layout === "data" && (!s.chart || !Array.isArray(s.chart.values))) {
      errors.push(`${at}.chart 缺失`);
    }
    if (["bullets", "data", "image", "figure", "two-col", "statement", "comparison", "evidence"].includes(s.layout) && !s.source) {
      errors.push(`${at}.source 缺失（学术页必须给出处）`);
    }
  });
  const scenario = meta.scenario;
  if (scenario && !["conference", "defense", "lecture", "lab-meeting", "grant"].includes(scenario)) {
    errors.push(`meta.scenario 非法：${scenario}`);
  }
  return { ok: errors.length === 0, errors };
}

export function scenarioChecks(plan, stats = {}) {
  const out = [];
  const meta = plan?.meta || {};
  const slides = Array.isArray(plan?.slides) ? plan.slides : [];
  const add = (id, level, message) => out.push({ id, level, message });
  const content = slides.filter((s) => s.layout !== "cover" && s.layout !== "end");
  const scenario = meta.scenario || "conference";

  const longBullets = [];
  const noSource = [];
  for (const s of slides) {
    for (const b of s.bullets || []) if (String(b).length > 40) longBullets.push(String(b).slice(0, 12));
    if (["bullets", "data", "image", "figure", "two-col", "statement", "comparison", "evidence"].includes(s.layout) && !s.source) noSource.push(s.title || "(无标题)");
  }
  add("bullets-length", longBullets.length ? "warn" : "pass", longBullets.length ? `${longBullets.length} 条要点超 40 字：${longBullets.join("、")}` : "所有要点 ≤40 字");
  add("source-presence", noSource.length ? "fail" : "pass", noSource.length ? `缺出处页：${noSource.join("、")}` : "每个内容页都有出处");

  switch (scenario) {
    case "conference":
      add("conference-pages", content.length >= 6 && content.length <= 12 ? "pass" : "warn", `正文 ${content.length} 页（会议建议 6–12）`);
      add("conference-method", /样本|方法|口径|统计/.test(JSON.stringify(slides)) ? "pass" : "warn", "方法页需给样本量与统计口径");
      break;
    case "defense":
      add("defense-structure", content.length >= 8 ? "pass" : "warn", `正文 ${content.length} 页（答辩建议 ≥8）`);
      add("defense-evidence", slides.some((s) => s.chart || (s.bullets && s.bullets.length && s.source)) ? "pass" : "fail", "至少一页带证据的论点");
      add("defense-risks", /风险|局限|不足/.test(JSON.stringify(slides)) ? "pass" : "warn", "答辩需写风险与局限");
      break;
    case "lecture":
      add("lecture-density", (stats.slideCharCount || []).filter((n) => n > 180).length === 0 ? "pass" : "warn", "课件单页正文 ≤180 字");
      add("lecture-summary", slides.some((s) => s.layout === "summary") ? "pass" : "warn", "课件需小结页");
      break;
    case "lab-meeting":
      add("lab-progress", /完成|进展|结果/.test(JSON.stringify(slides)) ? "pass" : "warn", "组会需写本周完成");
      add("lab-blockers", /卡点|阻塞|风险/.test(JSON.stringify(slides)) ? "pass" : "warn", "组会需写卡点与责任人");
      add("lab-next-steps", /下一步|下周|计划/.test(JSON.stringify(slides)) ? "pass" : "warn", "组会需写下一步");
      break;
    case "grant":
      add("grant-innovation", /创新|贡献|新颖/.test(JSON.stringify(slides)) ? "pass" : "warn", "基金需含创新点");
      add("grant-feasibility", /可行性|进度|里程碑/.test(JSON.stringify(slides)) ? "pass" : "warn", "基金需含可行性与进度");
      add("grant-metrics", /指标|验收|考核/.test(JSON.stringify(slides)) ? "pass" : "warn", "基金需可量化指标");
      break;
    default:
      add("scenario", "warn", `未知场景：${scenario}`);
  }
  add("scenario", ["conference", "defense", "lecture", "lab-meeting", "grant"].includes(scenario) ? "pass" : "warn", `场景：${scenario}`);
  return out;
}

export function sha256File(file) {
  const buf = fs.readFileSync(file);
  return { sha256: crypto.createHash("sha256").update(buf).digest("hex"), bytes: buf.length };
}

export function extractFrontmatter(md) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(String(md || ""));
  if (!m) return { data: {}, body: String(md || "") };
  const data = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    data[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return { data, body: String(md).slice(m[0].length) };
}

function findTagEnd(s, start) {
  let quote = null;
  for (let i = start + 1; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i;
    }
  }
  return -1;
}

/** 极简 XML 良构检查：逐标签扫描，引号内内容不参与判定 */
export function isWellFormedXml(xml) {
  const s = String(xml || "")
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  const stack = [];
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    if (lt === -1) break;
    const gt = findTagEnd(s, lt);
    if (gt === -1) return false;
    const tag = s.slice(lt, gt + 1);
    if (tag.startsWith("</")) {
      const name = tag.slice(2, -1).trim().split(/\s+/)[0];
      if (!name || stack.pop() !== name) return false;
    } else if (!tag.startsWith("<!") && !tag.startsWith("<?") && !tag.endsWith("/>") && !tag.startsWith("<%")) {
      const name = tag.slice(1).trim().split(/[\s>]/)[0];
      if (!name) return false;
      stack.push(name);
    }
    i = gt + 1;
  }
  return stack.length === 0;
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function rel(p) {
  return path.relative(process.cwd(), p) || p;
}
