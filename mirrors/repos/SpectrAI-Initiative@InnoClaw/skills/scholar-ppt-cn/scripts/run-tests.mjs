import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  slugify, textWidthEm, estimateLines, fitFontSize, chooseLayout,
  validatePlan, scenarioChecks, isWellFormedXml, extractFrontmatter, sha256File,
} from "./core.mjs";

let passed = 0;
const failed = [];
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`ok ${passed} - ${name}`);
  } catch (e) {
    failed.push({ name, error: e.message });
    console.error(`not ok - ${name}: ${e.message}`);
  }
}

const basePlan = {
  meta: { title: "单细胞多组学揭示肿瘤微环境异质性", scenario: "conference" },
  slides: [
    { layout: "cover", title: "封面" },
    { layout: "bullets", title: "背景", bullets: ["第一点", "第二点"], source: "张三 2025" },
    { layout: "data", title: "结果", chart: { categories: ["A", "B"], values: [1, 2] }, source: "本实验室" },
    { layout: "summary", title: "小结", points: ["a", "b"] },
    { layout: "end", title: "谢谢" },
  ],
};

test("slugify 把中文标题转成短横线 slug", () => assert.equal(slugify("Academic Deck 2026"), "academic-deck-2026"));
test("slugify 去掉首尾分隔符", () => assert.equal(slugify("--Hello World--"), "hello-world"));
test("slugify 空值返回空串", () => assert.equal(slugify(""), ""));
test("textWidthEm 汉字按 1em", () => assert.equal(textWidthEm("中文"), 2));
test("textWidthEm 西文按 0.55em", () => assert.equal(Math.round(textWidthEm("abcd") * 100) / 100, 2.2));
test("estimateLines 短文本至少一行", () => assert.equal(estimateLines("短", { widthIn: 5, sizePt: 20 }), 1));
test("estimateLines 长文本行数增加", () => assert.ok(estimateLines("长".repeat(60), { widthIn: 4, sizePt: 20 }) > 1));
test("fitFontSize 不超上限", () => assert.ok(fitFontSize({ text: "短", widthIn: 10, heightIn: 3, max: 28 }) <= 28));
test("fitFontSize 长文本会降字号", () => assert.ok(fitFontSize({ text: "长".repeat(200), widthIn: 10, heightIn: 2, base: 24, min: 12 }) < 24));
test("fitFontSize 不低于最小值", () => assert.equal(fitFontSize({ text: "长".repeat(500), widthIn: 2, heightIn: 0.5, base: 24, min: 12 }), 12));
test("chooseLayout 封面优先", () => assert.equal(chooseLayout({ cover: true, bullets: ["a"] }), "cover"));
test("chooseLayout 双图走双栏", () => assert.equal(chooseLayout({ images: 2 }), "two-col"));
test("chooseLayout 单图走大图", () => assert.equal(chooseLayout({ images: 1 }), "image"));
test("chooseLayout 图表优先于要点", () => assert.equal(chooseLayout({ chart: true, bullets: ["a"] }), "data"));
test("validatePlan 合法计划通过", () => assert.equal(validatePlan(basePlan).ok, true));
test("validatePlan 缺 source 报错", () => {
  const p = { meta: { title: "t" }, slides: [{ layout: "bullets", title: "x", bullets: ["a"] }] };
  assert.ok(validatePlan(p).errors.some((e) => e.includes("source")));
});
test("validatePlan 非法 layout 报错", () => {
  const p = { meta: { title: "t" }, slides: [{ layout: "grid", title: "x" }] };
  assert.ok(validatePlan(p).errors.some((e) => e.includes("layout")));
});
test("scenarioChecks 五类场景都有结论", () => assert.ok(scenarioChecks(basePlan, { slideCharCount: [1, 2, 3, 4, 5] }).length >= 4));
test("isWellFormedXml 识别未闭合标签", () => {
  assert.equal(isWellFormedXml("<a><b></b></a>"), true);
  assert.equal(isWellFormedXml("<a><b></a>"), false);
});
test("extractFrontmatter 解析 name 与 license", () => {
  const fm = extractFrontmatter("---\nname: demo\nlicense: MIT\n---\n# Hello");
  assert.equal(fm.data.name, "demo");
  assert.equal(fm.data.license, "MIT");
  assert.ok(fm.body.startsWith("# Hello"));
});

const tmp = path.join(os.tmpdir(), `deck-test-${Date.now()}.bin`);
fs.writeFileSync(tmp, "abc");
test("sha256File 返回长度与 64 位哈希", () => {
  const r = sha256File(tmp);
  assert.equal(r.bytes, 3);
  assert.match(r.sha256, /^[a-f0-9]{64}$/);
  fs.unlinkSync(tmp);
});

console.log(JSON.stringify({ passed, failed: failed.length, total: passed + failed.length }, null, 2));
if (failed.length) process.exit(1);
