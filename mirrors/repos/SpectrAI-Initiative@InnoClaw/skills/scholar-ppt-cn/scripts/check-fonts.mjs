import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import JSZip from "jszip";

const FONT_DIRS = [
  "/usr/share/fonts",
  "/usr/local/share/fonts",
  "/System/Library/Fonts",
  "/Library/Fonts",
  path.join(os.homedir(), "Library/Fonts"),
  "C:/Windows/Fonts",
];

const CJK_FALLBACKS = ["PingFang SC", "Hiragino Sans GB", "Source Han Sans SC", "Noto Sans CJK SC", "Microsoft YaHei", "SimHei", "Songti SC"];
const CJK_HINT = /pingfang|hiragino|songti|heiti|kaiti|fangsong|source.?han|noto.?sans.?cjk|noto.?serif.?cjk|simhei|simsun|msyh|yahei|wqy|droid.?sans.?fallback/i;

function walk(dir, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(e.name);
  }
  return out;
}

export function scanSystemFonts() {
  const files = [];
  for (const d of FONT_DIRS) files.push(...walk(d));
  return {
    total: files.length,
    cjk: [...new Set(files.filter((f) => CJK_HINT.test(f)))].sort(),
  };
}

/** 只取幻灯片里实际引用的字体（run 级 latin），不把主题回退列表算进去 */
export async function referencedFonts(pptxPath) {
  const zip = await JSZip.loadAsync(fs.readFileSync(pptxPath));
  const counts = new Map();
  for (const name of Object.keys(zip.files)) {
    if (!/^ppt\/slides\/slide\d+\.xml$/.test(name)) continue;
    const xml = await zip.file(name).async("string");
    const re = /<a:rPr[\s\S]*?<\/a:rPr>/g;
    let block;
    while ((block = re.exec(xml))) {
      const m = /<a:latin typeface="([^"]+)"/.exec(block[0]);
      if (m && m[1] && !m[1].startsWith("+")) counts.set(m[1], (counts.get(m[1]) || 0) + 1);
    }
  }
  return [...counts.entries()].map(([face, count]) => ({ face, count })).sort((a, b) => b.count - a.count);
}

function installedFamily(face) {
  const needle = face.toLowerCase().replace(/[\s-]+/g, "");
  const sys = scanSystemFonts().cjk.map((f) => f.toLowerCase().replace(/[\s-]+/g, ""));
  if (face === "PingFang SC") return sys.some((f) => f.includes("pingfang"));
  return sys.some((f) => f.includes(needle.slice(0, 10)));
}

async function main() {
  const deck = process.argv[2];
  const sys = scanSystemFonts();
  const refs = deck && fs.existsSync(deck) ? await referencedFonts(deck) : [];
  const missing = refs.filter((r) => !installedFamily(r.face)).map((r) => r.face);
  const report = {
    host: `${os.platform()} ${os.arch()}`,
    fontDirs: FONT_DIRS.filter((d) => fs.existsSync(d)),
    systemFontFiles: sys.total,
    cjkCandidates: sys.cjk.slice(0, 20),
    referenced: refs,
    missingOnThisHost: missing,
    suggestedFallbacks: CJK_FALLBACKS,
    note: missing.length
      ? `本机没有 ${missing.join("、")}，PowerPoint 会回退字幕；建议改用本机已有的 ${CJK_FALLBACKS.join(" / ")} 之一后重生成。`
      : "幻灯片引用的字体在本机均有可匹配文件。",
  };
  console.log(JSON.stringify(report, null, 2));
  if (process.argv.includes("--strict") && missing.length) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
