/**
 * `popost video materials`: the clips and pictures a list asks for, made from prompts by the generator behind
 * POPOST_GEN_CMD (generate/index.ts; `popost video generate` is the built-in one on popost.ai). Paid as images are:
 * without --confirm nothing is charged and the prices come back with exit code 3; with --confirm --max-credits N (what is
 * left of the one budget of the video) the files are made within N, and chargedCredits says what was spent (net: a clip
 * paid in this call that failed and was refunded gives its credits back to N, refundedCredits). The first
 * confirmed run of a project makes its clips the agreed clips (production/approved-clips.json); a paid clip that is
 * not one of them is blocked (reason "unplanned") until its exact key is covered by user authorization and applied
 * with --approve-unplanned <key>; existing commission authorization can supply that coverage.
 */
import { confirmBlock, currentInputs, pendingOf, readInputs, writeInputs } from '../inputs/record';
import { promptPolicy } from '../inputs/collect';
import { isChinese, readProjectLang } from '../prompt-lang';
import { errorText } from '../../core/error-text';
import { isFile, printJson, writeJson } from '../../core/util';
import { scrub } from '../../providers/secrets';
import type { Runtime } from '../../runtime';
import { readUserJson } from '../../workflow/io';
import { characterAnchor } from '../generate/character';
import { unplannedNext } from '../generate/approved';
import { checkRequests, commandGenerator, groupingAdvice, lengthAdvice, speechBudgets, makeMaterials, NOTES, StillMaking, type AnchorPicture, type Generator, type MadeMaterial, type MaterialRequest, type MaterialsReport, type PriceToConfirm } from '../generate/index';
import { GenerationFailed } from '../generate/failure';
import { heldNext } from '../generate/sitting';
import { sleep } from '../../providers/time';
import type { Problem } from '../types';
import { CONFIRM_EXIT, Wallet } from '../wallet';
import { CREDIT_OPTIONS, ceilingOf } from './credits';
import { platform } from './generate';
import { command, userPath, VideoCommandError } from './shared';
import { clipMusicExceptions, hasMusicTrack } from '../music/provenance';
import { loadTemplate } from '../template/save';
import { beatTimesOf } from '../template/speech-rules';
import { modeContextOf } from '../sound/modes';
import type { ClipMusicUse } from '../generate/clip-sound';
import { castPictureCount, productRequestProblems } from '../product/requests';
import { confirmationOf, inferredHash, PRODUCT_FILE, readProductSheet } from '../product/sheet';
import { builtInGenerator, referenceLimits } from './product';
import { lengthAskedOf, recordLengthAsked } from '../project/length-asked';
import { promptAdvice } from '../generate/prompt-advice';
import { pictureTextAdvice } from '../generate/picture-text';
import { takeFindings } from './takes';

const errorsIn = (problems: readonly Problem[]): number => problems.filter((p) => p.level === 'error').length;

const PICTURE_EXT = ['.png', '.jpg', '.jpeg', '.webp'];

/** --anchor-image: the caller's picture as a path in the project; a file from elsewhere is copied to assets/anchor-image.<ext>. */
export const givenAnchor = async (rt: Runtime, dir: string, given: string): Promise<AnchorPicture> => {
  const from = userPath(rt, given);
  const ext = rt.path.extname(from).toLowerCase();
  if (!PICTURE_EXT.includes(ext) || !(await isFile(rt, from))) throw new VideoCommandError('--anchor-image is a PNG, JPEG or WebP picture that exists; "' + given + '" is not. Give the path of the picture every clip should keep to.');
  const inside = rt.path.relative(dir, from);
  if (inside && !inside.startsWith('..') && !rt.path.isAbsolute(inside)) return { file: inside.split(rt.path.sep).join('/') };
  const file = 'assets/anchor-image' + ext;
  await rt.fs.mkdir(rt.path.join(dir, 'assets'));
  await rt.fs.writeFile(rt.path.join(dir, file), await rt.fs.readFile(from));
  return { file };
};

/** --character: a character of the user's popost.ai library, its picture downloaded into the project. A key never reaches the message. */
export const characterOf = async (rt: Runtime, dir: string, id: string): Promise<AnchorPicture> => {
  let secrets: string[] = [];
  try {
    const found = await platform(rt);
    secrets = found.secrets;
    return await characterAnchor(rt, found.client, id, dir);
  } catch (error) {
    throw new VideoCommandError('The character ' + id + ' could not be used: ' + scrub(errorText(error), secrets).replace(/\s*\n\s*/g, ' ').trim());
  }
};

/** The generator with the budget left and the clips the user approved one by one added to the environment of each call. */
const budgeted = (generator: Generator, wallet: Wallet | undefined, approve: readonly string[]): Generator => ({
  make: async (kind, request, out, env) => {
    const made = await generator.make(kind, request, out, {
      ...env,
      ...(wallet ? { POPOST_GEN_MAX_CREDITS: String(wallet.left) } : {}),
      ...(approve.length ? { POPOST_GEN_APPROVE: approve.join(',') } : {}),
    });
    wallet?.pay(made.chargedCredits ?? made.credits ?? 0);
    return made;
  },
});

/**
 * What one materials call paid for each file it sent without waiting (by the file the generator writes), what came
 * back of it, and the files that failed for good in this call.
 */
interface CallSpend { readonly paid: Map<string, number>; refunded: number; readonly failed: Map<string, GenerationFailed> }

const newSpend = (): CallSpend => ({ paid: new Map(), refunded: 0, failed: new Map() });

/**
 * A generator whose sent clips are paid for when they are sent: what a pending clip charged comes off the budget then.
 * When such a clip fails and the generator says it was refunded, what this call paid for it comes back to the budget,
 * so the rest of the call can still be made within the agreed N (what is spent net never passes N). A file that
 * failed for good is not sent again in the same call: its failure is answered again, and the next call (the agent's
 * decision, after it read why) makes a new attempt.
 */
const paying = (generator: Generator, wallet: Wallet | undefined, spend: CallSpend): Generator => ({
  make: async (kind, request, out, env) => {
    const failed = spend.failed.get(out);
    if (failed) throw failed;
    try {
      return await generator.make(kind, request, out, env);
    } catch (e) {
      if (e instanceof StillMaking) {
        const charged = Math.max(0, e.pending.chargedCredits ?? 0);
        wallet?.pay(charged);
        spend.paid.set(out, (spend.paid.get(out) ?? 0) + charged);
      }
      if (e instanceof GenerationFailed) {
        const paid = spend.paid.get(out) ?? 0;
        const back = Math.min(paid, e.failure.refundedCredits ?? 0);
        wallet?.refund(back);
        spend.paid.set(out, paid - back);
        spend.refunded += back;
        spend.failed.set(out, e);
      }
      throw e;
    }
  },
});

/** How often the files being made are looked at again while materials waits for them. */
const LOOK_AGAIN_MS = 15_000;
/** How long materials waits for clips without --no-wait (POPOST_GEN_WAIT_MIN, as the generator). */
const waitLimitMs = (rt: Runtime): number => (Number(rt.env.POPOST_GEN_WAIT_MIN) > 0 ? Number(rt.env.POPOST_GEN_WAIT_MIN) : 30) * 60_000;

const pendingNext = (internal: boolean): string =>
  'The files in "pending" are being made ' +
  (internal ? 'on popost.ai, all at once (a picture takes about a minute, a clip a few minutes) and are paid for. ' :
    'by the selected generator and have already been submitted. ') +
  "Go on with the steps that do not need them (scenes, captions, the voice-over, the music, the timeline with the clips' places), then run this same command again to pick them up before they are placed or rendered: nothing is paid twice. Clips queued after another are sent once that one is there.";

/** "2 clips and 1 picture": what is being made, by kind. */
const beingMade = (pending: readonly MadeMaterial[]): string => {
  const count = (kind: string, word: string): string[] => {
    const n = pending.filter((m) => m.kind === kind).length;
    return n ? [n + ' ' + word + (n === 1 ? '' : 's')] : [];
  };
  return [...count('video', 'clip'), ...count('image', 'picture')].join(' and ');
};

/**
 * Runs the list once (submitOnly: every clip and picture that can be sent is sent, none is waited for) or, without
 * noWait, again every LOOK_AGAIN_MS until nothing is being made, so that the files are made at the same time, not one
 * after another. What the runs made and charged is added up; what was refunded of it (spend) is taken off.
 */
const allRuns = async (rt: Runtime, once: () => Promise<MaterialsReport>, noWait: boolean, spend: CallSpend): Promise<MaterialsReport & { refundedCredits?: number }> => {
  let r = await once();
  const made = new Set(r.materials.filter((m) => m.made).map((m) => m.file));
  let charged = r.chargedCredits;
  const deadline = rt.now().getTime() + waitLimitMs(rt);
  while (!noWait && r.materials.some((m) => m.pending || m.queued) && rt.now().getTime() < deadline) {
    const queued = r.materials.filter((m) => m.queued).length;
    rt.stderr(beingMade(r.materials.filter((m) => m.pending)) + ' being made by the selected generator' + (queued ? ', ' + queued + ' queued after them' : '') + '\n');
    await sleep(rt, LOOK_AGAIN_MS);
    r = await once();
    for (const m of r.materials) if (m.made) made.add(m.file);
    charged += r.chargedCredits;
  }
  const refunded = spend.refunded > 0 ? { refundedCredits: spend.refunded } : {};
  return { ...r, chargedCredits: charged - spend.refunded, ...refunded, materials: r.materials.map((m) => (made.has(m.file) && !m.made && !m.error ? { ...m, made: true } : m)) };
};

const PRICE_NEXT =
  'Nothing was charged for these files. When the credits fit what is left of the budget the user agreed to for this video, run the same command again with --confirm --max-credits <what is left>; otherwise show the user the model, resolution, seconds, aspect ratio and credits of every item (and the balance) and run it so once they agree.';

/** What a price buys, shown with it: the user agrees to a model, a resolution, a length and an aspect ratio, not to a number. */
const specOf = (c: PriceToConfirm | undefined) => ({
  ...(c?.model ? { model: c.model } : {}),
  ...(c?.resolution ? { resolution: c.resolution } : {}),
  ...(c?.seconds !== undefined ? { seconds: c.seconds } : {}),
  ...(c?.aspectRatio ? { aspectRatio: c.aspectRatio } : {}),
});

/** What the user has to agree to before the files that wait are made: unplanned clips first, then prices. clipMusic: the exceptions the clips use (R4), shown with the price. */
const toAgree = (materials: readonly MadeMaterial[], clipMusic: readonly ClipMusicUse[] = []): { confirm: Record<string, unknown>; next: string } | undefined => {
  const asked = materials.filter((m) => m.confirm);
  if (!asked.length) return undefined;
  const sum = (list: readonly MadeMaterial[]): number => list.reduce((n, m) => n + (m.confirm?.credits ?? 0), 0);
  const balance = asked.map((m) => m.confirm?.balance).find((b): b is number => typeof b === 'number');
  const items = asked.map((m) => ({ kind: m.kind, what: m.file, credits: m.confirm?.credits ?? 0, ...specOf(m.confirm) }));
  const unplanned = asked.filter((m) => m.confirm?.reason === 'unplanned');
  const clips = unplanned.map((m) => ({ ...m.confirm?.clip, credits: m.confirm?.credits ?? 0 }));
  const music = clipMusic.length ? { clipMusic } : {};
  return unplanned.length
    ? { confirm: { credits: sum(unplanned), ...(balance !== undefined ? { balance } : {}), reason: 'unplanned', clip: clips[0], clips, items, ...music }, next: unplannedNext() }
    : { confirm: { credits: sum(asked), ...(balance !== undefined ? { balance } : {}), items, ...music }, next: PRICE_NEXT };
};

export const materials = command(
  'makes the clips and pictures a list asks for, from prompts; a file that exists is not made again, and what each shows goes to materials.json for plan. Two or more clips keep what they share the same through one reference picture (the anchor). Needs POPOST_GEN_CMD; --check only reads the list (and, for a list that shows a product, the reference limits of the video models). Paid generation is priced first (exit code 3, nothing charged) and made with --confirm --max-credits N; a clip that is not among the agreed clips needs --approve-unplanned <key>',
  {
    positionals: [{ name: 'requests', help: 'a JSON list of material requests: file, prompt, seconds, aspect, references; in a project with a product sheet (production/product.json) every request lists "products": the ids it shows, or [] (popost video product); visible people list cast role ids from cast.json ([] for no people), and visible speech declares speech {mode:"native",language,lines:[{speaker,text,beat}]} (timed lines; needs --template) or {mode,speaker,text,audio?}. New single-appearance people may be defined directly; recurring roles reuse a completed image. Frames/continues cannot be combined with references.' }],
    options: [
      { flag: '--out', required: true, metavar: 'DIR', help: 'the project directory the files go into' },
      { flag: '--check', kind: 'flag', help: 'only say what is wrong with the list; nothing is made' },
      { flag: '--template', metavar: 'DIR', help: 'the template the clips are for: a line of "speech.lines" that names a beat gets its time from it, and every beat the reference said on camera must be said by one clip' },
      { flag: '--anchor', kind: 'flag', help: 'the default for two or more clips: one of them is made first and a frame of it goes to the others as a reference picture, so that they keep the same person, product and place; given, it is done for a single clip too. A request with "anchor": false stays out' },
      { flag: '--no-anchor', kind: 'flag', help: 'no shared reference picture: every clip is made from its own request alone' },
      { flag: '--anchor-image', metavar: 'FILE', help: 'a picture of yours as the anchor of every clip (the person, the place); no clip is made first. The user\'s product goes through the product sheet and "products" instead' },
      { flag: '--character', metavar: 'ID', help: 'a character of your popost.ai character library as the anchor: its picture is downloaded into the project and every clip keeps that person' },
      ...CREDIT_OPTIONS,
      { flag: '--approve-unplanned', kind: 'append', metavar: 'KEY', help: 'apply user authorization to this exact clip outside the recorded plan (key from confirm.clip); reuse existing scope/account/budget and repair coverage when valid, otherwise obtain authorization first; repeat only for covered keys' },
      { flag: '--unattended', metavar: 'TEXT', help: 'nobody can be asked (a batch the user commissioned to run without questions): who authorised going on without showing the inputs, in their words. Recorded as such; the delivery notes say so' },
      { flag: '--length-seconds', kind: 'number', metavar: 'N', help: 'only when the user asked for a video of another length than the reference: that length in seconds, with --length-asked; kept in the project, and the checks of the clips ordered and of the finished video hold the video to it' },
      { flag: '--length-asked', metavar: 'WORDS', help: 'the user\'s own words that asked for that length' },
      { flag: '--no-wait', kind: 'flag', help: 'send every clip and picture that can be sent and return at once when the selected generator supports it; "pending" lists them. Run the same command again to pick them up (and to send the clips queued after them); nothing is paid twice. Without it the command sends them all and waits until they are there' },
    ],
  },
  async (args, rt) => {
    const requests = (await readUserJson(rt, args.req('requests'))) as MaterialRequest[];
    const dir = userPath(rt, args.req('out'));
    const template = args.string('template');
    const pkg = template === undefined ? undefined : await loadTemplate(rt, userPath(rt, template));
    const times = pkg ? beatTimesOf(pkg) : undefined;
    // Reference voice roles describe the scene; they never select silence or a separate TTS service.
    const modes = pkg ? modeContextOf(pkg.template) : undefined;
    // The product sheet of the project (production/product.json) holds every request to it; the model's reference
    // limits are read for product references or exact-frame requests.
    const sheet = await readProductSheet(rt, dir);
    // The product's own pictures carry its label: no caption to warn about.
    const productPictures = sheet.sheet?.products.flatMap((p) => p.pictures.map((x) => x.file)) ?? [];
    // The caller's anchor picture goes out with every clip: read where it is now (it is copied into the project later).
    const anchorGiven = args.string('anchor-image') ? [userPath(rt, args.string('anchor-image') as string)] : [];
    const showsProduct = Array.isArray(requests) && requests.some((r) => Array.isArray(r?.products) && r.products.length > 0);
    const internal = builtInGenerator(rt);
    const route = internal ? 'popost.ai' : commandGenerator(rt) ? 'external' : undefined;
    const frameRequests = Array.isArray(requests) && requests.some((r) => r?.firstFrame !== undefined || r?.lastFrame !== undefined || r?.continues !== undefined);
    const limits = (sheet.sheet && showsProduct) || frameRequests ? await referenceLimits(rt) : {};
    const frameSupport = limits.limits?.frames;
    const frameAdvice: Problem[] = route === 'external' && frameRequests && frameSupport === undefined ? [{
      level: 'warning', at: 'POPOST_GEN_FRAMES',
      message: 'Exact frame support has not been verified for this external generator.',
      fix: 'Confirm that the adapter sends first and last frames as exact frame constraints, then set POPOST_GEN_FRAMES=true. If it sends them as ordinary references, use POPOST_GEN_FRAMES=false and cut at an intentional change of shot.',
    }] : [];
    const generation = route ? { pipeline: 'popost video materials', provider: route } : undefined;
    const lengthAsked = lengthAskedOf(args.number('length-seconds'), args.string('length-asked'));
    if (lengthAsked.error) throw new VideoCommandError(lengthAsked.error);
    if (lengthAsked.length) await recordLengthAsked(rt, dir, lengthAsked.length);
    if (args.flag('check')) {
      const wrong = await checkRequests(rt, requests, dir, {selectedIdentity:!!(args.string('character')||args.string('anchor-image')), frames: frameSupport, ...(times ? { times } : {}), clipMusic: await clipMusicExceptions(rt, dir)});
      const product = Array.isArray(requests) ? await productRequestProblems(rt, requests, dir, { loaded: sheet, castPictures: await castPictureCount(rt, dir), hint: true, ...limits }) : [];
      const apart = await takeFindings(rt, requests, dir, times);
      const stops = wrong.length + errorsIn(product) + errorsIn(apart);
      // Advice on how the list is cut into calls is a warning: the list can be made as it is.
      const budgets = await speechBudgets(rt, requests, dir, times);
      const pictureAdvice = await pictureTextAdvice(rt, requests, dir, productPictures, { also: anchorGiven });
      printJson(rt, { ok: stops === 0, requests: Array.isArray(requests) ? requests.length : 0, generation, ...(budgets.length ? { speechBudget: budgets } : {}), problems: [...wrong, ...product, ...apart, ...frameAdvice, ...groupingAdvice(requests), ...await lengthAdvice(rt, requests, dir, times), ...promptAdvice(requests), ...pictureAdvice] });
      return stops ? 2 : 0;
    }
    // One take per run of shots in which the same person talks on: a list that orders them apart is refused before anything is sent.
    const apart = await takeFindings(rt, requests, dir, times);
    if (errorsIn(apart)) {
      printJson(rt, { ok: false, problems: apart });
      return 2;
    }
    const [image, character, off] = [args.string('anchor-image'), args.string('character'), args.flag('no-anchor')];
    if ([image !== undefined, character !== undefined, off].filter(Boolean).length > 1) throw new VideoCommandError('Give one of --anchor-image, --character and --no-anchor: a video has one anchor picture, or none.');
    const max = ceilingOf(args);
    const generator = commandGenerator(rt);
    if (!generator) throw new VideoCommandError('No generator is configured: set POPOST_GEN_CMD to a tool of yours (skills/popost/tools/video/ has examples), or to "popost video generate" (popost.ai, paid in credits), or use --check.');
    const picture = image !== undefined ? await givenAnchor(rt, dir, image) : character !== undefined ? await characterOf(rt, dir, character) : undefined;
    const wallet = max !== undefined ? new Wallet(max) : undefined;
    // Without a budget the built-in generator only prices the list; anything else makes files now.
    const pricedOnly = wallet === undefined && internal && !rt.env.POPOST_GEN_MAX_CREDITS && !/\s--yes\b/.test(rt.env.POPOST_GEN_CMD ?? '');
    // Before anything is paid for the user has seen what is sent (inputs/record.ts): every file still to make, as it stands.
    if (!pricedOnly && Array.isArray(requests) && !errorsIn(sheet.problems)) {
      const current = await currentInputs(rt, dir, { requests, ...(picture ? { anchor: picture.file } : {}) });
      const needed = [...current.toMake, ...(picture && current.toMake.length ? ['anchor'] : [])];
      const unattended = args.string('unattended')?.trim();
      let record = await readInputs(rt, dir);
      if (unattended && pendingOf(record, current, needed).length) {
        record = { ...record, confirmed: { by: 'unattended', quote: unattended, at: rt.now().toISOString(), items: { ...(record.confirmed?.items ?? {}), ...Object.fromEntries(needed.map((k) => [k, current.items[k] ?? ''])) } } };
        await writeInputs(rt, dir, record);
      }
      // Nobody to ask: what was read from the product picture goes unconfirmed too, and is said at delivery.
      if (unattended && sheet.sheet && confirmationOf(sheet.sheet) === 'open')
        await writeJson(rt, rt.path.join(dir, PRODUCT_FILE), { ...sheet.sheet, confirmation: { by: 'unattended', quote: unattended, facts: inferredHash(sheet.sheet), at: rt.now().toISOString() } });
      const pending = pendingOf(record, current, needed);
      if (pending.length) {
        printJson(rt, { ok: false, ...confirmBlock(rt, dir, record, pending, args.req('out')) });
        return CONFIRM_EXIT;
      }
    }
    // Read before the clips are made: afterwards their pictures are no longer looked at. Said once, not at every poll.
    const pictureAdvice = await pictureTextAdvice(rt, requests, dir, productPictures, { also: anchorGiven, once: true });
    const noWait = args.flag('no-wait');
    const lang = await readProjectLang(rt, dir);
    // Only a Chinese project asks how the model takes prompts: every other language gets the English sentences either way.
    const policy = isChinese(lang) ? (await promptPolicy(rt)).policy : 'user';
    const musicTrack = await hasMusicTrack(rt, dir);
    const spend = newSpend();
    // The first clips of sittings that come in during this command: the rest of each sitting is sent by the next one.
    const fresh = new Set<string>();
    const paid = paying(budgeted(generator, wallet, args.list('approve-unplanned')), wallet, spend);
    const r = await allRuns(rt, () => makeMaterials(rt, {
      requests, dir, generator: paid, plan: wallet !== undefined, submitOnly: true, fresh,
      product: { ...limits, paying: !pricedOnly }, frames: frameSupport, provider: route, policy,
      // The template's beats give spoken lines their times; a video with a music track of its own gets clips without music.
      ...(times ? { times } : {}), ...(modes ? { modes } : {}), music: musicTrack,
      ...(off ? { anchor: false } : args.flag('anchor') ? { anchor: true } : {}), ...(picture ? { picture } : {}),
      // A clip takes minutes: a person watching sees which one, on stderr; stdout keeps the one JSON document.
      onStep: (file, done, total) => rt.stderr(file + ' (' + (done + 1) + '/' + total + ')\n'),
    }), noWait, spend);
    const agree = toAgree(r.materials, r.clipMusic);
    const held = r.materials.filter((m) => m.held);
    printJson(rt, {
      ok: errorsIn(r.problems) === 0, dir, notes: rt.path.join(dir, NOTES),
      made: r.materials.filter((m) => m.made).length, kept: r.materials.filter((m) => !m.made && !m.error && !m.waiting && !m.pending && !m.queued && !m.held).length, failed: r.materials.filter((m) => m.error && !m.confirm).length,
      ...(r.materials.some((m) => m.waiting) ? { waiting: r.materials.filter((m) => m.waiting).length } : {}),
      ...(r.materials.some((m) => m.pending || m.queued) ? {
        pending: r.materials.filter((m) => m.pending).map((m) => ({ file: m.file, ...(m.task ? { task: m.task } : {}) })),
        ...(r.materials.some((m) => m.queued) ? { queued: r.materials.filter((m) => m.queued).map((m) => ({ file: m.file, after: m.waitsFor })) } : {}),
        ...(agree ? {} : { next: pendingNext(internal) }),
      } : {}),
      // Held: the first clip of their sitting just came in, to be looked at before they are paid for (generate/sitting.ts).
      ...(held.length ? { held: held.map((m) => ({ file: m.file, sitting: m.sitting, after: m.waitsFor, ...(m.look ? { look: m.look } : {}) })), ...(agree ? {} : { next: heldNext(held) + (r.materials.some((m) => m.pending || m.queued) ? ' ' + pendingNext(internal) : '') }) } : {}),
      credits: r.credits, chargedCredits: r.chargedCredits, ...(r.refundedCredits ? { refundedCredits: r.refundedCredits } : {}), ...(r.anchor ? { anchor: r.anchor } : {}), ...(r.toConfirm ? { toConfirm: r.toConfirm } : {}), ...(agree ?? {}),
      generation, materials: r.materials, ...(r.notes?.length ? { notes: r.notes } : {}), ...(r.clipMusic?.length ? { clipMusic: r.clipMusic } : {}), problems: [...r.problems, ...apart, ...frameAdvice, ...groupingAdvice(requests), ...await lengthAdvice(rt, requests, dir, times), ...promptAdvice(requests), ...pictureAdvice],
    });
    return agree ? CONFIRM_EXIT : errorsIn(r.problems) ? 2 : 0;
  },
  (args) => args.string('out'),
);
