import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ensureDir } from "./core.mjs";

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
}

function which(bin) {
  try {
    return execFileSync("sh", ["-c", `command -v ${bin}`], { encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

/** 渲染预览：优先 LibreOffice（可逐页导出），macOS 退到 qlmanage（只有首页），都没有就明确 SKIP */
async function main() {
  const deck = process.argv[2];
  if (!deck || !fs.existsSync(deck)) {
    console.error("用法: node render-preview.mjs deck.pptx --out preview/");
    process.exit(2);
  }
  const outDir = ensureDir(path.resolve(arg("--out", "preview")));
  const soffice = which("soffice") || which("libreoffice");
  const result = { deck: path.basename(deck), outDir, renderer: null, pages: [], status: "SKIP", note: "" };

  if (soffice) {
    execFileSync(soffice, ["--headless", "--convert-to", "pdf", "--outdir", outDir, deck], { stdio: "pipe" });
    const pdf = path.join(outDir, path.basename(deck).replace(/\.pptx$/i, ".pdf"));
    const pdftoppm = which("pdftoppm");
    result.renderer = "libreoffice";
    result.pdf = pdf;
    if (pdftoppm) {
      execFileSync(pdftoppm, ["-r", "110", "-png", pdf, path.join(outDir, "slide")], { stdio: "pipe" });
      result.pages = fs.readdirSync(outDir).filter((f) => /^slide-\d+\.png$/.test(f)).sort();
    }
    result.status = result.pages.length ? "OK" : "PARTIAL";
    result.note = result.pages.length ? "逐页 PNG 已导出" : "PDF 已生成，但缺 pdftoppm，未导出逐页图";
  } else if (process.platform === "darwin" && which("qlmanage")) {
    execFileSync("qlmanage", ["-t", "-s", "1600", "-o", outDir, deck], { stdio: "pipe" });
    result.renderer = "qlmanage";
    result.pages = fs.readdirSync(outDir).filter((f) => f.endsWith(".png"));
    result.status = result.pages.length ? "PARTIAL" : "SKIP";
    result.note = result.pages.length
      ? "macOS Quick Look 只渲染首页缩略图，逐页质检需装 LibreOffice"
      : "Quick Look 未生成缩略图";
  } else {
    result.note = "本机既无 LibreOffice 也无 qlmanage，渲染预览未执行（静态质检已覆盖结构、字数、字体与媒体计数）";
  }

  const reportPath = path.join(outDir, "render-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
