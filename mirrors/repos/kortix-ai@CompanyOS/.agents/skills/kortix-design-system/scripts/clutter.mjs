#!/usr/bin/env node
// Count what crowds a screen, per surface, in the TSX files you changed.
//
// Usage:
//   node .agents/skills/kortix-design-system/scripts/clutter.mjs <file.tsx> [<file.tsx> …]
//   node .agents/skills/kortix-design-system/scripts/clutter.mjs --all <file.tsx>    every row, not only OVER
//   node .agents/skills/kortix-design-system/scripts/clutter.mjs --json <file.tsx>
//
// A surface is the in-flow JSX of one component in the file, or one overlay in it
// (ModalContent, SheetContent, SplitSheetContent, PopoverContent,
// DropdownMenuContent, …). For each surface the script counts primary buttons,
// footer buttons, bordered boxes and how deep they nest, helper lines, badges,
// alerts, separators, tab bars, eyebrow labels, text sizes, fields and menu
// rows, and compares each count with the budget in references/restraint.md.
//
// It reads JSX with a tolerant scanner, not a compiler. It sees one file at a
// time, so a page split over five files is five reports: add the counts. A
// line marked OVER names the lines to read. Fix it, or say in the handoff why
// that surface needs it.
//
// Exit 0 = every surface is inside the budget. Exit 1 = at least one OVER.
// Exit 2 = a file could not be read.

import { readFileSync } from 'node:fs';

// Budgets. The reasons are in references/restraint.md ("The budget").
const BUDGET = {
  primary: 1, // default-variant Buttons on one surface
  footerButtons: 2, // Buttons in a Modal / Sheet / SplitSheet footer
  borderDepth: { page: 1, overlay: 1, menu: 0 }, // bordered boxes inside bordered boxes
  alerts: 1,
  tabBars: 1,
  eyebrows: 0, // uppercase section labels
  textSizes: 3,
  weights: 2,
  modalFields: 6,
  menuSeparators: 2,
  menuLabels: 1,
  extraClose: 0, // a Close button beside the overlay's own ×
  hintsOnText: 0, // a Hint around a Button that already shows text
};

const OVERLAY_ROOTS = new Set([
  'ModalContent', 'DialogContent', 'AlertDialogContent', 'SheetContent', 'SplitSheetContent', 'DrawerContent',
  'PopoverContent', 'HoverCardContent', 'CommandPopoverContent',
]);
const MENU_ROOTS = new Set(['DropdownMenuContent', 'DropdownMenuSubContent', 'ContextMenuContent', 'ContextMenuSubContent']);
// Elements that can be a box. An outlined `kbd`, `span` or `code` is a chip, not a container.
const BLOCKS = new Set(['div', 'section', 'article', 'aside', 'ul', 'ol', 'li', 'form', 'fieldset', 'details', 'main', 'header', 'footer', 'nav', 'table', 'Link', 'FadedScrollArea', 'ScrollArea']);
const FOOTERS = new Set(['ModalFooter', 'SheetFooter', 'SplitSheetFooter', 'DialogFooter', 'AlertDialogFooter', 'DrawerFooter']);
const CLOSERS = new Set(['ModalClose', 'SheetClose', 'SplitSheetClose', 'DialogClose', 'DrawerClose']);
const BORDERED = new Set(['Card', 'SettingsRowGroup', 'Alert', 'SectionCard', 'ItemGroup']);
const DESCRIPTIONS = new Set([
  'ModalDescription', 'SheetDescription', 'SplitSheetDescription', 'FieldDescription', 'CardDescription',
  'ItemDescription', 'AlertDescription', 'CalloutDescription', 'DialogDescription', 'AlertDialogDescription',
]);
const FIELDS = new Set(['Input', 'Textarea', 'SelectTrigger', 'Switch', 'Checkbox', 'RadioGroup', 'Combobox', 'PhoneInput', 'InputGroupInput']);
const MENU_ITEMS = new Set(['DropdownMenuItem', 'DropdownMenuCheckboxItem', 'DropdownMenuRadioItem', 'DropdownMenuSubTrigger', 'ContextMenuItem', 'ContextMenuCheckboxItem', 'ContextMenuRadioItem']);
const MENU_SEPARATORS = new Set(['DropdownMenuSeparator', 'ContextMenuSeparator', 'SelectSeparator']);
const MENU_LABELS = new Set(['DropdownMenuLabel', 'ContextMenuLabel', 'SelectLabel']);
// A glyph under one of these is part of a control or a named slot, not decoration.
const ICON_HOSTS = new Set([
  'Button', 'Hint', 'TabsTrigger', 'CommandItem', 'SelectItem', 'InputGroupAddon', 'InputGroupButton', 'AlertMedia', 'Alert',
  'EmptyArt', 'EmptyState', 'ErrorState', 'Badge', 'ItemMedia', 'Toggle', 'CardMedia', 'DisclosureTrigger', 'AccordionTrigger',
  'CollapsibleTrigger', 'BreadcrumbItem', 'SidebarMenuButton', ...MENU_ITEMS,
]);

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const verbose = args.includes('--all');
const files = args.filter((a) => !a.startsWith('--'));
if (files.length === 0) {
  console.error('usage: clutter.mjs [--all] [--json] <file.tsx> [<file.tsx> …]');
  process.exit(2);
}

/** Every JSX tag in `src`, in order: { name, close, selfClose, attrs, line }. */
function tags(src) {
  const out = [];
  let line = 1;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\n') line++;
    // Skip comments, so commented-out JSX is not counted.
    if (c === '/' && src[i + 1] === '/' && src[i - 1] !== ':') {
      while (i < src.length && src[i] !== '\n') i++;
      line++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end < 0 ? src.length : end + 1;
      for (; i < stop; i++) if (src[i] === '\n') line++;
      continue;
    }
    if (c !== '<') continue;
    const m = src.slice(i, i + 80).match(/^<(\/?)([A-Za-z][\w.]*)/);
    if (!m) continue;
    // `<` after an identifier or `)` is a generic or a comparison, not a tag.
    let p = i - 1;
    while (p >= 0 && (src[p] === ' ' || src[p] === '\t')) p--;
    if (p >= 0 && /[\w$)\].]/.test(src[p]) && !/\breturn$/.test(src.slice(Math.max(0, p - 5), p + 1))) continue;
    if (/^<[A-Z]\w*\s*(,|extends\b)/.test(src.slice(i, i + 40))) continue; // `<T,>(…) =>`
    // Read to the tag's own `>`: skip strings and `{…}` expressions.
    let j = i + m[0].length;
    let depth = 0;
    let quote = null;
    const startLine = line;
    for (; j < src.length; j++) {
      const d = src[j];
      if (d === '\n') line++;
      if (quote) {
        if (d === '\\') j++;
        else if (d === quote) quote = null;
        continue;
      }
      if (d === '"' || d === "'" || d === '`') quote = d;
      else if (d === '{') depth++;
      else if (d === '}') depth--;
      else if (d === '>' && depth === 0) break;
    }
    out.push({ name: m[2], close: m[1] === '/', selfClose: src[j - 1] === '/', attrs: src.slice(i + m[0].length, j), line: startLine });
    i = j;
  }
  return out;
}

/** Every string literal in a tag's attributes: className text, cn(…) arguments. */
const strings = (attrs) => [...attrs.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2]).join(' ');
const prop = (attrs, name) => attrs.match(new RegExp(`(?:^|\\s)${name}=(?:"([^"]*)"|'([^']*)'|\\{\\s*["']([^"']*)["']\\s*\\})`))?.slice(1).find((v) => v !== undefined);
const hasProp = (attrs, name) => new RegExp(`(?:^|\\s)${name}(?:=|\\s|$)`).test(attrs);

/** True when the element draws a full outline of its own. */
function isBordered(tag) {
  if (BORDERED.has(tag.name)) return true;
  if (/\bSETTINGS_ROW_GROUP_CLASS\b/.test(tag.attrs)) return true;
  if ((tag.name === 'Item' || tag.name === 'Disclosure') && prop(tag.attrs, 'variant') === 'outline') return true;
  if (!BLOCKS.has(tag.name)) return false; // a component owns its own edge; an inline element is a chip
  const cls = strings(tag.attrs);
  if (/(?:^|\s)border-(?:transparent|0|none)(?=\s|$)/.test(cls)) return false;
  return /(?:^|\s)border(?:-(?:border|input|dashed)(?:\/\d+)?)?(?=\s|$)/.test(cls) && /(?:^|\s)rounded(?:-|\s|$)/.test(cls);
}

function analyse(file) {
  let src;
  try {
    src = readFileSync(file, 'utf8');
  } catch {
    console.error(`clutter.mjs: cannot read ${file}`);
    process.exit(2);
  }
  const surfaces = new Map();
  const surface = (key, kind, line) => {
    if (!surfaces.has(key)) {
      surfaces.set(key, {
        key, kind, line,
        primary: [], dynamicPrimary: [], buttons: 0, footers: new Map(), boxes: 0, borderDepth: 0, deepest: [],
        descriptions: 0, badges: 0, alerts: [], separators: 0, tabBars: [], eyebrows: [], sizes: new Set(), weights: new Set(),
        fields: 0, extraClose: [], looseIcons: 0, hintsOnText: [],
        menuItems: 0, menuIcons: 0, menuSeparators: [], menuLabels: [],
      });
    }
    return surfaces.get(key);
  };
  // In-flow JSX is counted per component: two components in one file are two surfaces.
  const components = [...src.matchAll(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s+([A-Z]\w*)|const\s+([A-Z]\w*)\s*(?::[^=\n]+)?=)/gm)].map((m) => ({
    name: m[1] ?? m[2],
    line: src.slice(0, m.index).split('\n').length,
  }));
  const owner = (line) => components.filter((c) => c.line <= line).pop()?.name ?? 'module';
  const stack = [];
  const list = tags(src);
  for (let n = 0; n < list.length; n++) {
    const tag = list[n];
    if (tag.close) {
      const at = stack.map((s) => s.name).lastIndexOf(tag.name);
      if (at >= 0) stack.length = at;
      continue;
    }
    const isOverlay = OVERLAY_ROOTS.has(tag.name);
    const isMenu = MENU_ROOTS.has(tag.name);
    const node = { name: tag.name, line: tag.line, root: isOverlay ? 'overlay' : isMenu ? 'menu' : null, bordered: false, attrs: tag.attrs };
    const rootAt = isOverlay || isMenu ? -1 : stack.map((s) => Boolean(s.root)).lastIndexOf(true);
    const root = isOverlay || isMenu ? node : rootAt >= 0 ? stack[rootAt] : null;
    const s = root ? surface(`${root.name} (line ${root.line})`, root.root, root.line) : surface(`${owner(tag.line)} (in-flow JSX)`, 'page', tag.line);
    const inside = root && root !== node ? stack.slice(rootAt + 1) : root === node ? [] : stack;
    const under = (set) => inside.some((a) => set.has(a.name));
    const cls = strings(tag.attrs);

    if (!isOverlay && !isMenu && isBordered(tag)) {
      node.bordered = true;
      s.boxes++;
      const depth = inside.filter((a) => a.bordered).length;
      if (depth > s.borderDepth) {
        s.borderDepth = depth;
        s.deepest = [tag.line];
      } else if (depth === s.borderDepth && depth > 0) s.deepest.push(tag.line);
    }
    if (tag.name === 'Button') {
      s.buttons++;
      const variant = prop(tag.attrs, 'variant');
      const dynamic = /(?:^|\s)variant=\{(?!\s*["'])/.test(tag.attrs);
      if (dynamic) s.dynamicPrimary.push(tag.line);
      const footer = inside.find((a) => FOOTERS.has(a.name));
      const isPrimary = !dynamic && (!variant || variant === 'default');
      // Two footers in one overlay are two steps or two branches: only one renders, so each is counted alone.
      if (footer) {
        if (!s.footers.has(footer.line)) s.footers.set(footer.line, { buttons: [], primary: [] });
        s.footers.get(footer.line).buttons.push(tag.line);
        if (isPrimary) s.footers.get(footer.line).primary.push(tag.line);
      } else if (isPrimary) s.primary.push(tag.line);
      // A Hint around a Button that shows words repeats the label.
      const hint = inside[inside.length - 1];
      const size = prop(tag.attrs, 'size') ?? '';
      if (hint?.name === 'Hint' && !tag.selfClose && !size.startsWith('icon') && !hasProp(tag.attrs, 'aria-label')) {
        const next = list[n + 1];
        const between = src.split('\n').slice(tag.line - 1, (next?.line ?? tag.line) ).join('\n');
        if (/>\s*[A-Za-z{][^<]*$/.test(between.split('<Button')[1]?.split(/<[A-Za-z/]/)[0] ?? '')) s.hintsOnText.push(tag.line);
      }
    }
    if (CLOSERS.has(tag.name) && root?.root === 'overlay') s.extraClose.push(tag.line);
    if (DESCRIPTIONS.has(tag.name) || (hasProp(tag.attrs, 'description') && /^[A-Z]/.test(tag.name))) s.descriptions++;
    if (tag.name === 'p' && /text-muted-foreground/.test(cls)) s.descriptions++;
    if (tag.name === 'Badge') s.badges++;
    if (tag.name === 'Alert' || tag.name === 'Callout') s.alerts.push(tag.line);
    if (tag.name === 'Separator') s.separators++;
    if (tag.name === 'TabsList') s.tabBars.push(tag.line);
    if (/(?:^|\s)uppercase(?=\s|$)/.test(cls)) s.eyebrows.push(tag.line);
    for (const m of cls.matchAll(/(?:^|\s)text-(xs|sm|base|lg|xl|2xl|3xl|4xl)(?=\s|$)/g)) s.sizes.add(m[1]);
    for (const m of cls.matchAll(/(?:^|\s)font-(medium|semibold|bold)(?=\s|$)/g)) s.weights.add(m[1]);
    if (FIELDS.has(tag.name)) s.fields++;
    if (/Icon$/.test(tag.name) && !under(ICON_HOSTS) && !ICON_HOSTS.has(inside[inside.length - 1]?.name)) s.looseIcons++;
    if (MENU_ITEMS.has(tag.name)) {
      s.menuItems++;
      const next = list[n + 1];
      // A leading visual: a glyph, an avatar, a logo, or a component passed as data (`<item.icon />`).
      if (next && !next.close && (/(?:Icon|Avatar|Mark|Logo|Glyph|Favicon)$/.test(next.name) || /\./.test(next.name) || next.name === 'img' || next.name === 'svg' || (next.selfClose && /^[A-Z]/.test(next.name) && next.line <= tag.line + 1))) s.menuIcons++;
    }
    if (MENU_SEPARATORS.has(tag.name)) s.menuSeparators.push(tag.line);
    if (MENU_LABELS.has(tag.name)) s.menuLabels.push(tag.line);

    if (!tag.selfClose) stack.push(node);
  }
  return [...surfaces.values()].map((s) => ({ ...s, sizes: [...s.sizes], weights: [...s.weights] }));
}

function verdicts(s) {
  const rows = [];
  const add = (label, value, budget, lines = [], note = '', short = label) => {
    const over = budget !== null && value > budget;
    rows.push({ label, short, value, budget, over, lines: over ? lines : [], note });
  };
  if (s.kind === 'menu') {
    add('menu rows', s.menuItems, null, [], '', 'rows');
    add('separators', s.menuSeparators.length, BUDGET.menuSeparators, s.menuSeparators);
    add('labels', s.menuLabels.length, BUDGET.menuLabels, s.menuLabels);
    const mixed = s.menuIcons > 0 && s.menuIcons < s.menuItems;
    rows.push({ label: 'rows with a leading glyph', short: 'glyphs', value: `${s.menuIcons} of ${s.menuItems}`, budget: 'all or none', over: mixed, lines: [], note: '' });
    add('bordered boxes nested', s.borderDepth + (s.boxes ? 1 : 0), BUDGET.borderDepth.menu, s.deepest);
    return rows;
  }
  const footers = [...s.footers.values()];
  const worst = (key) => footers.reduce((a, f) => (f[key].length > a.length ? f[key] : a), []);
  const primary = [...s.primary, ...worst('primary')];
  const steps = footers.length > 1 ? ` (${footers.length} footers: the fullest one is counted)` : '';
  add('primary buttons (default variant)', primary.length, BUDGET.primary, primary, s.dynamicPrimary.length ? `+${s.dynamicPrimary.length} with a computed variant (lines ${s.dynamicPrimary.join(', ')})` : '');
  if (s.kind === 'overlay') {
    add('footer buttons', worst('buttons').length, BUDGET.footerButtons, worst('buttons'), steps.trim());
    add('close buttons beside the built-in ×', s.extraClose.length, BUDGET.extraClose, s.extraClose);
    if (/^(Modal|Dialog)Content/.test(s.key)) add('fields', s.fields, BUDGET.modalFields, []);
  }
  add('bordered boxes inside a bordered box (depth)', s.borderDepth, BUDGET.borderDepth[s.kind] ?? 1, s.deepest, `${s.boxes} bordered boxes in all`);
  add('alerts and callouts', s.alerts.length, BUDGET.alerts, s.alerts);
  add('tab bars', s.tabBars.length, BUDGET.tabBars, s.tabBars);
  add('uppercase labels', s.eyebrows.length, BUDGET.eyebrows, s.eyebrows);
  add('text sizes', s.sizes.length, BUDGET.textSizes, [], s.sizes.join(' '));
  add('font weights above normal', s.weights.length, BUDGET.weights, [], s.weights.join(' '));
  add('hints on a button that shows text', s.hintsOnText.length, BUDGET.hintsOnText, s.hintsOnText);
  // Reported, not budgeted: judge them with the delete pass.
  add('buttons in all', s.buttons, null, [], '', 'buttons');
  add('helper lines (descriptions, muted paragraphs)', s.descriptions, null, [], '', 'helper lines');
  add('badges', s.badges, null, [], '', 'badges');
  add('separators', s.separators, null, [], '', 'separators');
  add('glyphs outside a control', s.looseIcons, null, [], '', 'loose glyphs');
  return rows;
}

let anyOver = false;
const report = files.map((file) => ({ file, surfaces: analyse(file).map((s) => ({ surface: s.key, kind: s.kind, rows: verdicts(s) })) }));
for (const f of report) for (const s of f.surfaces) if (s.rows.some((r) => r.over)) anyOver = true;

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const f of report) {
    console.log(`\n${f.file}`);
    if (f.surfaces.length === 0) console.log('  no JSX found');
    for (const s of f.surfaces) {
      if (!verbose && !s.rows.some((r) => r.over)) {
        const counts = s.rows.filter((r) => r.budget === null && r.value > 0).map((r) => `${r.value} ${r.short}`);
        console.log(`  ok    ${s.surface}${counts.length ? `  (${counts.join(', ')})` : ''}`);
        continue;
      }
      console.log(`  ${s.surface}`);
      for (const r of s.rows) {
        const budget = r.budget === null ? 'count' : `budget ${r.budget}`;
        const mark = r.over ? 'OVER' : r.budget === null ? '    ' : 'ok  ';
        const lines = r.lines.length ? `  lines ${r.lines.join(', ')}` : '';
        console.log(`    ${mark} ${String(r.value).padStart(7)}  ${r.label}  (${budget})${r.note ? `  ${r.note}` : ''}${lines}`);
      }
    }
  }
  console.log(anyOver ? '\nOVER the budget: read the lines above, then cut or fold. See references/restraint.md.' : '\n✓ inside the budget. Now do the delete pass in references/restraint.md: the "count" rows are yours to judge.');
}
process.exit(anyOver ? 1 : 0);
