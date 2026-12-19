/**
 * The product in material requests. A project with a product sheet (sheet.ts) holds every request to it:
 *
 * - each request says which products it shows: "products": ["id"], or [] for none. A request that names the product
 *   and does not say so is refused: that is how a clip was made from words alone and showed another product;
 * - a request that shows a product is sent with ALL the user's pictures of it as reference pictures, unchanged, and
 *   with the product block of the sheet in its prompt, the same text in every clip (withProducts);
 * - a clip that starts from a frame takes no reference pictures, so its first frame must be the real product: one
 *   of the user's pictures, or a still composed from one that the sheet lists;
 * - the model must be able to take the pictures. Reference pictures have a priority when a model takes few: the
 *   product's pictures first, then the identity pictures of the cast, then the request's own pictures, then the
 *   shared anchor frame. The anchor frame (a generated picture) is left out with a note when there is no room; the
 *   others are asked for by the list itself, so a list that does not fit is refused with what to do, and nothing is
 *   dropped silently. The product's pictures are never the ones that go.
 *
 * Attaching the pictures is necessary and not enough: a model may still redraw the product. Whether it kept it is
 * decided by looking (review.ts), and each clip keeps a receipt of what it was sent with (<clip>.product.json).
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { readCast } from '../generate/cast';
import { error, warning } from '../project/check-common';
import type { Problem } from '../types';
import { confirmationOf, confirmLine, productBlock, PRODUCT_FILE, type LoadedSheet, type Product, type ProductSheet } from './sheet';

/** What the model of the clips takes, when the generator says (popost video generate --models). */
export interface ReferenceLimits { model?: string; maxReferenceImages?: number; frames?: boolean; /** The clip lengths the model makes, in seconds. */ seconds?: { least?: number; longest: number } }

/** The fields of a material request the product rules read. */
export interface ProductRequest {
  file?: string; prompt?: string; seconds?: number;
  products?: string[]; images?: string[]; cast?: string[];
  firstFrame?: string; lastFrame?: string; continues?: string;
}

export interface ProductPolicy {
  loaded: LoadedSheet;
  /** The limits of the model in use; undefined when they could not be read (unread says why). */
  limits?: ReferenceLimits;
  unread?: string;
  /** How many identity pictures a role of the cast brings (0 for a role defined in the prompt alone). */
  castPictures?: (role: string) => number;
  /** True when the list is about to be paid for: inferred facts the user has not confirmed then stop it. */
  paying?: boolean;
  /** materials --check: a project without a sheet whose list reads like a product is in it is told so (advice, as the check gives). */
  hint?: boolean;
}

const VIDEO = /\.(mp4|mov|webm)$/i;
const usesFrames = (r: ProductRequest): boolean => r.firstFrame !== undefined || r.lastFrame !== undefined || r.continues !== undefined;
const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whether a text says one of the product's names: whole words for Latin letters (a plural counts), anywhere for other scripts. */
export const mentions = (text: string, p: Product): string | undefined =>
  p.names.map((n) => n.replace(/\s+/g, ' ').trim()).filter(Boolean).find((n) =>
    (/^[\x00-\x7f]+$/.test(n) ? new RegExp('(^|[^a-z0-9])' + escape(n).replace(/ /g, '\\s+') + '(e?s)?($|[^a-z0-9])', 'i') : new RegExp(escape(n), 'i')).test(text));

/** The products a request shows, in the order it lists them; [] when it lists none or the sheet does not have them. */
export const shownProducts = (sheet: ProductSheet | undefined, r: ProductRequest): Product[] =>
  sheet && Array.isArray(r.products) ? r.products.flatMap((id) => sheet.products.filter((p) => p.id === id)) : [];

/** The reference pictures of a request once the product's are with it: its own first (their @image numbers stay), then every product picture it does not already list. */
const picturesOf = (r: ProductRequest, products: readonly Product[]): string[] => {
  const own = r.images ?? [];
  return [...own, ...products.flatMap((p) => p.pictures.map((x) => x.file)).filter((f, i, all) => !own.includes(f) && all.indexOf(f) === i)];
};

/** What a clip that shows a product was sent with: kept beside the clip, for the product check and the delivery notes. */
export interface ProductReceipt {
  version: 1;
  products: { id: string; pictures: { file: string; sha256: string }[]; references: number[]; block: string }[];
  /** True for a clip that started from a frame: the pictures could not go with it, the product was in its first frame. */
  fromFrame?: true;
}
export const receiptFile = (clip: string): string => clip + '.product.json';

/**
 * A request as it is sent: with every picture of the products it shows among its reference pictures and their blocks
 * after its own words. A clip made from frames keeps its frames and gets the block alone. undefined: it shows none.
 */
export const withProducts = <R extends ProductRequest & { prompt: string }>(r: R, sheet: ProductSheet | undefined): { request: R; receipt: ProductReceipt } | undefined => {
  const products = shownProducts(sheet, r);
  if (!products.length) return undefined;
  const frames = usesFrames(r);
  const images = frames ? [] : picturesOf(r, products);
  const shown = products.map((p) => {
    const references = p.pictures.map((x) => images.indexOf(x.file) + 1).filter((n) => n > 0);
    return { id: p.id, pictures: p.pictures.map((x) => ({ file: x.file, sha256: x.sha256 })), references, block: productBlock(p, references) };
  });
  const request = { ...r, ...(frames ? {} : { images }), prompt: r.prompt.trim() + ' ' + shown.map((s) => s.block).join(' ') };
  return { request, receipt: { version: 1, products: shown, ...(frames ? { fromFrame: true as const } : {}) } };
};

const DECLARE = 'Add "products": ["<id>"] with the id(s) from ' + PRODUCT_FILE + ' to every request that shows the product (the user\'s pictures and the product block then go with it), and "products": [] to a request that shows none.';
const INSTEAD = 'make the shot from the real picture instead: a scene that moves the user\'s picture (a packshot, a close-up, a label shot), or a clip whose "firstFrame" is the user\'s picture or a still composed from it and listed under "stills" in ' + PRODUCT_FILE;

/** The model is the platform's default unless the user names one (references/video.md, "Model"). */
const ASK_MODEL = 'set POPOST_VIDEO_MODEL only to a model the user names';

const SEVERAL = /\bthen\b|\bafter that\b|hard cuts?|然后|接着|随后/gi;
/** From this length on, a clip that handles the product in several actions is asked whether each could be its own clip. */
export const LONG_PRODUCT_CLIP = 10;

/** What is wrong with one request that shows products, beyond its declaration. */
const shownProblems = async (rt: Runtime, dir: string, r: ProductRequest, at: string, products: readonly Product[], policy: ProductPolicy): Promise<Problem[]> => {
  const out: Problem[] = [];
  const clip = typeof r.file === 'string' && VIDEO.test(r.file);
  const ids = products.map((p) => p.id).join(', ');
  if (usesFrames(r)) {
    const real = new Set(products.flatMap((p) => [...p.pictures, ...(p.stills ?? [])].map((x) => x.sha256.toLowerCase())));
    const bytes = typeof r.firstFrame === 'string' ? await rt.fs.readFile(rt.path.resolve(dir, r.firstFrame)).catch(() => undefined) : undefined;
    if (r.firstFrame !== undefined && !(bytes && real.has(sha256(bytes))))
      out.push(error(at + '.firstFrame', 'This clip shows the product (' + ids + ') and starts from a frame, so it takes no reference pictures: the product it shows is the one in ' + JSON.stringify(r.firstFrame) + ', which is neither one of the user\'s pictures nor a still composed from one.', 'Start it from the user\'s picture, or from a still composed from it (the real picture on a ground or in a scene, product pixels unchanged) listed under "stills" of the product with its sha256; or remove "firstFrame" so that the pictures go as references. A generated picture of the product is never its first frame.'));
    if (r.continues !== undefined)
      out.push(warning(at + '.continues', 'This clip shows the product (' + ids + ') and starts from the last frame of ' + JSON.stringify(r.continues) + ', a generated frame: the product\'s pictures cannot go with it, and whatever that frame got wrong is carried on.', 'Run the product check on ' + JSON.stringify(r.continues) + ' first and continue it only when its last frame shows the product as in the user\'s picture; otherwise make this part as its own clip with the pictures as references.'));
    if (policy.limits?.frames === false)
      out.push(error(at + '.firstFrame', 'The video model in use' + (policy.limits.model ? ' (' + policy.limits.model + ')' : '') + ' takes no first frame, and a clip from frames is the only way this request shows the product.', 'Remove the frames so that the product\'s pictures go as references, or ask the user whether to use a model that popost video generate --models lists with "frames": true (' + ASK_MODEL + ').'));
  } else if (clip && policy.limits?.maxReferenceImages !== undefined) {
    const max = policy.limits.maxReferenceImages;
    const model = 'The video model in use' + (policy.limits.model ? ' (' + policy.limits.model + ')' : '');
    const mine = products.reduce((n, p) => n + p.pictures.length, 0);
    const cast = (r.cast ?? []).reduce((n, id) => n + (policy.castPictures?.(id) ?? 0), 0);
    const all = picturesOf(r, products).length + cast;
    if (max === 0)
      out.push(error(at + '.products', model + ' takes no reference pictures, so it cannot be shown the product (' + ids + '): it would draw one from words.', INSTEAD.charAt(0).toUpperCase() + INSTEAD.slice(1) + ', or ask the user whether to use a model that takes reference pictures (popost video generate --models lists "maxReferenceImages"; ' + ASK_MODEL + ').'));
    else if (mine > max)
      out.push(error(at + '.products', model + ' takes ' + max + ' reference picture' + (max === 1 ? '' : 's') + ', and the user gave ' + mine + ' of the product (' + ids + '): every one of them goes with every clip that shows it.', 'Ask the user: which pictures to leave out (remove those from ' + PRODUCT_FILE + ' with their words; never choose for them), or a model that takes at least ' + mine + ' (popost video generate --models; ' + ASK_MODEL + ').'));
    else if (all > max)
      out.push(error(at + '.images', model + ' takes ' + max + ' reference picture' + (max === 1 ? '' : 's') + '; this request has ' + all + ': ' + mine + ' of the product, ' + cast + ' of the cast and ' + (all - mine - cast) + ' of its own. The product\'s pictures always go.', 'Make room below them, in this order: remove pictures from "images" (' + (all - mine - cast) + '), then show fewer people with identity pictures in this clip, or split it so the product and the person are in separate clips; or ask the user whether to use a model that takes ' + all + ' (popost video generate --models; ' + ASK_MODEL + ').'));
  }
  const text = (r.prompt ?? '').match(SEVERAL)?.length ?? 0;
  if (clip && (r.seconds ?? 0) >= LONG_PRODUCT_CLIP && text >= 1)
    out.push(warning(at + '.prompt', 'This ' + r.seconds + ' s clip handles the product (' + ids + ') in ' + (text + 1) + ' or more actions. The longer a clip and the more it does with the product, the more the product changes on the way.', 'Give each product action its own clip (hold it up; open or dispense; turn it; apply) with the same product block, and carry packshots, close-ups and label shots with the real picture in a scene. Keep it as one clip only when the lines need it, and then check the product at every action in the product check.'));
  return out;
};

const PRODUCT_WORDS = /\b(products?|packag(e|ing)|packshot|bottles?|tubes?|jars?|labels?)\b|商品|产品|包装|带货/i;
const PRODUCT_FILES = /product|商品|产品/i;

/**
 * A project without a product sheet whose list or files read like a product is in it: said once, as a warning, since
 * only the user's request tells whether they supplied one. The sheet is what the other rules hang on.
 */
const unsheeted = async (rt: Runtime, dir: string, list: readonly { r: ProductRequest; at: string }[]): Promise<Problem[]> => {
  const worded = list.find(({ r }) => typeof r.prompt === 'string' && PRODUCT_WORDS.test(r.prompt));
  const files = (await rt.fs.readdir(rt.path.join(dir, 'assets')).catch(() => [] as string[])).filter((f) => PRODUCT_FILES.test(f) && /\.(png|jpe?g|webp)$/i.test(f));
  if (!worded && !files.length) return [];
  const why = [worded ? worded.at + ' says "' + (PRODUCT_WORDS.exec(worded.r.prompt ?? '')?.[0] ?? '') + '"' : '', files.length ? 'assets/ has ' + files[0] : ''].filter(Boolean).join(' and ');
  return [warning(PRODUCT_FILE, 'This list reads as if it shows a product (' + why + '), and the project has no product sheet: its clips would be made from words alone, and words give another product in every clip.', 'When the user supplied a picture of the product, stop here: popost video product init <project> --picture <their file>, fill in and confirm the sheet, and mark the requests with "products" (video-product.md). When no product of the user\'s is shown, go on.')];
};

/**
 * What is wrong with a list of requests as to the product. No sheet: a request that names products is refused, and a
 * list that reads like a product is in it is told so once.
 * With a sheet: its own problems, the confirmation of what was inferred, and each request's declaration, references
 * and frames.
 */
export const productRequestProblems = async (rt: Runtime, requests: readonly unknown[], dir: string, policy: ProductPolicy): Promise<Problem[]> => {
  const list = requests.map((r, i) => ({ r: (r && typeof r === 'object' ? r : {}) as ProductRequest, at: '[' + i + ']' }));
  const { sheet, problems } = policy.loaded;
  if (!sheet && !problems.length) {
    const named = list.filter(({ r }) => Array.isArray(r.products) && r.products.length).map(({ at }) => error(at + '.products', 'This request names products, and the project has no product sheet (' + PRODUCT_FILE + ').', 'Run popost video product init <project> --picture <the user\'s picture> and fill the sheet in, or remove "products".'));
    return [...named, ...(policy.hint ? await unsheeted(rt, dir, list) : [])];
  }
  const out: Problem[] = problems.map((p) => ({ ...p, at: PRODUCT_FILE + ': ' + p.at }));
  if (!sheet) return [...out, error(PRODUCT_FILE, 'The product sheet has errors, so no request can be held to it and nothing that shows the product is made.', 'Fix them (popost video product check <project> lists them), then run this again.')];
  const unconfirmed = (): Problem => {
    const make = policy.paying ? error : warning;
    return (make(PRODUCT_FILE, 'The user has not confirmed what was read from the product picture. ' + confirmLine(sheet), 'It is part of the one message that shows the user the inputs and the cost (popost video inputs show); their answer is recorded once, with popost video inputs confirm <project> --quote "<their answer>" (a correction goes into the sheet first, as "from": "user" with their words).' + (policy.paying ? ' Nothing was made or charged.' : ' Paid generation waits for it.')));
  };
  const known = sheet.products.map((p) => p.id);
  let anyShown = false;
  for (const { r, at } of list) {
    // The prompt is what the picture shows; a note or a spoken line may name the product without showing it.
    const named = sheet.products.flatMap((p) => { const word = mentions(typeof r.prompt === 'string' ? r.prompt : '', p); return word ? [{ id: p.id, word }] : []; });
    if (r.products === undefined) {
      out.push(named.length
        ? error(at + '.products', 'This request says "' + named[0]?.word + '" (the product "' + named[0]?.id + '") and does not reference the product sheet: it would be made from words alone, and words give another product in every clip.', DECLARE)
        : error(at + '.products', 'The project has a product sheet, and this request does not say whether it shows the product.', DECLARE));
      continue;
    }
    if (!Array.isArray(r.products) || r.products.some((id) => typeof id !== 'string' || !known.includes(id)) || new Set(r.products).size !== r.products.length) {
      out.push(error(at + '.products', '"products" lists ids of the product sheet, each once; it is ' + JSON.stringify(r.products) + '.', DECLARE, known));
      continue;
    }
    const missed = named.filter((n) => !r.products?.includes(n.id));
    if (missed.length) out.push(warning(at + '.products', 'This request says "' + missed[0]?.word + '" and does not list the product "' + missed[0]?.id + '".', 'When the product is in the picture, list it; when it is only talked about, leave it and take its name out of the description of the picture.'));
    const shown = shownProducts(sheet, r);
    if (!shown.length) continue;
    anyShown = true;
    out.push(...await shownProblems(rt, dir, r, at, shown, policy));
  }
  if (anyShown && confirmationOf(sheet) === 'open') out.push(unconfirmed());
  if (anyShown && policy.limits === undefined && policy.unread)
    out.push(warning('(model)', 'How many reference pictures the video model takes could not be read (' + policy.unread + '), so the list was not held to it.', 'Run popost video generate --models and check "maxReferenceImages" against the product\'s pictures plus the cast\'s; a generator of your own must take every picture in "images".'));
  return out;
};

/** How many identity pictures each role of the project's cast brings to a clip: 1 once its picture is there, else 0. */
export const castPictureCount = async (rt: Runtime, dir: string): Promise<(role: string) => number> => {
  const roles = await readCast(rt, dir).then((c) => new Map(c.roles.map((r) => [r.id, r.image ? 1 : 0])), () => new Map<string, number>());
  return (role) => roles.get(role) ?? 0;
};
