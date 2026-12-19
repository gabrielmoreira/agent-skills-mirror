import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { aliasRules, FAMILY_ROLES, familiesOfUrl, familyOfFaceUrl, familyOfFile, fileFor, fontsToRoles, LOAD_FALLBACK, webFontsOf } from '../../tools/video/port-fonts.mjs';

const skill = path.resolve(__dirname, '../..');
const palette = JSON.parse(readFileSync(path.join(skill, 'assets/fonts/palette.json'), 'utf8')) as { roles: { id: string; family: string; cssPath: string }[] };
const roleCss = (role: string): { family: string; css: string } => {
  const r = palette.roles.find((x) => x.id === role);
  if (!r) throw new Error('no role ' + role);
  return { family: r.family, css: readFileSync(path.join(skill, 'assets/fonts', r.cssPath), 'utf8') };
};

const PAGE = `<!doctype html><html><head>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&amp;family=Space+Mono:wght@400;700&amp;display=swap" rel="stylesheet" />
<style>
  @import url("https://fonts.googleapis.com/css2?family=Anton&family=Comic+Neue:wght@400;700&display=block");
  @font-face { font-family: "ES Inter"; font-weight: 500; src: url(https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-500-normal.woff2) format("woff2"); }
  h1 { font-family: "Inter", sans-serif; }
</style>
</head><body><h1>Hi</h1>
<script>new FontFace("GH Inter", "url(https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-900-normal.woff2)", { weight: "900" });</script>
</body></html>`;

describe('the web fonts of a ported page', () => {
  it('maps every family to a role the library ships; an exact one draws in that very family', () => {
    for (const [family, { role, standIn }] of Object.entries(FAMILY_ROLES)) {
      const shipped = palette.roles.find((r) => r.id === role);
      expect(shipped, family + ' -> ' + role).toBeDefined();
      if (!standIn) expect(shipped?.family.replace(/ Variable$/, '').toLowerCase()).toBe(family.toLowerCase());
    }
  });

  it('reads the families of a Google Fonts address and of a fontsource file', () => {
    expect(familiesOfUrl('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&amp;family=Bebas+Neue&display=block')).toEqual(['Space Mono', 'Bebas Neue']);
    expect(familiesOfUrl('https://fonts.googleapis.com/css?family=Lato:400,700|Open+Sans')).toEqual(['Lato', 'Open Sans']);
    expect(familyOfFaceUrl('https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-500-normal.woff2')).toBe('Inter');
    expect(familyOfFaceUrl('https://cdn.jsdelivr.net/npm/@fontsource-variable/roboto-flex@5.2.8/files/roboto-flex-latin-standard-normal.woff2')).toBe('Roboto Flex');
  });

  it('finds links, an @import whose address holds semicolons, a remote face and the preconnects', () => {
    const found = webFontsOf(PAGE);
    expect(found.map((f) => f.kind).sort()).toEqual(['face', 'import', 'link', 'preconnect', 'preconnect']);
    expect(found.find((f) => f.kind === 'import')?.text).toContain('display=block");');
    expect(found.find((f) => f.kind === 'face')?.families).toEqual([{ family: 'Inter', name: 'ES Inter' }]);
  });

  it('links the roles from the project, names the page\'s families on their faces, and loads nothing from the network', () => {
    const r = fontsToRoles(PAGE, roleCss);
    expect(r.roles).toEqual(['latin-inter', 'latin-jetbrains-mono', 'latin-anton']);
    expect(r.standIns).toEqual([{ family: 'Space Mono', drawnIn: 'JetBrains Mono Variable' }]);
    expect(r.unknown).toEqual(['Comic Neue']);
    expect(r.html).not.toMatch(/https?:\/\//);
    expect(r.html).toContain('<link rel="stylesheet" href="../css/latin-inter.css" />');
    expect(r.html).toContain('h1 { font-family: "Inter", sans-serif; }');
    const style = /<style id="popost-fonts">([\s\S]*?)<\/style>/.exec(r.html)?.[1] ?? '';
    for (const name of ['Inter', 'Space Mono', 'ES Inter']) expect(style).toContain('font-family: "' + name + '";');
    // Anton is the role's own family: no second name for it.
    expect(style).not.toContain('"Anton"');
    expect(style).not.toMatch(/url\("\.\.\/latin-/);
    expect([...style.matchAll(/url\("([^"]+)"\)/g)].every((m) => /^\.\.\/fonts\/[a-z-]+\/[a-z0-9-]*-latin(-ext)?-/.test(m[1] ?? ''))).toBe(true);
  });

  it('points a font file a script loads at the role\'s file of that weight', () => {
    const r = fontsToRoles(PAGE, roleCss);
    expect(r.html).toContain('new FontFace("GH Inter", "url(../fonts/latin-inter/inter-latin-wght-normal.woff2)"');
    expect(fileFor(roleCss('latin-anton').css, 'latin-anton', 900)).toBe('../fonts/latin-anton/anton-latin-400-normal.woff2');
    expect(fileFor(roleCss('latin-playfair-display').css, 'latin-playfair-display', 800, 'italic')).toMatch(/^\.\.\/fonts\/latin-playfair-display\/playfair-display-latin-wght-italic\.woff2$/);
  });

  it('keeps the latin faces of a role under the other name', () => {
    const rules = aliasRules(roleCss('latin-inter').css, 'latin-inter', 'Inter');
    expect(rules.match(/@font-face/g)?.length).toBe(4);
    expect(rules).not.toContain('Inter Variable');
  });

  it('reads the family of a font file shipped beside a page from its name', () => {
    expect(familyOfFile('assets/fonts/Caveat-700-latin.woff2')).toBe('Caveat');
    expect(familyOfFile('fonts/inter-latin-400-normal.woff2')).toBe('Inter');
    expect(familyOfFile('BarlowCondensed-ExtraBold.woff2')).toBe('Barlow Condensed');
    expect(familyOfFile('Recursive-wght-slnt-latin.woff2')).toBe('Recursive');
    expect(familyOfFile('permanent-marker-400.woff2')).toBe('Permanent Marker');
  });

  it('puts a role in for a font file of the page, under the face\'s own name', () => {
    const page = '<html><head><style>@font-face { font-family: "Caveat"; src: url("assets/fonts/Caveat-700-latin.woff2") format("woff2"); }' +
      '@font-face { font-family: "ChatUI"; font-weight: 500; src: url("./fonts/inter-latin-500-normal.woff2"); }' +
      '@font-face { font-family: "AvatarDisplay"; src: url(fonts/eb-garamond-latin-400-normal.woff2); }</style></head><body></body></html>';
    const r = fontsToRoles(page, roleCss);
    expect(r.roles).toEqual(['latin-caveat', 'latin-inter', 'latin-cormorant-garamond']);
    expect(r.standIns).toEqual([{ family: 'EB Garamond', drawnIn: 'Cormorant Garamond Variable' }]);
    expect(r.html).not.toContain('Caveat-700-latin.woff2');
    for (const name of ['Caveat', 'ChatUI', 'AvatarDisplay']) expect(r.html).toContain('font-family: "' + name + '";');
  });

  it('lets a load the page waits for resolve where the project lacks the role', () => {
    const face = '<style>@font-face { font-family: SliceGeist; src: url("./assets/Geist-Bold.ttf") format("truetype"); font-weight: 700; }</style>';
    const waits = fontsToRoles('<html><head>' + face + '</head><body><script>document.fonts.load("700 420px SliceGeist").then(build);</script></body></html>', roleCss);
    expect(waits.roles).toEqual(['latin-inter']);
    expect(waits.html).toContain(LOAD_FALLBACK);
    expect(waits.html.indexOf(LOAD_FALLBACK)).toBeLessThan(waits.html.indexOf('document.fonts.load("700'));
    const still = fontsToRoles('<html><head>' + face + '</head><body><p>Hi</p></body></html>', roleCss);
    expect(still.html).not.toContain(LOAD_FALLBACK);
  });

  it('draws a stand-in at the width of the family it stands in for', () => {
    const page = '<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&display=swap" /></head><body></body></html>';
    const r = fontsToRoles(page, roleCss);
    expect(r.html).toContain('font-family: "Instrument Serif";\n  size-adjust: 74.8%;');
    expect(aliasRules(roleCss('latin-inter').css, 'latin-inter', 'Inter')).not.toContain('size-adjust');
    for (const [family, v] of Object.entries(FAMILY_ROLES)) if (v.sizeAdjust !== undefined) expect(v.standIn, family).toBe(true);
  });

  it('leaves a page without web fonts as it is', () => {
    const page = '<html><head><style>p { color: red; }</style></head><body></body></html>';
    expect(fontsToRoles(page, roleCss)).toEqual({ html: page, roles: [], standIns: [], unknown: [], changed: false });
  });
});
