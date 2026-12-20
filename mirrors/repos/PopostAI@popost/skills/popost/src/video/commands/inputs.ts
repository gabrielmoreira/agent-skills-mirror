/**
 * `popost video inputs`: what the user confirms before anything is paid for (inputs/record.ts). show gathers what a
 * paid run of the request list would send (every prompt as sent, the product picture as sent, the cast's pictures,
 * each clip's references, the voice with its lines and a sample) with its price, and writes the input sheet picture
 * and the summary; voice writes the voice plan; translate stores the user's-language version of a text that is sent
 * in English; confirm records the user's answer for exactly what was shown. Nothing here is paid: prices are free
 * quotes, and a voice sample is the platform's own preview or none.
 */
import { printJson, writeJson } from '../../core/util';
import { withLang } from '../../i18n';
import { BrowserUnavailableError } from '../../render/browser';
import type { Runtime } from '../../runtime';
import { readUserJson } from '../../workflow/io';
import type { MaterialRequest } from '../generate/index';
import { accountBalance } from '../hosted-api';
import { hasMusicTrack } from '../music/provenance';
import { gather } from '../inputs/collect';
import { currentInputs, INPUTS_DIR, INPUTS_FILE, pendingOf, readInputs, readVoicePlan, VOICE_PLAN_FILE, writeInputs, type PlannedVoice } from '../inputs/record';
import { writeSheets } from '../inputs/sheet';
import { summarize, summaryText, textHash, withDisplay, type Summary } from '../inputs/summary';
import { confirmationOf, confirmLine, inferredFacts, inferredHash, PRODUCT_FILE, readProductSheet } from '../product/sheet';
import { isChinese, keepProjectLang, readProjectLang } from '../prompt-lang';
import { spokenLinesOf } from '../retarget/speak';
import type { RetargetPlan } from '../retarget/index';
import { loadTemplate } from '../template/save';
import { beatTimesOf } from '../template/speech-rules';
import { selectHostedVoice } from '../voice/hosted';
import { freeVoiceAdvice } from './credits';
import { characterOf, givenAnchor } from './materials';
import { command, userPath, VideoCommandError, type Commands } from './shared';

const PROJECT = { name: 'project', help: 'the video project directory' } as const;
const LANG = { flag: '--lang', metavar: 'CODE', help: 'the language the user is writing in (en, zh, ja, ...): stored in the project; the labels of the sheet and the summary follow it (English or Chinese), and so do the sentences the program adds to a prompt' } as const;
const SUMMARY_JSON = INPUTS_DIR + '/summary.json';
const SUMMARY_MD = INPUTS_DIR + '/summary.md';

/** The labels' language: the project's, Chinese or English; without one, the language of the command line. */
const labelled = <T>(lang: string | undefined, body: () => T): T => (lang ? withLang(isChinese(lang) ? 'zh' : 'en', body) : body());

/** A path as the record keeps it: inside the project when it is there, else absolute. */
const kept = (rt: Runtime, dir: string, file: string): string => {
  const rel = rt.path.relative(rt.path.resolve(dir), file);
  return rel && !rel.startsWith('..') && !rt.path.isAbsolute(rel) ? rel.split(rt.path.sep).join('/') : file;
};

const writeSummary = async (rt: Runtime, dir: string, s: Summary): Promise<void> => {
  await rt.fs.mkdir(rt.path.join(dir, INPUTS_DIR));
  await writeJson(rt, rt.path.join(dir, SUMMARY_JSON), s);
  await rt.fs.writeFile(rt.path.join(dir, SUMMARY_MD), labelled(s.lang, () => summaryText(s)));
};

const show = command(
  'gathers everything a paid run would send to a model, without paying: every prompt as sent, the product picture as sent (the crop), the cast\'s pictures, each clip\'s reference pictures and frames, the voice with its lines and a free sample, with free price quotes. Writes the input sheet picture(s) and a summary (production/inputs/) for ONE message to the user; paid commands wait for popost video inputs confirm',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--requests', metavar: 'FILE', help: 'the material request list popost video materials will be run with; left out for a video with only a voice' },
      { flag: '--template', metavar: 'DIR', help: 'as for materials: the template the clips are for' },
      { flag: '--anchor-image', metavar: 'FILE', help: 'as for materials' },
      { flag: '--character', metavar: 'ID', help: 'as for materials' },
      { flag: '--no-anchor', kind: 'flag', help: 'as for materials' },
      { flag: '--anchor', kind: 'flag', help: 'as for materials' },
      LANG,
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const lang = await keepProjectLang(rt, dir, args.string('lang')).catch((e: unknown) => { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); });
    const given = args.string('requests');
    const requests = given === undefined ? [] : ((await readUserJson(rt, given)) as MaterialRequest[]);
    if (!Array.isArray(requests)) throw new VideoCommandError('--requests is the JSON list popost video materials takes.');
    const template = args.string('template');
    const pkg = template === undefined ? undefined : await loadTemplate(rt, userPath(rt, template));
    const [image, character] = [args.string('anchor-image'), args.string('character')];
    const picture = image !== undefined ? await givenAnchor(rt, dir, image) : character !== undefined ? await characterOf(rt, dir, character) : undefined;
    const g = await gather(rt, dir, { requests, ...(picture ? { picture } : {}), ...(args.flag('no-anchor') ? { anchor: false } : args.flag('anchor') ? { anchor: true } : {}), ...(pkg ? { times: beatTimesOf(pkg) } : {}), music: await hasMusicTrack(rt, dir), ...(lang ? { lang } : {}) })
      .catch((e: unknown) => { throw new VideoCommandError(e instanceof Error ? e.message : String(e)); });
    if (g.problems.some((p) => p.level === 'error')) {
      printJson(rt, { ok: false, error: 'The list has errors, so nothing can be shown to the user yet; nothing was made or charged.', problems: g.problems });
      return 2;
    }
    if (!g.clips.length && !g.voices.length && !g.products.length) throw new VideoCommandError('There is nothing to show: give --requests <the request list>, or write the voice plan first (popost video inputs voice).');
    const current = await currentInputs(rt, dir, { requests, ...(picture ? { anchor: picture.file } : {}) });
    const record = await readInputs(rt, dir);
    const sheet = (await readProductSheet(rt, dir)).sheet;
    const draft = summarize(g, { ...(lang ? { lang } : {}), ...(record.display ? { display: record.display } : {}), ...(record.confirmed ? { confirmed: record.confirmed.items } : {}), items: current.items, ...(sheet && inferredFacts(sheet).length ? { inferred: labelled(lang, () => confirmLine(sheet)) } : {}), sheets: [] });
    let sheets: string[] = [];
    let noSheet: string | undefined;
    try {
      sheets = await labelled(lang, () => writeSheets(rt, dir, INPUTS_DIR, draft));
    } catch (e) {
      if (rt.signal?.aborted) throw e;
      noSheet = 'No input sheet picture was drawn' + (e instanceof BrowserUnavailableError ? ': this machine has no browser to draw it with' : '') + ' (' + (e instanceof Error ? e.message : String(e)) + '). Show the user each picture the summary names instead, with its caption.';
    }
    const summary: Summary = { ...draft, sheets, ...(noSheet ? { notes: [...draft.notes, noSheet] } : {}) };
    await writeSummary(rt, dir, summary);
    const texts = Object.fromEntries([...summary.items.map((i) => [i.key, textHash(i.prompt.sent)] as const), ...summary.voices.map((v) => [v.key, textHash(v.script.sent)] as const)]);
    // A text in the user's language whose sent text changed is no longer a version of it.
    const display = Object.fromEntries(Object.entries(record.display ?? {}).filter(([k, d]) => texts[k] === d.sent));
    await writeInputs(rt, dir, { ...record, version: 1, display, shown: { at: rt.now().toISOString(), ...(given !== undefined ? { requests: kept(rt, dir, userPath(rt, given)) } : {}), ...(picture ? { anchor: picture.file } : {}), ...(lang ? { lang } : {}), items: current.items, texts, sheets, summary: SUMMARY_MD, ...(summary.displayMissing.length ? { missing: summary.displayMissing } : {}) } });
    const needed = [...current.toMake, ...summary.voices.map((v) => v.key), ...summary.products.map((p) => p.key)];
    const pending = pendingOf(record, current, needed);
    printJson(rt, {
      ok: true, sheets: sheets.map((f) => rt.path.join(dir, f)), summary: rt.path.join(dir, SUMMARY_MD), data: rt.path.join(dir, SUMMARY_JSON),
      ...(lang ? { lang } : {}), promptLanguage: summary.policy, totals: summary.totals, pending, ...(summary.displayMissing.length ? { displayMissing: summary.displayMissing } : {}),
      voiceSamples: summary.voices.map((v) => ({ speaker: v.speaker, ...(v.sample ? { file: rt.path.join(dir, v.sample.file), from: v.sample.from } : { none: v.note ?? 'no free sample', ...(v.paidSample ? { paidSample: v.paidSample } : {}) }) })),
      ...(summary.notes.length ? { notes: summary.notes } : {}), ...(g.problems.length ? { problems: g.problems } : {}),
      next: (summary.displayMissing.length
        ? 'First write the user\'s-language version of each text in "displayMissing" (the model is sent English; the user reads their own language first): popost video inputs translate ' + args.req('project') + ' --item <key> --text "<a faithful translation>" (or --file <a JSON object of key to text>), then run this command again. '
        : '')
        + (pending.length
          ? 'Show the user, in ONE message: the input sheet picture(s), the text of the summary file (every prompt as sent, the voice and its script; let them hear the voice sample), and the cost. Wait for their answer; then popost video inputs confirm ' + args.req('project') + ' --quote "<their words>". A correction goes into the list, the product sheet or the voice plan first, and this command runs again: only what changed is asked about. Nothing was made or charged.'
          : 'The user has confirmed all of this as it stands: the paid commands can run within the agreed budget.'),
    });
    return 0;
  },
  (args) => args.string('project'),
);

const voice = command(
  'writes one voice of the voice plan (production/voice-plan.json): who speaks, with which voice, how fast, and the lines. The user is shown it by inputs show, and the paid voice commands speak only what the plan says',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--speaker', required: true, metavar: 'ID', help: 'who speaks: "narrator", or the speaker id of popost video voice use|add' },
      { flag: '--voice', metavar: 'VOICE', help: 'the voice: popost:default-female, popost:default-male, popost:<id> (popost video voice list), speaker:<id> (the voice of that speaker\'s AI clips, made by popost video voice narrator once they are), or the name your own speaker takes; default: the fill\'s, else the voice registered for the speaker' },
      { flag: '--speed', kind: 'number', metavar: 'N', help: 'the speed (default 1, or the fill\'s)' },
      { flag: '--language', metavar: 'CODE', help: 'the language of the lines' },
      { flag: '--line', kind: 'append', metavar: 'TEXT', help: 'a line it speaks; repeat in order' },
      { flag: '--fill', metavar: 'FILE', help: 'the fill or plan whose captions are the narration (as template fill --speak and retarget --speak read them), with its "voice" and "speed"' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const fill = args.string('fill') ? ((await readUserJson(rt, args.req('fill'))) as RetargetPlan) : undefined;
    const lines = [...(fill ? spokenLinesOf(fill) : []), ...args.list('line')].map((l) => l.trim()).filter(Boolean);
    const speaker = args.req('speaker');
    const registered: unknown = await rt.fs.readText(rt.path.join(dir, 'voices.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
    const provider = (registered as { speakers?: { id?: string; providerVoice?: string }[] } | undefined)?.speakers?.find((s) => s.id === speaker)?.providerVoice;
    const chosen = args.string('voice') ?? fill?.voice ?? provider;
    if (!chosen) throw new VideoCommandError('Say which voice speaks: --voice popost:default-female (popost video voice list shows the voices), or register one for "' + speaker + '" first (popost video voice use).');
    const speed = args.number('speed') ?? fill?.speed;
    const entry: PlannedVoice = { speaker, voice: chosen, ...(speed !== undefined ? { speed } : {}), ...(args.string('language') ? { language: args.req('language') } : {}), lines };
    const plan = (await readVoicePlan(rt, dir).catch(() => undefined)) ?? { version: 1 as const, voices: [] };
    await rt.fs.mkdir(rt.path.join(dir, 'production'));
    await writeJson(rt, rt.path.join(dir, VOICE_PLAN_FILE), { version: 1, voices: [...plan.voices.filter((v) => v.speaker !== speaker), entry] });
    // A voice outside the catalog, or a paid one on an account with nothing to pay it: the free catalog voices are named.
    const paid = chosen.startsWith('popost:');
    const outside = !paid && !chosen.startsWith('speaker:');
    const advice = outside || (paid && (await accountBalance(rt).catch(() => undefined)) === 0 && !(await selectHostedVoice(rt, chosen).then((v) => v.creditsPer1k === 0, () => true))) ? await freeVoiceAdvice(rt) : '';
    printJson(rt, { ok: true, plan: rt.path.join(dir, VOICE_PLAN_FILE), voice: entry, ...(advice ? { note: (outside ? 'This voice is not a catalog voice of the connected popost.ai account. ' : 'The account has no credits and this voice is paid. ') + advice } : {}), next: 'popost video inputs show ' + args.req('project') + ' [--requests <list>]: the user is shown this voice with its lines and a sample before anything is spoken. Lines changed later go into the plan again.' });
  },
  (args) => args.string('project'),
);

const translate = command(
  'stores the user\'s-language version of a text that is sent to a model in English (a prompt of a model whose promptLanguage is "en"), or of a script in another language than the user writes: the user is shown it first, with the sent text underneath. Bound to the sent text: a changed prompt asks for it again',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--item', metavar: 'KEY', help: 'the key inputs show listed under "displayMissing" (clip:assets/hold.mp4, voice:narrator)' },
      { flag: '--text', metavar: 'TEXT', help: 'a faithful version of the sent text in the user\'s language: everything it says, nothing added' },
      { flag: '--file', metavar: 'FILE', help: 'a JSON object of key to text, for several at once' },
      { flag: '--lang', metavar: 'CODE', help: 'the language of the text; default: the project\'s (--lang of inputs show)' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const record = await readInputs(rt, dir);
    if (!record.shown) throw new VideoCommandError('Run popost video inputs show <project> first: a version in the user\'s language belongs to a text that is sent.');
    const lang = args.string('lang') ?? (await readProjectLang(rt, dir));
    if (!lang) throw new VideoCommandError('Say the language of the text with --lang <code> (the language the user is writing in).');
    const one = args.string('item');
    const map: unknown = args.string('file') ? await readUserJson(rt, args.req('file')) : one !== undefined && args.string('text') !== undefined ? { [one]: args.req('text') } : undefined;
    if (!map || typeof map !== 'object' || Array.isArray(map)) throw new VideoCommandError('Give --item <key> --text "<the text>", or --file <a JSON object of key to text>.');
    const display = { ...(record.display ?? {}) };
    for (const [key, text] of Object.entries(map as Record<string, unknown>)) {
      const sent = record.shown.texts[key];
      if (sent === undefined) throw new VideoCommandError('"' + key + '" is not a text of the inputs that were shown. They are: ' + Object.keys(record.shown.texts).join(', ') + '.');
      if (typeof text !== 'string' || !text.trim()) throw new VideoCommandError('The text for "' + key + '" is empty.');
      display[key] = { sent, lang, text: text.trim() };
    }
    await writeInputs(rt, dir, { ...record, display });
    const data: unknown = await rt.fs.readText(rt.path.join(dir, SUMMARY_JSON)).then((t) => JSON.parse(t) as unknown, () => undefined);
    const summary = data ? withDisplay(data as Summary, display) : undefined;
    if (summary) await writeSummary(rt, dir, summary);
    const missing = summary?.displayMissing ?? [];
    await writeInputs(rt, dir, { ...record, display, shown: { ...record.shown, ...(missing.length ? { missing } : { missing: [] }) } });
    printJson(rt, { ok: true, stored: Object.keys(map), summary: rt.path.join(dir, SUMMARY_MD), displayMissing: missing, next: missing.length ? 'Still owed: ' + missing.join(', ') + '.' : 'The summary now shows the user\'s-language version first and the sent text underneath. Run popost video inputs show again to redraw the sheet\'s captions, then show the user.' });
  },
  (args) => args.string('project'),
);

const confirm = command(
  'records the user\'s answer to the inputs that inputs show built (the sheet and the summary, shown with the cost in one message), bound to exactly what was shown: the paid commands then run; an input changed later is asked about again. Also confirms the inferred facts of the product sheet: the user is asked once',
  {
    positionals: [PROJECT],
    options: [
      { flag: '--quote', metavar: 'TEXT', help: 'the user\'s own words agreeing to what they were shown' },
      { flag: '--unattended', metavar: 'TEXT', help: 'nobody can be asked (a batch the user commissioned to run without questions): who authorised going on, in their words. The delivery notes say that the inputs were not confirmed' },
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project'));
    const [quote, unattended] = [args.string('quote')?.trim(), args.string('unattended')?.trim()];
    if (!!quote === !!unattended) throw new VideoCommandError('Give --quote "<the user\'s answer>", or --unattended "<who authorised running without questions>": one of them, with the actual words.');
    const record = await readInputs(rt, dir);
    const shown = record.shown;
    if (!shown) throw new VideoCommandError('Nothing was shown yet: run popost video inputs show <project> --requests <list>, show the user the sheet and the summary, then record their answer.');
    const requests = shown.requests ? ((await readUserJson(rt, rt.path.resolve(dir, shown.requests))) as MaterialRequest[]) : [];
    const current = await currentInputs(rt, dir, { requests, ...(shown.anchor ? { anchor: shown.anchor } : {}) });
    const changed = Object.keys({ ...shown.items, ...current.items }).filter((k) => shown.items[k] !== current.items[k]);
    if (changed.length) throw new VideoCommandError('The inputs changed since they were shown (' + changed.join(', ') + '): the user\'s answer is about what they saw. Run popost video inputs show again, show the user what changed, then record their answer.');
    if (quote && shown.missing?.length) throw new VideoCommandError('The user was not shown ' + shown.missing.join(', ') + ' in their own language: write it with popost video inputs translate, run inputs show again and show them, then record their answer.');
    const by = quote ? 'user' as const : 'unattended' as const;
    const at = rt.now().toISOString();
    await writeInputs(rt, dir, { ...record, confirmed: { by, quote: quote ?? unattended ?? '', at, items: shown.items } });
    // The product's inferred facts were in the same message: one answer covers them.
    const sheet = (await readProductSheet(rt, dir)).sheet;
    if (sheet && inferredFacts(sheet).length && confirmationOf(sheet) !== 'confirmed') await writeJson(rt, rt.path.join(dir, PRODUCT_FILE), { ...sheet, confirmation: { by, quote: quote ?? unattended ?? '', facts: inferredHash(sheet), at } });
    printJson(rt, { ok: true, confirmed: Object.keys(shown.items), by, record: rt.path.join(dir, INPUTS_FILE), ...(by === 'unattended' ? { note: 'The user did not see these inputs (unattended: ' + unattended + '). Say so in the delivery notes.' } : {}), next: 'Run the paid commands within the agreed budget (--confirm --max-credits <left>). A request, picture or voice line changed later is asked about again, alone.' });
  },
  (args) => args.string('project'),
);

export const inputsCommands: Commands = { show, voice, translate, confirm };
