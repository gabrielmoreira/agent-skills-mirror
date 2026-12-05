import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { validatePlan, fitFontSize, ensureDir } from "./core.mjs";

const require = createRequire(import.meta.url);
const resolvePptxGenJS = () => {
  try {
    return require("pptxgenjs");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND" || !process.env.INNOSCALE_APP_ROOT) throw error;
    return createRequire(path.join(process.env.INNOSCALE_APP_ROOT, "package.json"))("pptxgenjs");
  }
};
const pptxgen = resolvePptxGenJS();

const W = 13.333;
const H = 7.5;
const M = 0.9;
const CW = W - M * 2;

const DEFAULT_THEME = {
  colors: { primary: "#1F3A5F", accent: "#C8553D", ink: "#1A1A1A", muted: "#6B7280", paper: "#F7F4EE", card: "#FFFFFF", rule: "#D9D4C9" },
  fonts: { title: "Source Han Sans SC", body: "Source Han Sans SC", mono: "JetBrains Mono" },
};

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
}

const hex = (c) => String(c || "000000").replace(/^#/, "").toUpperCase();

function mergeTheme(theme) {
  const t = theme || {};
  return {
    colors: { ...DEFAULT_THEME.colors, ...(t.colors || {}) },
    fonts: { ...DEFAULT_THEME.fonts, ...(t.fonts || {}) },
  };
}

function addFooter(slide, { source, page, theme }) {
  const c = theme.colors;
  slide.addShape("line", { x: M, y: 6.82, w: CW, h: 0, line: { color: hex(c.rule), width: 0.75 } });
  if (source) {
    slide.addText(source, {
      x: M, y: 6.9, w: CW - 1.2, h: 0.3, fontFace: theme.fonts.body, fontSize: 9.5,
      color: hex(c.muted), align: "left", valign: "middle", margin: 0,
    });
  }
  slide.addText(String(page), {
    x: W - M - 0.6, y: 6.9, w: 0.6, h: 0.3, fontFace: theme.fonts.body, fontSize: 9.5,
    color: hex(c.muted), align: "right", valign: "middle", margin: 0,
  });
}

function addHeader(slide, { kicker, title, theme }) {
  const c = theme.colors;
  if (kicker) {
    slide.addText(kicker, {
      x: M, y: 0.46, w: CW, h: 0.28, fontFace: theme.fonts.body, fontSize: 11, bold: true,
      color: hex(c.accent), charSpacing: 2, margin: 0, valign: "middle",
    });
  }
  slide.addText(title, {
    x: M, y: kicker ? 0.76 : 0.7, w: CW, h: 0.8, fontFace: theme.fonts.title,
    fontSize: 28, bold: true, color: hex(c.primary), margin: 0, valign: "middle",
  });
  slide.addShape("line", { x: M, y: 1.66, w: 2.2, h: 0, line: { color: hex(c.accent), width: 2.25 } });
}

function buildCover(pptx, s, theme, meta) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  slide.addShape("rect", { x: 0, y: 0, w: W, h: 0.28, fill: { color: hex(c.primary) }, line: { color: hex(c.primary), width: 0 } });
  slide.addShape("rect", { x: M, y: 1.55, w: 0.09, h: 3.55, fill: { color: hex(c.accent) }, line: { color: hex(c.accent), width: 0 } });
  slide.addText(s.title || meta.title, {
    x: M + 0.32, y: 1.65, w: 9.6, h: 1.9, fontFace: theme.fonts.title, fontSize: 40, bold: true,
    color: hex(c.primary), margin: 0, valign: "bottom",
  });
  if (s.subtitle) {
    slide.addText(s.subtitle, {
      x: M + 0.32, y: 3.7, w: 9.6, h: 0.9, fontFace: theme.fonts.body, fontSize: 19,
      color: hex(c.ink), margin: 0, valign: "top",
    });
  }
  const metaLine = s.meta || [meta.author, meta.institution, meta.date].filter(Boolean).join("  ·  ");
  if (metaLine) {
    slide.addText(metaLine, {
      x: M + 0.32, y: 4.75, w: 9.6, h: 0.5, fontFace: theme.fonts.body, fontSize: 13,
      color: hex(c.muted), margin: 0, valign: "middle",
    });
  }
  if (s.notes) slide.addNotes(s.notes);
  return slide;
}

function buildSection(pptx, s, theme, page) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  slide.addText(s.kicker || String(page).padStart(2, "0"), {
    x: M, y: 1.5, w: 2.6, h: 2.0, fontFace: theme.fonts.title, fontSize: 88, bold: true,
    color: hex(c.rule), margin: 0, valign: "middle",
  });
  slide.addText(s.title, {
    x: M + 2.6, y: 1.95, w: W - M * 2 - 2.6, h: 1.2, fontFace: theme.fonts.title,
    fontSize: 34, bold: true, color: hex(c.primary), margin: 0, valign: "bottom",
  });
  if (s.subtitle) {
    slide.addText(s.subtitle, {
      x: M + 2.6, y: 3.25, w: W - M * 2 - 2.6, h: 1.0, fontFace: theme.fonts.body,
      fontSize: 15, color: hex(c.muted), margin: 0, valign: "top",
    });
  }
  if (s.notes) slide.addNotes(s.notes);
  return slide;
}

function buildBullets(pptx, s, theme, page) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  addHeader(slide, { kicker: s.kicker, title: s.title, theme });
  const bullets = s.bullets || [];
  const joined = bullets.join("\n");
  const size = fitFontSize({ text: joined, widthIn: CW - 0.4, heightIn: 4.35, base: 22, min: 14, max: 24 });
  const paragraphs = bullets.map((b, i) => ({
    text: b,
    options: { bullet: { code: "25AA" }, breakLine: i < bullets.length - 1, paraSpaceAfter: 10 },
  }));
  slide.addText(paragraphs, {
    x: M + 0.05, y: 2.0, w: CW - 0.1, h: 4.4, fontFace: theme.fonts.body, fontSize: size,
    color: hex(c.ink), align: "left", valign: "top", margin: 0, lineSpacingMultiple: 1.25,
  });
  addFooter(slide, { source: s.source, page, theme });
  if (s.notes) slide.addNotes(s.notes);
  return { slide, charCount: joined.length };
}

function buildTwoCol(pptx, s, theme, page) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  addHeader(slide, { kicker: s.kicker, title: s.title, theme });
  const cardW = (CW - 0.4) / 2;
  [
    { col: s.left, x: M },
    { col: s.right, x: M + cardW + 0.4 },
  ].forEach(({ col, x }) => {
    slide.addShape("roundRect", {
      x, y: 1.95, w: cardW, h: 4.55, fill: { color: hex(c.card) },
      line: { color: hex(c.rule), width: 0.75 }, rectRadius: 0.06,
    });
    if (!col) return;
    slide.addText(col.heading || "", {
      x: x + 0.3, y: 2.2, w: cardW - 0.6, h: 0.5, fontFace: theme.fonts.title, fontSize: 17,
      bold: true, color: hex(c.accent), margin: 0, valign: "middle",
    });
    slide.addText((col.body || []).map((t, i, arr) => ({
      text: t, options: { bullet: { code: "25AA" }, breakLine: i < arr.length - 1, paraSpaceAfter: 6 },
    })), {
      x: x + 0.3, y: 2.85, w: cardW - 0.6, h: 3.4, fontFace: theme.fonts.body, fontSize: 14,
      color: hex(c.ink), margin: 0, valign: "top", lineSpacingMultiple: 1.2,
    });
  });
  addFooter(slide, { source: s.source, page, theme });
  if (s.notes) slide.addNotes(s.notes);
  return { slide, charCount: JSON.stringify([s.left, s.right]).length };
}

function buildImage(pptx, s, theme, page, dir) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  addHeader(slide, { kicker: s.kicker, title: s.title, theme });
  const imgPath = s.image ? path.resolve(dir, s.image) : null;
  const hasImg = imgPath && fs.existsSync(imgPath);
  const textW = hasImg ? 5.9 : CW;
  if (s.bullets && s.bullets.length) {
    const joined = s.bullets.join("\n");
    const size = fitFontSize({ text: joined, widthIn: textW - 0.3, heightIn: 4.1, base: 20, min: 13, max: 22 });
    slide.addText(s.bullets.map((t, i, arr) => ({
      text: t, options: { bullet: { code: "25AA" }, breakLine: i < arr.length - 1, paraSpaceAfter: 8 },
    })), {
      x: M, y: 2.0, w: textW, h: 4.4, fontFace: theme.fonts.body, fontSize: size,
      color: hex(c.ink), margin: 0, valign: "top", lineSpacingMultiple: 1.22,
    });
  }
  if (hasImg) {
    slide.addImage({ path: imgPath, x: W - M - 5.6, y: 1.95, w: 5.6, h: 4.25, sizing: { type: "contain", w: 5.6, h: 4.25 } });
  }
  if (s.caption) {
    slide.addText(s.caption, {
      x: W - M - 5.6, y: 6.25, w: 5.6, h: 0.35, fontFace: theme.fonts.body, fontSize: 10,
      color: hex(c.muted), margin: 0, valign: "middle", align: "left",
    });
  }
  addFooter(slide, { source: s.source, page, theme });
  if (s.notes) slide.addNotes(s.notes);
  return { slide, charCount: (s.bullets || []).join("").length };
}

function buildQuote(pptx, s, theme, page) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  slide.addText("“", {
    x: M, y: 0.9, w: 1.4, h: 1.4, fontFace: theme.fonts.title, fontSize: 96, bold: true,
    color: hex(c.accent), margin: 0, valign: "middle",
  });
  const size = fitFontSize({ text: s.quote || "", widthIn: CW - 0.6, heightIn: 3.4, base: 28, min: 17, max: 30 });
  slide.addText(s.quote || "", {
    x: M + 0.15, y: 2.05, w: CW - 0.3, h: 3.4, fontFace: theme.fonts.title, fontSize: size,
    color: hex(c.ink), margin: 0, valign: "top", lineSpacingMultiple: 1.3,
  });
  if (s.attribution) {
    slide.addText(s.attribution, {
      x: M, y: 5.75, w: CW, h: 0.4, fontFace: theme.fonts.body, fontSize: 14,
      color: hex(c.muted), align: "right", margin: 0, valign: "middle",
    });
  }
  addFooter(slide, { source: s.source, page, theme });
  if (s.notes) slide.addNotes(s.notes);
  return { slide, charCount: (s.quote || "").length };
}

function buildData(pptx, s, theme, page) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  addHeader(slide, { kicker: s.kicker, title: s.title, theme });
  const chart = s.chart || {};
  const data = [{ name: chart.seriesName || "数值", labels: chart.categories || [], values: chart.values || [] }];
  slide.addChart(pptx.ChartType.bar, data, {
    x: M, y: 1.95, w: 7.6, h: 4.35, barDir: "col",
    chartColors: [hex(c.primary), hex(c.accent), "8FA9C4", "D9A08C"],
    showLegend: false, showValue: true, dataLabelFontSize: 10, dataLabelColor: hex(c.ink),
    catAxisLabelFontSize: 10, catAxisLabelColor: hex(c.muted),
    valAxisLabelFontSize: 9, valAxisLabelColor: hex(c.muted),
    valGridLine: { style: "dash", color: "E5E0D6", size: 0.5 },
    border: { pt: 0, color: "FFFFFF" },
  });
  if (s.takeaway) {
    slide.addShape("roundRect", {
      x: W - M - 3.35, y: 1.95, w: 3.35, h: 3.1, fill: { color: hex(c.card) },
      line: { color: hex(c.rule), width: 0.75 }, rectRadius: 0.06,
    });
    slide.addText("结论", {
      x: W - M - 3.1, y: 2.12, w: 2.9, h: 0.32, fontFace: theme.fonts.body, fontSize: 11, bold: true,
      color: hex(c.accent), charSpacing: 2, margin: 0, valign: "middle",
    });
    slide.addText(s.takeaway, {
      x: W - M - 3.1, y: 2.5, w: 2.95, h: 2.35, fontFace: theme.fonts.body, fontSize: 15,
      color: hex(c.ink), margin: 0, valign: "top", lineSpacingMultiple: 1.25,
    });
  }
  addFooter(slide, { source: s.source, page, theme });
  if (s.notes) slide.addNotes(s.notes);
  return { slide, charCount: (s.takeaway || "").length };
}

function buildSummary(pptx, s, theme, page) {
  const c = theme.colors;
  const slide = pptx.addSlide();
  slide.background = { color: hex(c.paper) };
  addHeader(slide, { kicker: s.kicker || "小结", title: s.title, theme });
  const points = s.points || [];
  const rowH = Math.min(1.25, 4.3 / Math.max(points.length, 1));
  points.forEach((p, i) => {
    const y = 2.0 + i * (rowH + 0.18);
    slide.addText(String(i + 1).padStart(2, "0"), {
      x: M, y, w: 0.9, h: rowH, fontFace: theme.fonts.title, fontSize: 26, bold: true,
      color: hex(c.accent), margin: 0, valign: "middle",
    });
    slide.addText(p, {
      x: M + 1.0, y, w: CW - 1.0, h: rowH, fontFace: theme.fonts.body, fontSize: 17,
      color: hex(c.ink), margin: 0, valign: "middle",
    });
    if (i < points.length - 1) {
      slide.addShape("line", { x: M, y: y + rowH + 0.04, w: CW, h: 0, line: { color: hex(c.rule), width: 0.5 } });
    }
  });
  addFooter(slide, { source: s.source, page, theme });
  if (s.notes) slide.addNotes(s.notes);
  return { slide, charCount: points.join("").length };
}

function buildEnd(pptx, s, theme, page) {
  const slide = pptx.addSlide();
  slide.background = { color: hex(theme.colors.primary) };
  slide.addText(s.title || "谢谢", {
    x: 0, y: 2.55, w: W, h: 1.2, fontFace: theme.fonts.title, fontSize: 46, bold: true,
    color: "FFFFFF", align: "center", margin: 0, valign: "middle",
  });
  if (s.subtitle) {
    slide.addText(s.subtitle, {
      x: 0, y: 3.85, w: W, h: 0.6, fontFace: theme.fonts.body, fontSize: 16,
      color: "E8EDF4", align: "center", margin: 0, valign: "middle",
    });
  }
  slide.addText(String(page), {
    x: W - M - 0.6, y: 6.9, w: 0.6, h: 0.3, fontFace: theme.fonts.body, fontSize: 9.5,
    color: "C9D3E0", align: "right", margin: 0, valign: "middle",
  });
  if (s.notes) slide.addNotes(s.notes);
  return slide;
}

async function main() {
  const planPath = process.argv[2];
  if (!planPath) {
    console.error("用法: node build-deck.mjs plan.json --out deck.pptx");
    process.exit(2);
  }
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  const check = validatePlan(plan);
  if (!check.ok) {
    console.error("plan 校验失败:\n - " + check.errors.join("\n - "));
    process.exit(2);
  }
  const theme = mergeTheme(plan.theme);
  const meta = plan.meta || {};
  const dir = path.dirname(path.resolve(planPath));

  const pptx = new pptxgen();
  pptx.defineLayout({ name: "ACADEMIC_16_9", width: W, height: H });
  pptx.layout = "ACADEMIC_16_9";
  pptx.author = meta.author || "Innoscale";
  pptx.company = meta.institution || "Innoscale";
  pptx.title = meta.title || "学术演示文稿";
  pptx.subject = meta.event || meta.scenario || "academic";
  pptx.lang = "zh-CN";

  const stats = [];
  plan.slides.forEach((s, i) => {
    const page = i + 1;
    let r;
    switch (s.layout) {
      case "cover": r = { slide: buildCover(pptx, s, theme, meta), charCount: (s.title || "").length }; break;
      case "section": r = { slide: buildSection(pptx, s, theme, page), charCount: (s.title || "").length }; break;
      case "two-col": r = buildTwoCol(pptx, s, theme, page); break;
      case "image": r = buildImage(pptx, s, theme, page, dir); break;
      case "quote": r = buildQuote(pptx, s, theme, page); break;
      case "data": r = buildData(pptx, s, theme, page); break;
      case "summary": r = buildSummary(pptx, s, theme, page); break;
      case "end": r = { slide: buildEnd(pptx, s, theme, page), charCount: (s.title || "").length }; break;
      default: r = buildBullets(pptx, s, theme, page);
    }
    stats.push({ index: page, layout: s.layout, title: s.title || "", charCount: r.charCount || 0 });
  });

  const out = path.resolve(arg("--out", path.join(dir, "deck.pptx")));
  ensureDir(path.dirname(out));
  await pptx.writeFile({ fileName: out });
  const statsPath = out.replace(/\.pptx$/i, "") + ".stats.json";
  fs.writeFileSync(statsPath, JSON.stringify({ meta, theme, slides: stats }, null, 2));
  console.log(JSON.stringify({ ok: true, out, statsPath, slides: stats.length, bytes: fs.statSync(out).size }, null, 2));
}

main().catch((e) => {
  console.error("生成失败:", e && e.stack ? e.stack : e);
  process.exit(1);
});
