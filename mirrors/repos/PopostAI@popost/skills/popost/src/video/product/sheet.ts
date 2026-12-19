/**
 * The product sheet of a video project: production/product.json. A selling video shows the user's product, and the
 * product must be the same item in every frame: its shape, proportions, size against the hand, printed text, colours,
 * parts and count. Words in each prompt do not hold that (a prompt that says "serum tube" gets another tube per clip),
 * so the facts are written once, before any paid generation, and every request that shows the product carries the
 * user's own pictures of it and the same text made from this sheet (productBlock; requests.ts attaches both).
 *
 * Every fact says where it comes from: "user" (with the user's words in "quote": they always win), "picture" (read
 * from the product picture) or "usage" (how such a product is normally used). Facts that are not the user's are
 * inferred: they are shown to the user in one line with the plan and its cost, and paid generation waits for the
 * answer (confirmation, bound to the inferred facts by a hash: an edited fact is asked about again).
 *
 * A picture is the user's file, byte for byte (sha256 kept), or a crop of it (popost video product crop): the picture
 * that is sent is then the crop, and the original stays beside it with its hash. A crop shows the whole product and
 * removes what must not be sent with it: above all a person's face (a screenshot of someone holding the product), also
 * player controls or other products. It is a plain rectangle of the user's pixels: never a cut-out, a redraw, a
 * retouch or a re-compressed copy. No program here can tell a face, so every picture carries who looked ("face"): the
 * agent that opened it, or the user when the agent cannot see pictures. A picture nobody looked at is not sent.
 */
import { pl } from '../prompt-lang';
import { sha256 } from '../../core/util';
import { sniffImageMime } from '../../providers/api';
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import { error, warning } from '../project/check-common';
import type { Problem } from '../types';

export const PRODUCT_FILE = 'production/product.json';
/** Where product init puts the user's pictures in the project. */
export const PRODUCT_DIR = 'assets/product';

export type FactSource = 'user' | 'picture' | 'usage';
export const FACT_SOURCES: readonly FactSource[] = ['user', 'picture', 'usage'];

/** One fact of the product: what holds, and where it comes from. quote: the user's own words, for from "user". */
export interface Fact { value: string; from: FactSource; quote?: string }

/** Who looked at the picture that is sent and found no person's face in it. */
export interface FaceLook { none: true; by: 'agent' | 'user'; note?: string; at?: string }

/**
 * A picture of the product as it is sent: the user's file, or a crop of it (original: the user's file and its hash;
 * crop: the rectangle taken from it, in its pixels). also: what else is in it (a hand, a screen), never taken from it.
 * face: who looked and found no person's face in the picture that is sent; without it the picture is not sent.
 */
export interface ProductPicture {
  file: string; sha256: string; also?: string;
  original?: { file: string; sha256: string };
  crop?: { x: number; y: number; width: number; height: number };
  face?: FaceLook;
}

/** A still composed from a real picture (the picture placed on a ground or in a hand, its product pixels unchanged): the first frame of a clip that starts on the product. */
export interface ProductStill { file: string; sha256: string; made: string }

/** The facts every product has, in the order the block says them; material and parts may be left out. */
export const REQUIRED_FACTS = ['what', 'label', 'shape', 'size', 'sizeAnchor', 'colour', 'use', 'quantity'] as const;
export const OPTIONAL_FACTS = ['material', 'parts'] as const;
export const FACTS = [...REQUIRED_FACTS, ...OPTIONAL_FACTS] as const;
export type FactKey = (typeof FACTS)[number];

/** What each fact says, for the skeleton, the messages and the line shown to the user. */
export const FACT_HELP: Readonly<Record<FactKey, string>> = {
  what: 'what it is, with its brand and name as the user or the label gives them',
  label: 'the text printed on it, exactly as printed, in reading order ("none" when nothing is printed on it)',
  shape: 'its outline and proportions: body, shoulders, neck, tip or cap, base; height to width',
  size: 'its real size with a number and a unit (the user\'s, the label\'s, or an estimate against the hand in the picture)',
  sizeAnchor: 'its size against a hand, a face, a body or a common object, as it should look in a shot',
  colour: 'its colours and where each is',
  material: 'what it is made of and how the surface looks (matte, glossy, metallic, transparent)',
  parts: 'its parts and how each moves or opens (cap, lid, pump, tip, zipper, strap)',
  use: 'how it is held, opened, worn or applied, step by step',
  quantity: 'how many of it are in a shot, starting with the number ("1 tube")',
};

export interface Product {
  id: string;
  /** The words a request calls it by (its name, its kind): a request that says one of them shows it. */
  names: string[];
  pictures: ProductPicture[];
  stills?: ProductStill[];
  /** What must be the same in every frame, each said as what is there ("the long cone tip stays on, uncapped"). */
  constant: string[];
  what: Fact; label: Fact; shape: Fact; size: Fact; sizeAnchor: Fact; colour: Fact; use: Fact; quantity: Fact;
  material?: Fact; parts?: Fact;
}

/** by "user": the user's answer, quoted. by "unattended": nobody could be asked; who authorised going on, and it is said at delivery. */
export interface Confirmation { by: 'user' | 'unattended'; quote: string; facts: string; at: string }

export interface ProductSheet { version: 1; products: Product[]; confirmation?: Confirmation }

/** The label of a product nothing is printed on. */
export const NO_LABEL = 'none';
const PICTURE_EXT = ['.png', '.jpg', '.jpeg', '.webp'];
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const tidy = (text: string): string => text.replace(/\s+/g, ' ').trim();
/** A fact as a clause: one line, without a full stop at its end. */
const clause = (text: string): string => tidy(text).replace(/[.。;；,，]+$/u, '');

/** An inferred fact: one the user did not state. */
export interface Inferred { product: string; fact: FactKey; value: string; from: FactSource }

/** The facts of a sheet the user did not state, in the order they are written. */
export const inferredFacts = (sheet: ProductSheet): Inferred[] =>
  sheet.products.flatMap((p) => FACTS.flatMap((k) => {
    const f = p[k];
    return f && f.from !== 'user' ? [{ product: p.id, fact: k, value: tidy(f.value), from: f.from }] : [];
  }));

/** The hash a confirmation is bound to: the inferred facts as they stand. */
export const inferredHash = (sheet: ProductSheet): string => sha256(JSON.stringify(inferredFacts(sheet).map((f) => [f.product, f.fact, f.value])));

/** "confirmed": nothing inferred, or the user answered for these very facts; "unattended": recorded as going on without the user; "open": to ask. */
export const confirmationOf = (sheet: ProductSheet): 'confirmed' | 'unattended' | 'open' => {
  if (!inferredFacts(sheet).length) return 'confirmed';
  const c = sheet.confirmation;
  if (!c || c.facts !== inferredHash(sheet)) return 'open';
  return c.by === 'unattended' ? 'unattended' : 'confirmed';
};

/** The one line the user is shown with the plan and its cost: what was inferred, to correct or agree to. */
export const confirmLine = (sheet: ProductSheet): string => {
  const facts = inferredFacts(sheet);
  if (!facts.length) return '';
  const by = new Map<string, string[]>();
  for (const f of facts) by.set(f.product, [...(by.get(f.product) ?? []), f.fact + ': ' + clause(f.value) + (f.from === 'usage' ? ' (from how such a product is used)' : '')]);
  return 'Read from your product picture, not from your words; correct anything that is wrong: ' + [...by].map(([id, list]) => (by.size > 1 ? id + ': ' : '') + list.join('; ')).join(' | ') + '.';
};

/**
 * What the product is, as every request that shows it says it: built from the sheet alone, so the same sheet gives
 * the same text, byte for byte, in every clip. Stated as what is there, never as a list of things to avoid.
 */
export const productBody = (p: Product): string => {
  const label = tidy(p.label.value);
  if (pl('', 'zh')) return [
    '它是' + clause(p.what.value) + '。',
    label.toLowerCase() === NO_LABEL ? '它上面没有印任何文字。' : '它上面印的文字，一字不差：“' + label + '”。',
    '形状：' + clause(p.shape.value) + '。',
    '尺寸：' + clause(p.size.value) + '；' + clause(p.sizeAnchor.value) + '。',
    (p.material ? '颜色和材质：' + clause(p.colour.value) + '；' + clause(p.material.value) : '颜色：' + clause(p.colour.value)) + '。',
    ...(p.parts ? ['部件：' + clause(p.parts.value) + '。'] : []),
    '用法：' + clause(p.use.value) + '。',
    '数量：' + clause(p.quantity.value) + '。',
    '每一帧都保持不变：' + p.constant.map(clause).join('；') + '。',
    '无论出现在哪里，从第一帧到最后一帧它都是这同一件物品，轮廓、比例、相对手和身体的大小、印刷文字、颜色、部件和数量都相同。',
  ].join('');
  return [
    'It is ' + clause(p.what.value) + '.',
    label.toLowerCase() === NO_LABEL ? 'Nothing is printed on it.' : 'Printed on it, exactly: "' + label + '".',
    'Shape: ' + clause(p.shape.value) + '.',
    'Size: ' + clause(p.size.value) + '; ' + clause(p.sizeAnchor.value) + '.',
    'Colour' + (p.material ? ' and material: ' + clause(p.colour.value) + '; ' + clause(p.material.value) : ': ' + clause(p.colour.value)) + '.',
    ...(p.parts ? ['Parts: ' + clause(p.parts.value) + '.'] : []),
    'How it is used: ' + clause(p.use.value) + '.',
    'Count: ' + clause(p.quantity.value) + '.',
    'The same in every frame: ' + p.constant.map(clause).join('; ') + '.',
    'Wherever it appears it is this exact item from the first frame to the last, with the same outline, proportions, size against the hand and body, printed text, colours, parts and count.',
  ].join(' ');
};

const imageNames = (indexes: readonly number[]): string => {
  const names = indexes.map((n) => '@image' + n);
  if (pl('', 'zh')) return names.join('、');
  return names.length <= 2 ? names.join(' and ') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
};

/**
 * The product block of one request: where the product's pictures are among the request's reference pictures
 * (indexes, from 1), then the body. Without pictures (a clip that starts from a frame takes no references) the
 * product is the one in the first frame.
 */
export const productBlock = (p: Product, indexes: readonly number[]): string => {
  const one = indexes.length === 1;
  if (pl('', 'zh')) return (indexes.length
    ? '商品“' + p.id + '”：' + imageNames(indexes) + '是用户自己提供的商品图片。只从图片中取商品本身，图片里的其他内容（人物、背景、屏幕上的文字）一概不取。'
    : '商品“' + p.id + '”：就是本片段第一帧里的那件商品。') + productBody(p);
  const lead = indexes.length
    ? 'Product "' + p.id + '": ' + imageNames(indexes) + (one ? ' is the user\'s own picture' : ' are the user\'s own pictures') + ' of it. Take the product from ' + (one ? 'it' : 'them') + ' and nothing else that is in ' + (one ? 'that picture' : 'those pictures') + ' (a person, a background, text on a screen).'
    : 'Product "' + p.id + '": it is the product in the first frame of this clip.';
  return lead + ' ' + productBody(p);
};

const isFact = (v: unknown): v is Fact => isRecord(v) && typeof v.value === 'string' && typeof v.from === 'string';
const FIX_FACT = 'Write { "value": "...", "from": "user", "quote": "<the user\'s words>" } for what the user said, or "from": "picture" / "usage" for what you read from the picture or from how such a product is used.';

const factProblems = (p: Record<string, unknown>, at: string): Problem[] =>
  FACTS.flatMap((k): Problem[] => {
    const f = p[k], here = at + '.' + k;
    if (f === undefined) return (REQUIRED_FACTS as readonly string[]).includes(k) ? [error(here, 'The product sheet does not say ' + FACT_HELP[k] + '.', FIX_FACT)] : [];
    if (!isFact(f) || !(FACT_SOURCES as readonly string[]).includes(f.from)) return [error(here, '"' + k + '" is a fact: its value and where it comes from.', FIX_FACT, [...FACT_SOURCES])];
    const out: Problem[] = [];
    if (!tidy(f.value)) out.push(error(here + '.value', '"' + k + '" is empty: ' + FACT_HELP[k] + '.', 'Write it from the user\'s words; when they gave none, from the picture and from how such a product is used.' + ((OPTIONAL_FACTS as readonly string[]).includes(k) ? ' Remove "' + k + '" when the product has none.' : '')));
    if (f.from === 'user' && !(typeof f.quote === 'string' && tidy(f.quote))) out.push(error(here + '.quote', '"' + k + '" is said to be the user\'s, without their words.', 'Add "quote" with what the user wrote, or set "from" to "picture" or "usage": the user is then asked to confirm it.'));
    if (f.from !== 'user' && f.quote !== undefined) out.push(error(here + '.quote', '"' + k + '" carries a quote but is marked as read from the ' + f.from + '.', 'A fact with the user\'s words is "from": "user"; an inferred one has no "quote".'));
    if (k === 'quantity' && tidy(f.value) && !/^[1-9]\d*\b/.test(tidy(f.value))) out.push(error(here + '.value', 'The quantity starts with how many are in a shot; it is ' + JSON.stringify(f.value) + '.', 'Write "1 tube", "2 bottles side by side".'));
    if (k === 'size' && tidy(f.value) && !/\d/.test(f.value)) out.push(warning(here + '.value', 'The size has no number: "' + tidy(f.value) + '". Words such as "small" give a different size in every clip.', 'Write its real size with a unit ("about 12 cm tall, 3 cm wide"): the user\'s or the label\'s number, else an estimate against the hand in the picture, marked "from": "picture".'));
    return out;
  });

/** A list of non-empty strings under a key, or the problem with it. */
const lines = (p: Record<string, unknown>, key: 'names' | 'constant', at: string, what: string, fix: string): Problem[] => {
  const v = p[key];
  return Array.isArray(v) && v.length && v.every((s) => typeof s === 'string' && tidy(s)) ? [] : [error(at + '.' + key, '"' + key + '" lists ' + what + '; it is ' + JSON.stringify(v ?? null) + '.', fix)];
};

/** A file of the sheet: inside the project, a real picture, with the bytes it was recorded with. */
const fileProblems = async (rt: Runtime, dir: string, entry: unknown, at: string, what: string): Promise<Problem[]> => {
  if (!isRecord(entry) || typeof entry.file !== 'string' || !entry.file.trim()) return [error(at, what + ' names its file in the project.', 'Write { "file": "' + PRODUCT_DIR + '/<name>.jpg", "sha256": "..." }; popost video product init writes both.')];
  const rel = rt.path.relative(rt.path.resolve(dir), rt.path.resolve(dir, entry.file));
  if (rt.path.isAbsolute(entry.file) || !rel || rel.startsWith('..')) return [error(at + '.file', '"' + entry.file + '" lies outside the project.', 'Copy the picture into the project with popost video product init <project> --picture <file>.')];
  if (!PICTURE_EXT.includes(rt.path.extname(entry.file).toLowerCase())) return [error(at + '.file', '"' + entry.file + '" is not a PNG, JPEG or WebP picture by its name.', 'Give the picture as the user sent it; convert only a format no model takes, and say so to the user.', PICTURE_EXT)];
  const bytes = await rt.fs.readFile(rt.path.resolve(dir, entry.file)).catch(() => undefined);
  if (!bytes) return [error(at + '.file', what + ' "' + entry.file + '" does not exist in the project.', 'Put the file the user gave there (popost video product init <project> --picture <file> copies it), or remove the entry.')];
  if (!sniffImageMime(bytes.subarray(0, 16))) return [error(at + '.file', '"' + entry.file + '" is not a real PNG, JPEG or WebP picture.', 'Use the picture file the user gave.')];
  if (typeof entry.sha256 !== 'string' || entry.sha256.toLowerCase() !== sha256(bytes))
    return [error(at + '.sha256', what + ' "' + entry.file + '" is not the file that was recorded: its bytes changed, or no hash was written.', 'A product picture is the user\'s file or a crop made by popost video product crop: restore it (never cut out, redraw, retouch or re-compress it), or run popost video product init again with the user\'s original.')];
  return [];
};

export const FACE_FIX = 'Open the picture. No person\'s face in it: popost video product crop <project> --picture <file> --no-face-confirmed agent. A face in it (a screenshot of someone holding the product): popost video product crop <project> --picture <file> --box x,y,width,height --no-face-confirmed agent, with a box that holds the whole product and leaves the face out; a picture in which the two cannot be separated is not used, and the user is asked for another. When you cannot look at pictures, ask the user and record their answer with --no-face-confirmed user.';

/** What is wrong with a product picture beyond its file: the original of a crop, and who looked for a face. */
const pictureProblems = async (rt: Runtime, dir: string, pic: Record<string, unknown>, at: string): Promise<Problem[]> => {
  const out: Problem[] = [];
  if (pic.original !== undefined || pic.crop !== undefined) {
    const c = pic.crop;
    if (!isRecord(pic.original) || !isRecord(c) || !['x', 'y', 'width', 'height'].every((k) => Number.isInteger(c[k]) && (c[k] as number) >= 0))
      out.push(error(at + '.crop', 'A cropped product picture names the user\'s original and the rectangle taken from it.', 'Run popost video product crop <project> --picture <the original> --box x,y,width,height; do not write "original" or "crop" by hand.'));
    else out.push(...(await fileProblems(rt, dir, pic.original, at + '.original', 'The user\'s original of the cropped picture')));
  }
  const f = pic.face;
  if (!(isRecord(f) && f.none === true && (f.by === 'agent' || f.by === 'user')))
    out.push(error(at + '.face', 'Nobody has said that the product picture "' + String(pic.file) + '" shows no person\'s face. A picture with a face in it (the user\'s screenshot of someone else, a model in a shop photo) is never sent to a video model, and no program here can tell: someone has to look.', FACE_FIX));
  return out;
};

const productProblems = async (rt: Runtime, dir: string, p: unknown, at: string): Promise<Problem[]> => {
  if (!isRecord(p)) return [error(at, 'A product is an object with its id, names, pictures and facts.', 'Run popost video product init <project> --picture <file> for the skeleton.')];
  const out: Problem[] = [];
  if (typeof p.id !== 'string' || !ID.test(p.id)) out.push(error(at + '.id', 'A product id is lower-case letters, digits, - and _; it is ' + JSON.stringify(p.id ?? null) + '.', 'Write a short id such as "serum" or "bag-black".'));
  out.push(...lines(p, 'names', at, 'the words a request calls the product by', 'Write its name and its kind as prompts will say them: ["<brand>", "serum", "tube"].'));
  out.push(...lines(p, 'constant', at, 'what must be the same in every frame', 'Write each as what is there: "the long cone tip stays on, uncapped", "the wordmark runs down the front".'));
  if (Array.isArray(p.constant)) for (const [i, line] of p.constant.entries())
    if (typeof line === 'string' && /^\s*(no|not|never|don't|do not|without|不要|不能|禁止)\b/i.test(line)) out.push(warning(at + '.constant[' + i + ']', 'This line says what must not be there ("' + tidy(line) + '"); a model draws what a prompt names.', 'Say what is there instead: not "no pump", but "the tip is a long bare cone".'));
  if (!Array.isArray(p.pictures) || !p.pictures.length) out.push(error(at + '.pictures', 'A product has at least one picture: the file(s) the user gave, each whole or cropped to the product.', 'Run popost video product init <project> --picture <file> [--picture <file> ...]; without a picture from the user there is no product sheet, and the user is asked for one.'));
  else for (const [i, pic] of p.pictures.entries()) {
    const found = await fileProblems(rt, dir, pic, at + '.pictures[' + i + ']', 'The product picture');
    out.push(...found, ...(found.length || !isRecord(pic) ? [] : await pictureProblems(rt, dir, pic, at + '.pictures[' + i + ']')));
  }
  if (p.stills !== undefined) {
    if (!Array.isArray(p.stills)) out.push(error(at + '.stills', '"stills" lists pictures composed from a real product picture.', 'Write [{ "file": "assets/product/on-desk.png", "sha256": "...", "made": "how it was composed" }], or remove it.'));
    else for (const [i, still] of p.stills.entries()) {
      out.push(...await fileProblems(rt, dir, still, at + '.stills[' + i + ']', 'The composed still'));
      if (isRecord(still) && !(typeof still.made === 'string' && tidy(still.made))) out.push(error(at + '.stills[' + i + '].made', 'A composed still says how it was made from the real picture.', 'Write "made": "the user\'s picture placed on a plain ground in a scene, product pixels unchanged". A generated picture of the product is not a still of it.'));
    }
  }
  return [...out, ...factProblems(p, at)];
};

/** What holds between products: an id, a picture or a name used twice makes a request ambiguous. */
const crossProblems = (products: readonly unknown[]): Problem[] => {
  const out: Problem[] = [];
  const seen = { id: new Map<string, number>(), picture: new Map<string, number>(), name: new Map<string, number>() };
  products.forEach((p, i) => {
    if (!isRecord(p)) return;
    const at = 'products[' + i + ']';
    const once = (map: Map<string, number>, key: string, where: string, message: string, fix: string): void => {
      const before = map.get(key);
      if (before !== undefined && before !== i) out.push(error(where, message + ' (also products[' + before + ']).', fix));
      else map.set(key, i);
    };
    if (typeof p.id === 'string') once(seen.id, p.id, at + '.id', 'Two products have the id "' + p.id + '"', 'Give every product its own id.');
    for (const pic of Array.isArray(p.pictures) ? p.pictures : []) if (isRecord(pic) && typeof pic.sha256 === 'string') once(seen.picture, pic.sha256, at + '.pictures', 'The same picture is given for two products', 'A picture belongs to the product it shows; a picture of both is listed under each only when the user said so, as two files.');
    for (const n of Array.isArray(p.names) ? p.names : []) if (typeof n === 'string') once(seen.name, tidy(n).toLowerCase(), at + '.names', 'Two products are called "' + tidy(n) + '"', 'Keep a name only on the product it means, so that a request that says it shows one product.');
  });
  return out;
};

export interface LoadedSheet { sheet?: ProductSheet; problems: Problem[] }

/** The sheet of a project with what is wrong with it; no sheet and no problems when the project has none. */
export const readProductSheet = async (rt: Runtime, dir: string): Promise<LoadedSheet> => {
  const text = await rt.fs.readText(rt.path.join(dir, PRODUCT_FILE)).catch(() => undefined);
  if (text === undefined) return { problems: [] };
  let data: unknown;
  try { data = JSON.parse(text) as unknown; } catch { data = undefined; }
  if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.products) || !data.products.length)
    return { problems: [error(PRODUCT_FILE, 'The product sheet is { "version": 1, "products": [ ... ] } with at least one product.', 'Run popost video product init <project> --picture <file> and fill in its facts.')] };
  const problems = [...(await Promise.all(data.products.map((p, i) => productProblems(rt, dir, p, 'products[' + i + ']')))).flat(), ...crossProblems(data.products)];
  const c = data.confirmation;
  if (c !== undefined && !(isRecord(c) && (c.by === 'user' || c.by === 'unattended') && typeof c.quote === 'string' && tidy(c.quote) && typeof c.facts === 'string'))
    problems.push(error('confirmation', 'The confirmation is written by popost video product confirm, not by hand.', 'Remove it and run popost video product confirm <project> --quote "<the user\'s answer>".'));
  // A sheet with errors is not used to build a block: its facts are not known to be whole.
  return problems.some((p) => p.level === 'error') ? { problems } : { sheet: data as unknown as ProductSheet, problems };
};

/** An empty fact of the skeleton, to be filled in: marked as read from the picture until the user's words replace it. */
const blank = (): Fact => ({ value: '', from: 'picture' });

/** The skeleton of a product for the pictures the user gave. */
export const skeleton = (id: string, pictures: ProductPicture[]): Product => ({
  id, names: [], pictures, constant: [],
  what: blank(), label: blank(), shape: blank(), size: blank(), sizeAnchor: blank(), colour: blank(), material: blank(), parts: blank(), use: { value: '', from: 'usage' }, quantity: { value: '1', from: 'picture' },
});
