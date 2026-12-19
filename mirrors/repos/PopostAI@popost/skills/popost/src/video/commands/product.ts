/**
 * `popost video product`: the user's product in a selling video. init copies the pictures the user gave into the
 * project, byte for byte, and writes the skeleton of the product sheet (production/product.json); crop records who
 * looked at a picture for a person's face and, with --box, makes a crop of it the picture that is sent; check validates
 * the sheet, prints the product block every request that shows the product is sent with, the one line of inferred
 * facts the user confirms, and how the product check of the made files stands (--deliver: what still stands between
 * the project and its delivery); confirm records the user's answer; sheet puts the user's picture beside frames of a
 * clip or of the finished video; review records what was seen. Nothing here is paid.
 */
import { printJson, sha256, writeJson } from '../../core/util';
import { sniffImageMime } from '../../providers/api';
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import { listModels } from '../generate/cloud';
import { toolCommand } from '../host';
import { error } from '../project/check-common';
import type { Problem } from '../types';
import { receiptFile, type ProductReceipt, type ReferenceLimits } from '../product/requests';
import { ASPECTS, buildCheckSheets, deliveryProblems, recordVerdict, reviewStatus } from '../product/review';
import { runFfmpeg, runFfmpegOk } from '../media/ffmpeg';
import { keepProjectLang, readProjectLang, withPromptLang } from '../prompt-lang';
import { confirmationOf, confirmLine, FACE_FIX, FACT_HELP, inferredFacts, inferredHash, PRODUCT_DIR, PRODUCT_FILE, productBlock, readProductSheet, skeleton, type Product, type ProductPicture, type ProductSheet } from '../product/sheet';
import { platform } from './generate';
import { command, userPath, VideoCommandError, type Commands } from './shared';

const PROJECT = { name: 'project', help: 'the video project directory' } as const;

/** Recognize either Popost executable form, including profile flags. Adapter arguments may also contain these words. */
export const builtInGenerator = (rt: Runtime): boolean => {
  const [program = '', script = '', ...rest] = toolCommand(rt, 'POPOST_GEN_CMD') ?? [];
  const name = rt.path.basename(program).toLowerCase();
  const nodeCli = /^node(?:\.exe)?$/.test(name) && /(?:^|[/\\])popost[/\\]dist[/\\]cli\.js$/.test(script);
  if (!nodeCli && !/^popost(?:\.(?:exe|cmd))?$/.test(name)) return false;
  const args = nodeCli ? rest : [script, ...rest];
  return args.some((word, i) => word === 'video' && args[i + 1] === 'generate');
};

/** The clip lengths of a model's entry: a range ({ min, max }) or the list of lengths it makes. */
export const secondsOf = (v: unknown): { seconds?: { least?: number; longest: number } } => {
  const all = (Array.isArray(v) ? v : isRecord(v) ? [v.min, v.max] : []).filter((n): n is number => typeof n === 'number' && n > 0);
  return all.length ? { seconds: { least: Math.min(...all), longest: Math.max(...all) } } : {};
};

/** Read the Popost model limits, or the exact-frame capability declared for an external adapter. */
export const referenceLimits = async (rt: Runtime): Promise<{ limits?: ReferenceLimits; unread?: string }> => {
  if (!toolCommand(rt, 'POPOST_GEN_CMD')) return { unread: 'no generator is configured' };
  if (!builtInGenerator(rt)) {
    const frames = rt.env.POPOST_GEN_FRAMES?.trim();
    return frames === 'true' || frames === 'false'
      ? { limits: { frames: frames === 'true' } }
      : { unread: 'the generator is a tool of your own' };
  }
  try {
    const data = await listModels((await platform(rt)).client);
    const wanted = rt.env.POPOST_VIDEO_MODEL?.trim() || (typeof data.default === 'string' ? data.default : undefined);
    const model = (data.models as unknown[]).find((m): m is Record<string, unknown> => isRecord(m) && m.id === wanted);
    if (!model) return { unread: 'the list of video models does not have ' + (wanted ?? 'a default model') };
    const max = model.maxReferenceImages;
    return { limits: { model: String(model.id), ...secondsOf(model.seconds), ...(typeof max === 'number' && max >= 0 ? { maxReferenceImages: max } : {}), ...(typeof model.frames === 'boolean' ? { frames: model.frames } : {}) } };
  } catch {
    // The reason may name the account or the address: it is not repeated here.
    return { unread: 'the list of video models could not be read; popost video generate --models says why' };
  }
};

/** A file named on the command line: a path in the project when one is there, else from the working directory. */
const fileOf = async (rt: Runtime, dir: string, given: string): Promise<string> => {
  const inside = rt.path.resolve(dir, given);
  return rt.path.isAbsolute(given) || !(await rt.fs.stat(inside)) ? userPath(rt, given) : inside;
};

const rawSheet = async (rt: Runtime, dir: string): Promise<ProductSheet> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, PRODUCT_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  if (data !== undefined && !(isRecord(data) && Array.isArray(data.products))) throw new VideoCommandError(PRODUCT_FILE + ' is not a product sheet. Fix or remove it, then run this again.');
  return data === undefined ? { version: 1, products: [] } : (data as unknown as ProductSheet);
};

/** A picture the user gave, as a file of the project with the same bytes: kept where it is when it is inside, else copied to assets/product/. */
const takePicture = async (rt: Runtime, dir: string, id: string, given: string, n: number): Promise<ProductPicture> => {
  const from = userPath(rt, given);
  const bytes = await rt.fs.readFile(from).catch(() => undefined);
  if (!bytes || !sniffImageMime(bytes.subarray(0, 16))) throw new VideoCommandError('--picture is a PNG, JPEG or WebP picture that exists; "' + given + '" is not. Give the file the user sent, as it is.');
  const inside = rt.path.relative(rt.path.resolve(dir), from);
  if (inside && !inside.startsWith('..') && !rt.path.isAbsolute(inside)) return { file: inside.split(rt.path.sep).join('/'), sha256: sha256(bytes) };
  const file = PRODUCT_DIR + '/' + id + '-' + String(n).padStart(2, '0') + rt.path.extname(from).toLowerCase();
  await rt.fs.mkdir(rt.path.join(dir, PRODUCT_DIR));
  await rt.fs.writeFile(rt.path.join(dir, file), bytes);
  return { file, sha256: sha256(bytes) };
};

const init = command(
  'starts the product sheet (production/product.json) from the pictures the user gave: each is copied into the project unchanged and the facts are left to fill in. Run it before any clip or picture is generated whenever the user supplies a product; then look at every picture and run product crop',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--picture', kind: 'append', required: true, metavar: 'FILE', help: 'a picture of the product as the user gave it; repeat for every picture they gave (each goes, whole or cropped to the product, with every clip that shows the product)' },
      { flag: '--id', metavar: 'ID', default: 'product', help: 'the id requests name the product by ("products": ["<id>"]); give each product of a video its own' },
      { flag: '--lang', metavar: 'CODE', help: 'the language the user is writing in (en, zh, ja, ...), stored in the project: write the facts in it, and the product block follows it (Chinese for zh, English otherwise)' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const id = args.req('id');
    if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)) throw new VideoCommandError('--id is lower-case letters, digits, - and _ ("serum", "bag-black"); it is "' + id + '".');
    await keepProjectLang(rt, dir, args.string('lang')).catch((e: unknown) => { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); });
    const sheet = await rawSheet(rt, dir);
    const old = sheet.products.find((p) => p.id === id);
    const pictures: ProductPicture[] = [...(old?.pictures ?? [])];
    for (const given of args.list('picture')) {
      const taken = await takePicture(rt, dir, id, given, pictures.length + 1);
      if (!pictures.some((p) => p.sha256 === taken.sha256)) pictures.push(taken);
    }
    const product: Product = old ? { ...old, pictures } : skeleton(id, pictures);
    await rt.fs.mkdir(rt.path.join(dir, 'production'));
    // A sheet whose pictures changed is asked about again: the confirmation goes with the facts it was given for.
    await writeJson(rt, rt.path.join(dir, PRODUCT_FILE), { version: 1, products: [...sheet.products.filter((p) => p.id !== id), product] });
    printJson(rt, {
      ok: true, sheet: rt.path.join(dir, PRODUCT_FILE), product: id, pictures: pictures.map((p) => p.file), fill: FACT_HELP,
      look: FACE_FIX,
      next: 'Open each picture. First say what you saw of people in it (look): a picture is not sent before that. Then fill in every fact of ' + PRODUCT_FILE + ': the user\'s own words first ("from": "user" with "quote"), what they did not say from the picture ("from": "picture") or from how such a product is used ("from": "usage"); "names" (what requests call it) and "constant" (what must be the same in every frame, each said as what is there). Remove "material" or "parts" when the product has none. Then: popost video product check ' + args.req('project'),
    });
  },
  (args) => args.string('project'),
);

const BOX = /^(\d+),(\d+),(\d+),(\d+)$/;
/** The size of a picture, as ffmpeg reads it. */
const sizeOf = async (rt: Runtime, file: string): Promise<{ width: number; height: number }> => {
  const m = (await runFfmpeg(rt, ['-i', file])).stderr.match(/Video: [^\n]*?, (\d{1,5})x(\d{1,5})[ ,[\n]/);
  if (!m) throw new VideoCommandError('The size of ' + file + ' could not be read; is it a picture ffmpeg can open?');
  return { width: Number(m[1]), height: Number(m[2]) };
};
/** The smallest side a crop may have: below it a model is shown too little of the product. */
const MIN_CROP = 64;

const crop = command(
  'records that someone looked at a product picture and found no person\'s face in the picture that is sent (--no-face-confirmed agent|user); with --box x,y,width,height a crop of the user\'s picture becomes the picture that is sent (the whole product in it, a face, player controls or other things left out) and the original stays beside it with its hash. A picture is sent to no model before this. --box needs ffmpeg',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--picture', required: true, metavar: 'FILE', help: 'the picture, as product init listed it (a path in the project; the original of an earlier crop works too)' },
      { flag: '--id', metavar: 'ID', help: 'the product, when two products list a file of that name' },
      { flag: '--box', metavar: 'X,Y,W,H', help: 'the rectangle of the user\'s original to keep, in its pixels from the top left: it holds the whole product and no face' },
      { flag: '--no-face-confirmed', required: true, choices: ['agent', 'user'], help: 'who looked at the picture that is sent (after the crop) and saw no person\'s face in it: "agent" when you opened it yourself; "user" for the user\'s own answer when you cannot look at pictures' },
      { flag: '--note', metavar: 'TEXT', help: 'what was seen, or the user\'s words' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const sheet = await rawSheet(rt, dir);
    const given = args.req('picture').replace(/\\/g, '/').replace(/^\.\//, '');
    const named = (f: string | undefined): boolean => f !== undefined && (f === given || rt.path.resolve(dir, f) === userPath(rt, args.req('picture')));
    const found = sheet.products.flatMap((p) => (args.string('id') && p.id !== args.string('id') ? [] : p.pictures.flatMap((x, i) => (named(x.file) || named(x.original?.file) ? [{ p, i, x }] : []))));
    if (found.length !== 1) throw new VideoCommandError(found.length ? '"' + given + '" is a picture of several products: say which with --id.' : '"' + given + '" is not a picture of the product sheet. It lists: ' + sheet.products.flatMap((p) => p.pictures.map((x) => x.file)).join(', ') + '.');
    const { p, i, x } = found[0] as (typeof found)[number];
    const by = args.req('no-face-confirmed') === 'user' ? 'user' as const : 'agent' as const;
    const note = args.string('note')?.replace(/\s+/g, ' ').trim();
    if (by === 'user' && !note) throw new VideoCommandError('--no-face-confirmed user records the user\'s own answer: give their words with --note.');
    const face = { none: true as const, by, ...(note ? { note } : {}), at: rt.now().toISOString() };
    const box = args.string('box');
    let next: ProductPicture = { ...x, face };
    if (box !== undefined) {
      const m = BOX.exec(box.replace(/\s+/g, ''));
      if (!m) throw new VideoCommandError('--box is x,y,width,height in pixels of the user\'s picture, such as 120,340,600,900; it is "' + box + '".');
      const [bx, by2, width, height] = m.slice(1).map(Number) as [number, number, number, number];
      const original = x.original ?? { file: x.file, sha256: x.sha256 };
      const from = rt.path.resolve(dir, original.file);
      const size = await sizeOf(rt, from);
      if (width < MIN_CROP || height < MIN_CROP || bx + width > size.width || by2 + height > size.height)
        throw new VideoCommandError('The box ' + box + ' does not fit: the picture is ' + size.width + 'x' + size.height + ', and a crop is at least ' + MIN_CROP + ' pixels on each side and lies inside it. Choose a box that holds the whole product.');
      const file = PRODUCT_DIR + '/' + p.id + '-' + String(i + 1).padStart(2, '0') + '.crop.png';
      await rt.fs.mkdir(rt.path.join(dir, PRODUCT_DIR));
      await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-i', from, '-vf', 'crop=' + width + ':' + height + ':' + bx + ':' + by2 + ':exact=1', '-frames:v', '1', rt.path.join(dir, file)]);
      next = { ...(x.also ? { also: x.also } : {}), file, sha256: sha256(await rt.fs.readFile(rt.path.join(dir, file))), original, crop: { x: bx, y: by2, width, height }, face };
    }
    const product: Product = { ...p, pictures: p.pictures.map((old, k) => (k === i ? next : old)) };
    // The picture that is sent changed: what the user confirmed before was about another picture.
    const { confirmation: _asked, ...rest } = sheet;
    await writeJson(rt, rt.path.join(dir, PRODUCT_FILE), { ...(box !== undefined ? rest : sheet), products: sheet.products.map((old) => (old.id === p.id ? product : old)) });
    printJson(rt, {
      ok: true, product: p.id, picture: next.file, ...(next.original ? { original: next.original.file, crop: next.crop } : {}), face: { none: true, by },
      next: box !== undefined
        ? 'Open ' + next.file + ': it must show the whole product (nothing of it cut off) and no person\'s face. If it does not, run this again with another --box. The user sees this crop in the input sheet before anything is generated (popost video inputs show).'
        : 'Recorded. The user sees this picture in the input sheet before anything is generated (popost video inputs show).',
    });
  },
  (args) => args.string('project'),
);

const check = command(
  'validates the product sheet (every picture is the recorded file, every fact filled, nothing ambiguous between products), prints the product block of each product, the line of inferred facts for the user, and how the product check of the made files stands; --deliver also refuses a project whose used files have not passed it',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--deliver', kind: 'flag', help: 'before delivery: an error for every used file that shows the product, and for --final, without a passed product check of its bytes' },
      { flag: '--final', metavar: 'FILE', help: 'the rendered video, checked like a clip (with --deliver)' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const loaded = await readProductSheet(rt, dir);
    if (!loaded.sheet && !loaded.problems.length) throw new VideoCommandError('The project has no product sheet (' + PRODUCT_FILE + '). When the user supplies a product, run popost video product init <project> --picture <file> first.');
    const sheet = loaded.sheet;
    const state = sheet ? confirmationOf(sheet) : undefined;
    const final = args.string('final');
    const lang = await readProjectLang(rt, dir);
    const review = sheet ? await reviewStatus(rt, dir, final ? await fileOf(rt, dir, final) : undefined) : [];
    const deliver: Problem[] = args.flag('deliver') && sheet
      ? [...deliveryProblems(review), ...(state === 'open' ? [error(PRODUCT_FILE, 'The user never confirmed what was read from the product picture. ' + confirmLine(sheet), 'Show them that line now and record the answer with popost video product confirm.')] : [])]
      : [];
    const problems = [...loaded.problems, ...deliver];
    printJson(rt, {
      ok: !problems.some((p) => p.level === 'error'), sheet: rt.path.join(dir, PRODUCT_FILE),
      ...(sheet ? {
        products: sheet.products.map((p) => ({ id: p.id, names: p.names, pictures: p.pictures.map((x) => x.file), block: withPromptLang(lang, 'user', () => productBlock(p, p.pictures.map((_x, i) => i + 1))) })),
        inferred: inferredFacts(sheet), confirmation: state, ...(state === 'open' ? { confirm: confirmLine(sheet), next: 'Show the user the "confirm" line with the plan and its cost. A correction goes into the sheet as "from": "user" with their words; then popost video product confirm <project> --quote "<their answer>".' } : {}),
        ...(state === 'unattended' ? { note: 'The inferred facts were never confirmed by the user (unattended: ' + sheet.confirmation?.quote + '). Say so in the delivery notes, with the "inferred" list.' } : {}),
        ...(review.length ? { review } : {}),
      } : {}),
      problems,
    });
    return problems.some((p) => p.level === 'error') ? 2 : 0;
  },
  (args) => args.string('project'),
);

const confirm = command(
  'records the user\'s answer to the line of inferred product facts (product check prints it), bound to those facts: paid generation of anything that shows the product waits for it',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--quote', metavar: 'TEXT', help: 'the user\'s own words agreeing to the inferred facts (after their corrections are in the sheet as "from": "user")' },
      { flag: '--unattended', metavar: 'TEXT', help: 'nobody can be asked (a batch the user commissioned to run without questions): who authorised going on, in their words. The delivery notes then list the inferred facts as unconfirmed' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const { sheet, problems } = await readProductSheet(rt, dir);
    if (!sheet) throw new VideoCommandError(problems.length ? 'The product sheet has errors; fix them first (popost video product check <project>).' : 'The project has no product sheet.');
    const [quote, unattended] = [args.string('quote')?.trim(), args.string('unattended')?.trim()];
    if (!!quote === !!unattended) throw new VideoCommandError('Give --quote "<the user\'s answer>", or --unattended "<who authorised running without questions>": one of them, with the actual words.');
    if (!inferredFacts(sheet).length) throw new VideoCommandError('Every fact of the sheet is the user\'s own: there is nothing to confirm.');
    const confirmation = { by: quote ? 'user' as const : 'unattended' as const, quote: quote ?? unattended ?? '', facts: inferredHash(sheet), at: rt.now().toISOString() };
    await writeJson(rt, rt.path.join(dir, PRODUCT_FILE), { ...sheet, confirmation });
    printJson(rt, { ok: true, confirmation: confirmationOf({ ...sheet, confirmation }), facts: inferredFacts(sheet).length });
  },
  (args) => args.string('project'),
);

const seconds = (text: string | undefined): number[] | undefined => {
  if (text === undefined) return undefined;
  const list = text.split(',').map((s) => Number(s.trim()));
  if (!list.length || list.some((n) => !Number.isFinite(n) || n < 0)) throw new VideoCommandError('--at is seconds separated by commas, such as 0.5,3,6.5; it is "' + text + '".');
  return list;
};

const sheet = command(
  'the product check sheet of a clip or of the finished video: the user\'s own picture(s) of the product (orange frame, left) beside frames of the file from its opening, middle and end, or at the seconds given. Open every sheet, compare, then give the verdict with product review. Needs ffmpeg',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--file', required: true, metavar: 'FILE', help: 'the clip (a path in the project) or the rendered video' },
      { flag: '--product', kind: 'append', metavar: 'ID', help: 'the product(s) it shows; default: the ones the clip was made with (its receipt), or the only product of the sheet' },
      { flag: '--at', metavar: 'S,S,...', help: 'the seconds to show; default: the opening, the middle and the end of the file. For the finished video give the opening, middle and end of every shot that shows the product' },
      { flag: '--out', metavar: 'DIR', help: 'where the sheets go (default <project>/review/product)' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const loaded = await readProductSheet(rt, dir);
    if (!loaded.sheet) throw new VideoCommandError(loaded.problems.length ? 'The product sheet has errors; fix them first (popost video product check <project>).' : 'The project has no product sheet, so there is no picture to check against.');
    const file = await fileOf(rt, dir, args.req('file'));
    if (!(await rt.fs.stat(file))) throw new VideoCommandError('"' + args.req('file') + '" does not exist.');
    const receipt: unknown = await rt.fs.readText(receiptFile(file)).then((t) => JSON.parse(t) as unknown, () => undefined);
    const asked = args.list('product');
    const ids = asked.length ? asked : isRecord(receipt) && Array.isArray(receipt.products) ? (receipt as unknown as ProductReceipt).products.map((p) => p.id) : loaded.sheet.products.length === 1 ? [loaded.sheet.products[0]?.id ?? ''] : [];
    const products = ids.map((id) => loaded.sheet?.products.find((p) => p.id === id));
    if (!products.length || products.some((p) => !p)) throw new VideoCommandError('Say which product(s) the file shows with --product <id>; the sheet has ' + loaded.sheet.products.map((p) => p.id).join(', ') + '.');
    const at = seconds(args.string('at'));
    const out = args.string('out');
    const built = await buildCheckSheets(rt, { dir, file, products: products as Product[], ...(at ? { seconds: at } : {}), ...(out ? { out: userPath(rt, out) } : {}) });
    printJson(rt, {
      ok: true, file: built.key, products: ids, sheets: built.sheets, compare: ASPECTS,
      receipt: isRecord(receipt) ? 'sent with ' + (receipt as unknown as ProductReceipt).products.map((p) => p.references.length + ' picture(s) of ' + p.id).join(', ') + ((receipt as unknown as ProductReceipt).fromFrame ? ' (from a frame)' : '') : 'none: this file was not made by materials with the product sheet',
      next: 'Open every sheet. The picture(s) in the orange frame on the left are the user\'s product; each frame to the right must show that same item in every point of "compare". Then: popost video product review <project> --file ' + built.key + ' --passed --note "<what you compared>" when all agree; --failed --note "<what differs, at which second>" when anything differs (the clip is made again or replaced, never delivered); --unseen --note "<why>" when you cannot look at pictures.',
    });
  },
  (args) => args.string('project'),
);

const review = command(
  'records the verdict of the product check for the very file the sheets were built from: --passed, --failed (what differs: the clip is made again or replaced by a shot composed from the real picture), or --unseen (an agent that cannot look at pictures: it does not pass, the user is told and asked)',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--file', required: true, metavar: 'FILE', help: 'the file the sheets were built for' },
      { flag: '--passed', kind: 'flag', help: 'every frame shows the same item as the user\'s picture' },
      { flag: '--failed', kind: 'flag', help: 'something differs' },
      { flag: '--unseen', kind: 'flag', help: 'the sheets were not looked at: this agent cannot see pictures' },
      { flag: '--by', choices: ['agent', 'user'], default: 'agent', help: 'whose verdict it is; "user" for the user\'s own answer after they looked at the sheets' },
      { flag: '--note', required: true, metavar: 'TEXT', help: 'what was compared and found; for --failed what differs and where; for --by user their words' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const chosen = (['passed', 'failed', 'unseen'] as const).filter((s) => args.flag(s));
    if (chosen.length !== 1) throw new VideoCommandError('Give one of --passed, --failed and --unseen.');
    const status = chosen[0] ?? 'unseen';
    try {
      const entry = await recordVerdict(rt, { dir, file: await fileOf(rt, dir, args.req('file')), status, by: args.req('by') === 'user' ? 'user' : 'agent', note: args.req('note') });
      const left = deliveryProblems(await reviewStatus(rt, dir));
      printJson(rt, { ok: true, file: args.req('file'), status: entry.status, by: entry.by, ...(status === 'passed' ? {} : { next: left.find((p) => p.at === args.req('file'))?.fix }), open: left.length });
    } catch (e) { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); }
  },
  (args) => args.string('project'),
);

export const productCommands: Commands = { init, crop, check, confirm, sheet, review };
