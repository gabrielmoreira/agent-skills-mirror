import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { isWellFormedXml, scenarioChecks, sha256File } from "./core.mjs";

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : null;
}

function decodeXml(s) {
  return String(s)
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function textRuns(xml) {
  const out = [];
  const re = /<a:t>([\s\S]*?)<\/a:t>/g;
  let m;
  while ((m = re.exec(xml))) out.push(decodeXml(m[1]));
  return out;
}

async function main() {
  const deck = process.argv[2];
  if (!deck || !fs.existsSync(deck)) {
    console.error("用法: node qa-static.mjs deck.pptx [--plan plan.json] [--report qa-report.json]");
    process.exit(2);
  }
  const zip = await JSZip.loadAsync(fs.readFileSync(deck));
  const names = Object.keys(zip.files);
  const checks = [];
  const add = (id, level, message, detail) => checks.push({ id, level, message, ...(detail ? { detail } : {}) });

  add("content-types", names.includes("[Content_Types].xml") ? "pass" : "fail", "[Content_Types].xml 存在性");
  add("presentation", names.includes("ppt/presentation.xml") ? "pass" : "fail", "presentation.xml 存在性");

  const presXml = names.includes("ppt/presentation.xml") ? await zip.file("ppt/presentation.xml").async("string") : "";
  const declared = (presXml.match(/<p:sldId\s/g) || []).length;
  const slideFiles = names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => {
    return Number(a.match(/(\d+)\.xml$/)[1]) - Number(b.match(/(\d+)\.xml$/)[1]);
  });
  add("slide-count", declared === slideFiles.length && declared > 0 ? "pass" : "fail", `声明 ${declared} 页，实际 ${slideFiles.length} 页`);

  let malformed = 0;
  const slideCharCount = [];
  const emptySlides = [];
  const texts = [];
  for (const [i, f] of slideFiles.entries()) {
    const xml = await zip.file(f).async("string");
    if (!isWellFormedXml(xml)) malformed++;
    const runs = textRuns(xml);
    texts.push(runs.join(""));
    slideCharCount.push(runs.join("").length);
    const hasPic = /<p:pic\b/.test(xml);
    const hasChart = /<c:chart\b/.test(xml);
    if (!runs.join("").trim() && !hasPic && !hasChart) emptySlides.push(i + 1);
  }
  add("xml-well-formed", malformed === 0 ? "pass" : "fail", malformed ? `${malformed} 页 XML 良构失败` : "所有页面 XML 良构");
  add("no-empty-slide", emptySlides.length === 0 ? "pass" : "fail", emptySlides.length ? `空页：${emptySlides.join(", ")}` : "无空页");

  const overDense = slideCharCount.map((n, i) => ({ page: i + 1, n })).filter((x) => x.n > 260);
  add("density", overDense.length === 0 ? "pass" : "warn", overDense.length ? `文字过密页：${overDense.map((x) => x.page + "(" + x.n + ")").join(", ")}` : "每页字数在阈值内");

  const media = names.filter((n) => n.startsWith("ppt/media/"));
  add("media", "pass", `嵌入媒体 ${media.length} 个`, media.map((m) => path.basename(m)));

  const notes = names.filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n));
  add("notes", notes.length >= Math.max(1, slideFiles.length - 2) ? "pass" : "warn", `讲稿页数 ${notes.length}`);

  const fontSet = new Set();
  for (const f of names.filter((n) => /^ppt\/(slides|theme)\//.test(n) && n.endsWith(".xml"))) {
    const xml = await zip.file(f).async("string");
    const re = /typeface="([^"]+)"/g;
    let m;
    while ((m = re.exec(xml))) if (m[1] && !m[1].startsWith("+")) fontSet.add(m[1]);
  }
  add("fonts-declared", "pass", `引用字体：${[...fontSet].join(", ") || "未声明"}`);

  const planPath = arg("--plan");
  if (planPath && fs.existsSync(planPath)) {
    const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
    const scenario = scenarioChecks(plan, { slideCharCount });
    checks.push(...scenario);
    const planSlides = plan.slides?.length || 0;
    add("plan-match", planSlides === slideFiles.length ? "pass" : "warn", `plan ${planSlides} 页 / 实际 ${slideFiles.length} 页`);
  }

  const { sha256, bytes } = sha256File(deck);
  const report = {
    deck: path.basename(deck),
    bytes,
    sha256,
    slides: slideFiles.length,
    slideCharCount,
    checks,
    summary: {
      pass: checks.filter((c) => c.level === "pass").length,
      warn: checks.filter((c) => c.level === "warn").length,
      fail: checks.filter((c) => c.level === "fail").length,
    },
  };
  const out = arg("--report") || deck.replace(/\.pptx$/i, "") + ".qa.json";
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.summary.fail === 0, report: out, summary: report.summary, slides: report.slides }, null, 2));
  if (report.summary.fail > 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
