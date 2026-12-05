import fs from "node:fs";
import JSZip from "jszip";
import { ensureDir } from "./core.mjs";

const FALLBACK = {
  colors: { primary: "#1F3A5F", accent: "#C8553D", ink: "#1A1A1A", muted: "#6B7280", paper: "#F7F4EE", card: "#FFFFFF", rule: "#D9D4C9" },
  fonts: { title: "Source Han Sans SC", body: "Source Han Sans SC", mono: "JetBrains Mono" },
};

function pick(xml, tag) {
  const m = new RegExp(`<a:${tag}[^>]*>\\s*<a:(srgbClr|sysClr)[^>]*?(?:val|lastClr)="([0-9A-Fa-f]{6})"`, "i").exec(xml);
  return m ? `#${m[2].toUpperCase()}` : null;
}

function fontOf(xml, tag) {
  const m = new RegExp(`<a:${tag}[^>]*typeface="([^"]*)"`, "i").exec(xml);
  return m && m[1] ? m[1] : null;
}

/** 从旧 deck 的 theme1.xml 提取视觉基因 */
export async function extractTheme(pptxPath) {
  const buf = fs.readFileSync(pptxPath);
  const zip = await JSZip.loadAsync(buf);
  const themeFile = Object.keys(zip.files).find((n) => /^ppt\/theme\/theme\d+\.xml$/.test(n));
  if (!themeFile) return { source: null, ...FALLBACK };
  const xml = await zip.file(themeFile).async("string");
  const scheme = (xml.match(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/) || [""])[0];
  const fontsBlock = (xml.match(/<a:fontScheme[\s\S]*?<\/a:fontScheme>/) || [""])[0];
  return {
    source: themeFile,
    colors: {
      primary: pick(scheme, "dk2") || pick(scheme, "accent1") || FALLBACK.colors.primary,
      accent: pick(scheme, "accent1") || FALLBACK.colors.accent,
      ink: pick(scheme, "dk1") || FALLBACK.colors.ink,
      muted: pick(scheme, "dk2") || FALLBACK.colors.muted,
      paper: pick(scheme, "lt1") || FALLBACK.colors.paper,
      card: pick(scheme, "lt2") || FALLBACK.colors.card,
      rule: pick(scheme, "accent2") || FALLBACK.colors.rule,
    },
    fonts: {
      title: fontOf(fontsBlock, "majorFont") || FALLBACK.fonts.title,
      body: fontOf(fontsBlock, "minorFont") || FALLBACK.fonts.body,
      mono: FALLBACK.fonts.mono,
    },
  };
}

async function main() {
  const src = process.argv[2];
  const out = process.argv[4] || "theme-extracted.json";
  if (!src) {
    console.log(JSON.stringify({ source: null, ...FALLBACK }, null, 2));
    return;
  }
  const theme = await extractTheme(src);
  ensureDir(require("node:path").dirname(out));
  fs.writeFileSync(out, JSON.stringify(theme, null, 2));
  console.log(JSON.stringify({ ok: true, out, theme }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("theme.mjs")) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
