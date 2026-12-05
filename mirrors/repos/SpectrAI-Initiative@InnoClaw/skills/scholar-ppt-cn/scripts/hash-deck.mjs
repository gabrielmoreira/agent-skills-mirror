import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { sha256File } from "./core.mjs";

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
}

/** 终稿哈希：把 pptx 与质检报告一起固定下来，方便版本比对 */
async function main() {
  const deck = process.argv[2];
  if (!deck || !fs.existsSync(deck)) {
    console.error("用法: node hash-deck.mjs deck.pptx [--report final-report.json]");
    process.exit(2);
  }
  const { sha256, bytes } = sha256File(deck);
  const zip = await JSZip.loadAsync(fs.readFileSync(deck));
  const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
  const media = Object.keys(zip.files).filter((n) => n.startsWith("ppt/media/")).length;
  const report = {
    file: path.basename(deck),
    absolutePath: path.resolve(deck),
    bytes,
    sha256,
    slides,
    media,
    generatedAt: new Date().toISOString(),
    verify: `shasum -a 256 "${path.basename(deck)}"  # 应等于 ${sha256}`,
  };
  const out = arg("--report") || deck.replace(/\.pptx$/i, "") + ".final.json";
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: true, report: out, ...report }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
