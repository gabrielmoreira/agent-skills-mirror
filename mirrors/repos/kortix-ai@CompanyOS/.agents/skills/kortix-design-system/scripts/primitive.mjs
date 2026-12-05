#!/usr/bin/env node
// Print what a @kortix/ui primitive really offers, read from its source on this branch.
//
// Usage:
//   node .agents/skills/kortix-design-system/scripts/primitive.mjs tabs modal sheet
//   node .agents/skills/kortix-design-system/scripts/primitive.mjs --list
//
// For each primitive it prints: the exported names, every variant group with its
// keys and default, string-union prop types, default prop values, and anything
// marked @deprecated. Run it before you use a component you have not used in
// this session. Its output wins over the skill text, memory and chat history.
//
// It is a best-effort regex reader, not a type checker. When a section is empty
// or looks wrong, open the file it names and read the props there.
//
// Exit 0 = printed. Exit 2 = a name matches no file in packages/ui/src/primitives.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return process.cwd();
  }
})();
const DIR = join(root, 'packages/ui/src/primitives');
const REL = 'packages/ui/src/primitives';

const all = readdirSync(DIR)
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.|\.generated\./.test(f))
  .map((f) => f.replace(/\.tsx?$/, ''))
  .sort();

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help')) {
  console.log('usage: primitive.mjs <name> [<name> …] | --list');
  process.exit(args.length === 0 ? 2 : 0);
}
if (args.includes('--list')) {
  console.log(all.join('\n'));
  process.exit(0);
}

/** The text between the brace that opens at `open` and its match. */
function braces(src, open) {
  let depth = 0;
  let quote = null;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      i = src.indexOf('*/', i) + 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '/' && src[i - 1] !== ':') {
      const end = src.indexOf('\n', i);
      i = end < 0 ? src.length : end;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  return null;
}

/** Top-level `key:` names of an object literal body, with @deprecated marks. */
function keys(body) {
  const names = [];
  let depth = 0;
  let quote = null;
  let lastComment = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && body[i + 1] === '*') {
      const end = body.indexOf('*/', i);
      lastComment = body.slice(i, end + 2);
      i = end + 1;
      continue;
    }
    if (c === '/' && body[i + 1] === '/') {
      const end = body.indexOf('\n', i);
      i = end < 0 ? body.length : end;
      continue;
    }
    if (depth === 0) {
      const m = body.slice(i).match(/^(['"]?)([\w-]+)\1\s*:/);
      if (m && /[\s,{]|^$/.test(body[i - 1] ?? '')) {
        names.push(`${m[2]}${/@deprecated/.test(lastComment) ? ' (deprecated)' : ''}`);
        lastComment = '';
        i += m[0].length - 1;
        continue;
      }
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth--;
  }
  return names;
}

function report(name) {
  const file = ['.tsx', '.ts'].map((ext) => `${name}${ext}`).find((f) => {
    try {
      readFileSync(join(DIR, f));
      return true;
    } catch {
      return false;
    }
  });
  if (!file) {
    const near = all.filter((n) => n.includes(name) || name.includes(n)).slice(0, 6);
    console.error(`primitive.mjs: no ${REL}/${name}.tsx.${near.length ? ` Did you mean: ${near.join(', ')}?` : ''} Run with --list.`);
    return false;
  }
  const src = readFileSync(join(DIR, file), 'utf8');
  const lines = src.split('\n').length;
  console.log(`\n## ${name}  (${REL}/${file}, ${lines} lines; import from '@kortix/ui/${name}')`);

  // Exports.
  const exported = new Set();
  for (const m of src.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+([A-Za-z_]\w*)/g)) exported.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) {
      const n = part.trim().split(/\s+as\s+/).pop();
      if (n && !/^type\s/.test(part.trim())) exported.add(n.replace(/^type\s+/, ''));
    }
  }
  const comps = [...exported].filter((n) => /^[A-Z]/.test(n) && !/^[A-Z_0-9]+$/.test(n)).sort();
  const other = [...exported].filter((n) => !comps.includes(n)).sort();
  console.log(`Components: ${comps.join(', ') || '(none found)'}`);
  if (other.length) console.log(`Other exports: ${other.join(', ')}`);

  // cva variant groups.
  for (const m of src.matchAll(/(?:const|let)\s+(\w+)\s*=\s*cva\(/g)) {
    const from = m.index + m[0].length;
    const vAt = src.indexOf('variants:', from);
    const next = src.slice(from).search(/\n(?:const|function|export)\s/);
    const limit = next < 0 ? src.length : from + next;
    if (vAt < 0 || vAt > limit) continue;
    const vBody = braces(src, src.indexOf('{', vAt));
    if (!vBody) continue;
    const dAt = src.indexOf('defaultVariants:', vAt);
    const dBody = dAt > 0 && dAt < limit + 400 ? braces(src, src.indexOf('{', dAt)) : '';
    const defaults = Object.fromEntries([...(dBody ?? '').matchAll(/([\w-]+)\s*:\s*['"]?([\w-]+)['"]?/g)].map((d) => [d[1], d[2]]));
    console.log(`Variants (${m[1]}):`);
    for (const group of keys(vBody)) {
      const g = group.replace(' (deprecated)', '');
      const gAt = vBody.search(new RegExp(`(?:^|[\\s,{])['"]?${g}['"]?\\s*:\\s*\\{`));
      if (gAt < 0) continue;
      const gBody = braces(vBody, vBody.indexOf('{', gAt + 1));
      const ks = keys(gBody ?? '');
      console.log(`  ${g}: ${ks.join(', ')}${defaults[g] ? `   [default: ${defaults[g]}]` : ''}`);
    }
  }

  // Class maps: `const xClasses: Record<…> = { key: '…' }` and plain object maps of class strings.
  for (const m of src.matchAll(/const\s+(\w+)\s*(?::\s*Record<[^=]+>)?\s*=\s*\{/g)) {
    const body = braces(src, m.index + m[0].length - 1);
    if (!body || body.length > 4000) continue;
    const ks = keys(body);
    if (ks.length < 2 || ks.length > 14) continue;
    if (!/['"`][^'"`]*\b(?:h-|size-|px-|py-|bg-|text-|border|rounded|gap-)/.test(body)) continue;
    const heights = ks.map((k) => {
      const key = k.replace(' (deprecated)', '');
      const v = body.match(new RegExp(`(?:^|[\\s,])['"]?${key}['"]?\\s*:\\s*(['"\`])([^'"\`]*)\\1`));
      const h = v?.[2].match(/(?:^|\s)(?:h|size)-(\d+(?:\.\d+)?)(?=\s|$)/);
      return h ? `${k} (${Math.round(Number(h[1]) * 3.68)}px)` : k;
    });
    console.log(`Map ${m[1]}: ${heights.join(', ')}`);
  }

  // String-literal unions.
  for (const m of src.matchAll(/(?:export\s+)?type\s+(\w+)\s*=\s*((?:\s*\|?\s*'[\w-]+')(?:\s*\|\s*'[\w-]+')+)\s*;/g)) {
    console.log(`Type ${m[1]}: ${[...m[2].matchAll(/'([\w-]+)'/g)].map((x) => x[1]).join(' | ')}`);
  }
  for (const m of src.matchAll(/(\w+)\??\s*:\s*((?:'[\w-]+'\s*\|\s*)+'[\w-]+')\s*;/g)) {
    console.log(`Prop ${m[1]}: ${[...m[2].matchAll(/'([\w-]+)'/g)].map((x) => x[1]).join(' | ')}`);
  }

  // Default prop values, per function component.
  for (const m of src.matchAll(/function\s+([A-Z]\w*)\s*(?:<[^>]*>)?\s*\(\s*\{/g)) {
    const body = braces(src, m.index + m[0].length - 1);
    if (!body) continue;
    const defs = [...body.matchAll(/(?:^|[\s,])(\w+)\s*=\s*('[^']*'|"[^"]*"|true|false|-?\d+(?:\.\d+)?)(?=\s*[,\n]|\s*$)/g)].map((d) => `${d[1]}=${d[2]}`);
    if (defs.length) console.log(`Defaults ${m[1]}: ${defs.join(', ')}`);
  }

  // Deprecations.
  const deps = [...src.matchAll(/@deprecated\s+([^\n*]+)/g)].map((d) => d[1].trim());
  if (deps.length) console.log(`Deprecated notes:\n${[...new Set(deps)].map((d) => `  - ${d}`).join('\n')}`);
  return true;
}

let ok = true;
for (const name of args.filter((a) => !a.startsWith('--'))) ok = report(name.replace(/\.tsx?$/, '')) && ok;
process.exit(ok ? 0 : 2);
