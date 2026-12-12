#!/usr/bin/env node
// Print the control height ladder from the primitive sources on this branch.
//
// Usage: node .agents/skills/kortix-design-system/scripts/controls.mjs
//
// The output is the truth for control sizes. It wins over the skill text, over
// memory and over chat history, because it reads the code you will ship. Run it
// before you choose a `size` for a Button, Input, SelectTrigger, TabsList,
// Toggle or InputGroupButton.
//
// Exit 0 = printed. Exit 2 = a source file or a size block was not found: the
// primitives on this branch use another ladder (design-system-v2 does). Read
// them by hand, and do not use the tables in references/controls.md.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return process.cwd();
  }
})();
const P = join(root, 'packages/ui/src/primitives');

function read(file) {
  try {
    return readFileSync(join(P, file), 'utf8');
  } catch {
    console.error(`controls.mjs: cannot read packages/ui/src/primitives/${file}`);
    process.exit(2);
  }
}

/** The text of the `{ … }` object that follows `marker` (searched from `from`). */
function block(src, marker, from = 0) {
  const at = src.indexOf(marker, from);
  if (at < 0) return null;
  const open = src.indexOf('{', at + marker.length - 1);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return { text: src.slice(open + 1, i), end: i };
  }
  return null;
}

/** `key: 'classes'` entries of an object literal, with @deprecated marks. */
function entries(text) {
  const out = [];
  const re = /(['"]?)([\w-]+)\1\s*:\s*(['"`])([\s\S]*?)\3\s*,/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const before = text.slice(last, m.index);
    out.push({ key: m[2], cls: m[4], deprecated: /@deprecated/.test(before) });
    last = m.index + m[0].length;
  }
  return out;
}

function need(x, what) {
  if (!x) {
    console.error(`controls.mjs: ${what} not found. The primitives on this branch use another ladder: read packages/ui/src/primitives by hand and ignore the tables in references/controls.md.`);
    process.exit(2);
  }
  return x;
}

const num = (s) => Number.parseFloat(s);
const hUnits = (cls) => {
  const size = cls.match(/(?:^|\s)size-(\d+(?:\.\d+)?)(?=\s|$)/);
  if (size) return num(size[1]);
  const h = cls.match(/(?:^|\s)h-(\d+(?:\.\d+)?)(?=\s|$)/);
  if (h) return num(h[1]);
  return null;
};

// ── Spacing unit ─────────────────────────────────────────────────────────────
const tokens = readFileSync(join(root, 'packages/ui/src/styles/tokens.css'), 'utf8');
const spacingRem = num(need(tokens.match(/--spacing:\s*([\d.]+)rem/), '--spacing in tokens.css')[1]);
const unitPx = spacingRem * 16;
const px = (u) => Math.round(u * unitPx);

// ── Button ───────────────────────────────────────────────────────────────────
const button = read('button.tsx');
const bStart = button.indexOf('buttonVariants');
const bVariants = entries(need(block(button, 'variant: {', bStart), 'Button variant block').text);
const bSizeBlock = need(block(button, 'size: {', bStart), 'Button size block');
const bSizes = entries(bSizeBlock.text);
const bDefaults = block(button, 'defaultVariants: {', bStart)?.text ?? '';
const bDefaultSize = need(bDefaults.match(/size:\s*'([\w-]+)'/), 'Button default size')[1];
const bDefaultVariant = need(bDefaults.match(/variant:\s*'([\w-]+)'/), 'Button default variant')[1];
const lineUnits = num(button.match(/leading-(\d+(?:\.\d+)?)/)?.[1] ?? '5.5');
for (const s of bSizes) {
  const square = s.cls.match(/(?:^|\s)size-(\d+(?:\.\d+)?)(?=\s|$)/);
  const py = s.cls.match(/(?:^|\s)py-(\d+(?:\.\d+)?)/);
  s.icon = Boolean(square);
  // A fixed `h-*` wins; an older ladder took the height from the line plus `py-*`.
  s.units = hUnits(s.cls) ?? (py ? lineUnits + 2 * num(py[1]) : null);
}

// ── Input ────────────────────────────────────────────────────────────────────
const input = read('input.tsx');
const iSizes = [...input.matchAll(/size === '([\w-]+)' && '([^']+)'/g)].map((m) => ({ key: m[1], units: hUnits(m[2]) }));
const iDefault = input.match(/function Input\([^)]*size = '([\w-]+)'/)?.[1] ?? '?';

// ── SelectTrigger (and every overlay trigger) ───────────────────────────────
const trig = read('trigger-variants.ts');
const tSizes = entries(need(block(trig, 'size: {'), 'trigger size block').text).map((e) => ({ ...e, units: hUnits(e.cls) }));
const tDefault = (block(trig, 'defaultVariants: {')?.text ?? '').match(/size:\s*'([\w-]+)'/)?.[1] ?? '?';

// ── TabsList ─────────────────────────────────────────────────────────────────
const tabs = read('tabs.tsx');
const tabList = entries(need(block(tabs, 'tabsListHeightClasses'), 'tabsListHeightClasses').text).map((e) => ({ ...e, units: hUnits(e.cls) }));
const tabsDefault = tabs.match(/function TabsListRenderer[\s\S]*?size = '([\w-]+)'/)?.[1] ?? '?';

// ── Toggle ───────────────────────────────────────────────────────────────────
const toggle = read('toggle.tsx');
const togSizes = entries(need(block(toggle, 'size: {'), 'Toggle size block').text).map((e) => ({ ...e, units: hUnits(e.cls) }));
const togDefault = (block(toggle, 'defaultVariants: {')?.text ?? '').match(/size:\s*'([\w-]+)'/)?.[1] ?? '?';

// ── InputGroup ───────────────────────────────────────────────────────────────
const ig = read('input-group.tsx');
const igUnits = hUnits(need(ig.match(/data-slot="input-group"[\s\S]*?'[^']*?(?:^|\s)(h-\d+)(?=\s|')/), 'InputGroup height')[1]);
const igbStart = ig.indexOf('inputGroupButtonVariants');
const igbSizes = entries(need(block(ig, 'size: {', igbStart), 'InputGroupButton size block').text)
  // An empty size class (`sm`) inherits the default Button's height.
  .map((e) => ({ ...e, units: e.cls.trim() ? hUnits(e.cls) : bSizes.find((b) => b.key === bDefaultSize)?.units }));
const igbDefault = ig.match(/function InputGroupButton[\s\S]*?size = '([\w-]+)'/)?.[1] ?? '?';
const searchDefault = ig.match(/function InputGroupSearchInput[\s\S]*?size = '([\w-]+)'/)?.[1] ?? '?';

// Every parsed size must have a height; a parse that drifted would print NaN.
for (const [what, list] of [['Button', bSizes], ['Input', iSizes], ['SelectTrigger', tSizes], ['TabsList', tabList], ['Toggle', togSizes], ['InputGroupButton', igbSizes]]) {
  need(list.length > 0 && list.every((s) => Number.isFinite(s.units)), `${what} size heights`);
}
need(['sm', 'md'].every((k) => iSizes.some((s) => s.key === k)), 'Input sm and md sizes');
for (const [what, list, def] of [['Button', bSizes, bDefaultSize], ['Input', iSizes, iDefault], ['SelectTrigger', tSizes, tDefault], ['TabsList', tabList, tabsDefault], ['Toggle', togSizes, togDefault], ['InputGroupButton', igbSizes, igbDefault], ['InputGroupSearchInput', iSizes, searchDefault]]) {
  need(Number.isFinite(list.find((s) => s.key === def)?.units), `${what} default size (${def})`);
}
// ── Table ────────────────────────────────────────────────────────────────────
const rows = new Map();
const add = (units, col, label) => {
  if (units == null) return;
  if (!rows.has(units)) rows.set(units, {});
  const r = rows.get(units);
  (r[col] ??= []).push(label);
};
const mark = (key, def, deprecated) => `${key}${key === def ? ' (default)' : ''}${deprecated ? ' (deprecated)' : ''}`;
for (const s of bSizes) add(s.units, s.icon ? 'Button icon' : 'Button text', mark(s.key, bDefaultSize, s.deprecated));
for (const s of iSizes) add(s.units, 'Input', mark(s.key, iDefault));
for (const s of tSizes) add(s.units, 'SelectTrigger', mark(s.key, tDefault));
for (const s of tabList) add(s.units, 'TabsList', mark(s.key, tabsDefault));
for (const s of togSizes) add(s.units, 'Toggle', mark(s.key, togDefault));
add(igUnits, 'InputGroup', 'fixed');
for (const s of igbSizes) add(s.units, 'InputGroupButton', mark(s.key, igbDefault));

const cols = ['Button text', 'Button icon', 'Input', 'SelectTrigger', 'TabsList', 'Toggle', 'InputGroup', 'InputGroupButton'];
let sha = '';
try {
  sha = execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
} catch {}

console.log(`Kortix control ladder, read from packages/ui/src/primitives at ${sha || 'this checkout'}`);
console.log('Button heights are fixed (`h-*` / `size-*`): a bordered variant is the same height as a filled one.');
console.log(`--spacing ${spacingRem}rem: 1 unit = ${unitPx.toFixed(2)}px. Prop names do NOT match across components: read across a row.\n`);
console.log(`| Height | ${cols.join(' | ')} |`);
console.log(`| --- | ${cols.map(() => '---').join(' | ')} |`);
for (const u of [...rows.keys()].sort((a, b) => a - b)) {
  const r = rows.get(u);
  console.log(`| ${px(u)}px (${u}u) | ${cols.map((c) => (r[c] ? r[c].map((x) => `\`${x}\``).join(', ') : '·')).join(' | ')} |`);
}
const bDefUnits = bSizes.find((s) => s.key === bDefaultSize)?.units;
const iDefUnits = iSizes.find((s) => s.key === iDefault)?.units;
const sDefUnits = iSizes.find((s) => s.key === searchDefault)?.units;
console.log(`\nDefaults with no size prop: Button ${px(bDefUnits)}px, Input ${px(iDefUnits)}px, SelectTrigger ${px(tSizes.find((s) => s.key === tDefault)?.units)}px, TabsList ${px(tabList.find((s) => s.key === tabsDefault)?.units)}px, InputGroup ${px(igUnits)}px, InputGroupSearchInput ${px(sDefUnits)}px (size="${searchDefault}").`);
console.log(`Button default variant: "${bDefaultVariant}". ${bVariants.length} variants exist; new code uses the short list in references/controls.md ("Button variants").`);
const dep = bSizes.filter((s) => s.deprecated).map((s) => s.key);
if (dep.length) console.log(`Deprecated Button sizes (never write them): ${dep.join(', ')}.`);
