// Maintainer module of tools/video/port-hyperframes.mjs (not part of the CLI): the web fonts a HyperFrames page loads,
// put in as font roles of the Skill's library (assets/fonts/palette.json). A ported scene links the role's stylesheet
// from the project (../css/<role>.css, as installing the role writes it) and, where the page names its family otherwise,
// carries the role's latin faces under the page's own family name, pointing at ../fonts/<role>/.

/**
 * The family a page loads -> the role that draws it. Exact where the library ships the family; otherwise the closest
 * role it ships, a stand-in, which the entry names in its placeholders line. sizeAdjust (percent): the stand-in drawn
 * at the width of the family it stands in for, so that its lines break where the original's do: a line of text in the
 * family over the same line in the stand-in, at 400 and 700 (measured in Chrome with the family's own files); left out
 * within 2%.
 */
export const FAMILY_ROLES = Object.freeze({
  Anton: { role: 'latin-anton' },
  'Bebas Neue': { role: 'latin-bebas-neue' },
  'DM Sans': { role: 'latin-dm-sans' },
  Inter: { role: 'latin-inter' },
  'JetBrains Mono': { role: 'latin-jetbrains-mono' },
  'Libre Baskerville': { role: 'latin-libre-baskerville' },
  Montserrat: { role: 'latin-montserrat' },
  'Playfair Display': { role: 'latin-playfair-display' },
  Poppins: { role: 'latin-poppins' },
  'Space Grotesk': { role: 'geometric-sans' },
  Caveat: { role: 'latin-caveat' },
  'Big Shoulders Display': { role: 'latin-oswald', standIn: true, sizeAdjust: 82.9 },
  Archivo: { role: 'latin-roboto', standIn: true },
  'Barlow Condensed': { role: 'condensed-sans', standIn: true, sizeAdjust: 86.6 },
  'Courier Prime': { role: 'latin-ibm-plex-mono', standIn: true },
  'EB Garamond': { role: 'latin-cormorant-garamond', standIn: true, sizeAdjust: 104.4 },
  Figtree: { role: 'latin-inter', standIn: true, sizeAdjust: 93.5 },
  Gabarito: { role: 'latin-manrope', standIn: true, sizeAdjust: 94.2 },
  Geist: { role: 'latin-inter', standIn: true, sizeAdjust: 97.4 },
  Gelasio: { role: 'latin-lora', standIn: true, sizeAdjust: 103.1 },
  'Instrument Serif': { role: 'latin-playfair-display', standIn: true, sizeAdjust: 74.8 },
  Lato: { role: 'latin-open-sans', standIn: true, sizeAdjust: 92.1 },
  'Libre Franklin': { role: 'latin-roboto', standIn: true, sizeAdjust: 104.7 },
  Nunito: { role: 'latin-lexend', standIn: true, sizeAdjust: 94 },
  Outfit: { role: 'latin-manrope', standIn: true, sizeAdjust: 95.9 },
  'Permanent Marker': { role: 'latin-caveat', standIn: true, sizeAdjust: 146.3 },
  Recursive: { role: 'latin-inter', standIn: true, sizeAdjust: 102.3 },
  'Roboto Flex': { role: 'latin-roboto', standIn: true },
  'Space Mono': { role: 'latin-jetbrains-mono', standIn: true, sizeAdjust: 102 },
});

const KNOWN = new Map(Object.keys(FAMILY_ROLES).map((f) => [f.toLowerCase(), f]));
/** The table's spelling of a family, whatever its case ("EB Garamond" for "Eb Garamond"). */
const known = (family) => KNOWN.get(String(family).toLowerCase());

const STYLE_WORD = /^(latin|ext|\d{3}|wght|slnt|ital|italic|normal|regular|thin|light|medium|semibold|bold|extrabold|black|variable)$/i;
/** The family a font file of the page names: Caveat-700-latin.woff2, inter-latin-400-normal.woff2, BarlowCondensed-Bold.ttf. */
export const familyOfFile = (file) => {
  const words = file.replace(/^.*\//, '').replace(/\.(woff2?|ttf|otf)$/i, '').split(/[-_]/);
  const cut = words.findIndex((w) => STYLE_WORD.test(w));
  return titleOf((cut < 0 ? words : words.slice(0, Math.max(1, cut))).join('-').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase());
};

const GOOGLE = /^https?:\/\/fonts\.googleapis\.com\//i;
const REMOTE_FONT = /^https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net\/(fontsource|npm\/@fontsource))/i;
const titleOf = (slug) => slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

/** The families of a Google Fonts stylesheet address: css2 (family=Space+Mono:wght@400;700) or css (family=A:400|B). */
export const familiesOfUrl = (url) =>
  [...url.replace(/&amp;/g, '&').matchAll(/[?&]family=([^&]+)/g)]
    .flatMap((m) => decodeURIComponent(m[1].replace(/\+/g, ' ')).split('|'))
    .map((spec) => spec.split(':')[0].trim())
    .filter(Boolean);

/** The family a remote face file belongs to, from its fontsource address (fontsource/fonts/inter@..., @fontsource-variable/roboto-flex@...). */
export const familyOfFaceUrl = (url) => {
  const slug = /fontsource\/fonts\/([a-z0-9-]+)@|@fontsource(?:-variable)?\/([a-z0-9-]+)@/i.exec(url);
  return slug ? titleOf((slug[1] ?? slug[2]).toLowerCase()) : undefined;
};

const unquote = (s) => s.trim().replace(/^["']|["']$/g, '');

/**
 * Every web-font source of a page: Google Fonts <link> tags, @import rules, @font-face rules with a remote file, and the
 * preconnect links that only serve them. Each with its text in the page and the families it loads, under the name the
 * page uses (a face rule's own family, which may differ from the family of its file).
 */
export const webFontsOf = (html) => [
  ...[...html.matchAll(/<link\b[^>]*>/gi)].flatMap(([tag]) => {
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] ?? '';
    if (!REMOTE_FONT.test(href)) return [];
    return [/\brel\s*=\s*["']?stylesheet/i.test(tag) && GOOGLE.test(href) ? { kind: 'link', text: tag, families: familiesOfUrl(href).map((f) => ({ family: known(f) ?? f, name: f })) } : { kind: 'preconnect', text: tag, families: [] }];
  }),
  // The address is quoted or in url(...): a css2 address holds semicolons (wght@400;700).
  ...[...html.matchAll(/@import\s+(?:url\(\s*)?(?:(["'])(.*?)\1|([^"'\s)]+))\s*\)?[^;]*;/gi)].flatMap(([text, , quoted, bare]) => {
    const url = quoted ?? bare ?? '';
    return GOOGLE.test(url) ? [{ kind: 'import', text, families: familiesOfUrl(url).map((f) => ({ family: known(f) ?? f, name: f })) }] : [];
  }),
  // A face of a remote file, or of a file shipped beside the page (which the scene does not have).
  ...[...html.matchAll(/@font-face\s*\{[^}]*\}/gi)].flatMap(([text]) => {
    const url = /url\(\s*["']?([^"')\s]+)/i.exec(text)?.[1] ?? '';
    const name = unquote(/font-family\s*:\s*([^;]+);/i.exec(text)?.[1] ?? '');
    const remote = REMOTE_FONT.test(url), local = !/^[a-z][a-z0-9+.-]*:/i.test(url) && /\.(woff2?|ttf|otf)$/i.test(url);
    if (!(remote || local) || !name) return [];
    const guess = remote ? familyOfFaceUrl(url) : familyOfFile(url);
    const family = known(name) ?? known(guess ?? '') ?? guess ?? name;
    return [{ kind: 'face', text, families: [{ family, name }] }];
  }),
];

/**
 * A role's latin faces (latin and latin-ext files) under another family name, pointing where installing the role puts
 * its files: the stylesheet of the role names its files ../<role>/x.woff2 from the library's css/ directory.
 */
export const aliasRules = (roleCss, role, name, sizeAdjust) =>
  [...roleCss.matchAll(/@font-face\s*\{[^}]*\}/g)]
    .map(([rule]) => rule)
    .filter((rule) => /-latin(-ext)?-[^/"')]*\.woff2/.test(rule))
    .map((rule) => rule.replace(/font-family\s*:\s*[^;]+;/, 'font-family: ' + JSON.stringify(name) + ';' + (sizeAdjust ? '\n  size-adjust: ' + sizeAdjust + '%;' : '')).replaceAll('../' + role + '/', '../fonts/' + role + '/'))
    .join('\n');

const facesOf = (css) =>
  [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map(([rule]) => ({
    file: /url\("?\.\.\/[^/]+\/([^")]+)"?\)/.exec(rule)?.[1] ?? '',
    weight: (/font-weight\s*:\s*(\d+)(?:\s+(\d+))?/.exec(rule) ?? []).slice(1).filter(Boolean).map(Number),
    style: /font-style\s*:\s*(\w+)/.exec(rule)?.[1] ?? 'normal',
  }));

/** The role's latin file closest to a weight and style, where installing the role puts it. */
export const fileFor = (roleCss, role, weight = 400, style = 'normal') => {
  const off = (f) => (f.style === style ? 0 : 10000) + (f.weight.length === 2 ? Math.max(0, f.weight[0] - weight, weight - f.weight[1]) : Math.abs((f.weight[0] ?? 400) - weight));
  const best = facesOf(roleCss).filter((f) => /-latin-/.test(f.file) && !/-latin-ext-/.test(f.file)).sort((a, b) => off(a) - off(b))[0];
  return best ? '../fonts/' + role + '/' + best.file : undefined;
};

const FILE_URL = /https?:\/\/cdn\.jsdelivr\.net\/(?:fontsource\/fonts\/[a-z0-9-]+@[^/\s"')]+\/[\w-]+\.woff2|npm\/@fontsource(?:-variable)?\/[a-z0-9-]+@[^/\s"')]+\/files\/[\w-]+\.woff2)/gi;

/** Font files a page's script loads itself (new FontFace(name, "url(...)")): each becomes the role's own file. */
const filesToRoles = (html, roleCss) =>
  [...new Set([...html.matchAll(FILE_URL)].map((m) => m[0]))].reduce((acc, url) => {
    const guess = familyOfFaceUrl(url) ?? '';
    const family = known(guess) ?? guess;
    const role = FAMILY_ROLES[family]?.role;
    const [, w, s] = /-(\d{3})-(normal|italic)\.woff2$/.exec(url) ?? [];
    const local = role && fileFor(roleCss(role).css, role, Number(w ?? 400), s ?? 'normal');
    return local ? { ...acc, html: acc.html.replaceAll(url, local), uses: [...acc.uses, { family, name: family }] } : { ...acc, unknown: [...acc.unknown, family || url] };
  }, { html, uses: [], unknown: [] });

/** A page whose script waits for a font to load (document.fonts.load, new FontFace(...).load()). */
const WAITS = /\bdocument\.fonts\.load\s*\(|\bnew\s+FontFace\s*\(/;

/**
 * A load the page waits for resolves when the project lacks the role (its files not installed yet): the text falls back
 * to the machine's fonts instead of the scene stopping, and scene check names the stylesheet to install.
 */
export const LOAD_FALLBACK = `<script>
  /* popost: a font of the font library loads once the project has its role (popost video scene font); until then, a
     load the page waits for still resolves and the text falls back to the machine's fonts. */
  (function () {
    var set = document.fonts, load = set.load.bind(set), faceLoad = FontFace.prototype.load;
    set.load = function () { return load.apply(null, arguments).catch(function () { return []; }); };
    FontFace.prototype.load = function () { var face = this; return faceLoad.call(face).catch(function () { return face; }); };
  })();
</script>`;

/**
 * Rewrites a page's web fonts into installed roles. roleCss(role) gives { family, css } of a role of the library.
 * Returns the page, the roles it now links, the stand-ins (the family and the role's family) and the families no role
 * draws (they fall back to the fonts of the machine).
 */
export const fontsToRoles = (html, roleCss) => {
  const found = webFontsOf(html);
  const files = filesToRoles(found.reduce((page, f) => page.replace(f.text, ''), html), roleCss);
  const named = found.flatMap((f) => f.families);
  const mapped = [...named, ...files.uses].filter((u) => FAMILY_ROLES[u.family]);
  const roles = [...new Set(mapped.map((u) => FAMILY_ROLES[u.family].role))];
  const standIns = [...new Map(mapped.filter((u) => FAMILY_ROLES[u.family].standIn).map((u) => [u.family, { family: u.family, drawnIn: roleCss(FAMILY_ROLES[u.family].role).family }])).values()];
  const unknown = [...new Set([...named.filter((u) => !FAMILY_ROLES[u.family]).map((u) => u.family), ...files.unknown])];
  // A face of the page's own name for every name its CSS gives a mapped family (a script names its FontFace itself).
  const aliases = [...new Map(named.filter((u) => FAMILY_ROLES[u.family]).map((u) => [u.name, u])).values()].flatMap((u) => {
    const { role, sizeAdjust } = FAMILY_ROLES[u.family], own = roleCss(role);
    return own.family === u.name ? [] : [aliasRules(own.css, role, u.name, sizeAdjust)];
  });
  const changed = found.length > 0 || files.uses.length > 0;
  if (!roles.length) return { html: files.html, roles, standIns, unknown, changed };
  const block = roles.map((r) => '<link rel="stylesheet" href="../css/' + r + '.css" />').join('\n') + (aliases.length ? '\n<style id="popost-fonts">\n' + aliases.join('\n') + '\n</style>' : '') + (WAITS.test(files.html) ? '\n' + LOAD_FALLBACK : '');
  const placed = /<\/head>/i.test(files.html) ? files.html.replace(/<\/head>/i, block + '\n</head>') : block + '\n' + files.html;
  return { html: placed, roles, standIns, unknown, changed };
};
