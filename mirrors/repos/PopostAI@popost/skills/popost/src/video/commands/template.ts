/**
 * `popost video template`: a described reference becomes a template (save), what its shots show is read by a model
 * (see), and a fill is shown its limits (show), checked (check), built into a project (fill) or tried with several
 * fills (test). Each prints one JSON document; a fill with errors prints its problems with exit code 2, each with its
 * place and one fix, and `repair`, the same text the plan step sends back to a model.
 */
import { placedOptions, placeEffects } from './sfx-place';
import type { OptionSpec, PositionalSpec } from '../../args';
import { printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { readUserJson } from '../../workflow/io';
import { INSET_FILE, type Inset } from '../describe/inset';
import { budgetProblems, paceBudgets } from '../plan/ask';
import { repairMessage } from '../plan/prompt';
import { seeShots } from '../plan/see';
import type { RetargetPlan } from '../retarget/index';
import { spokenCost, spokenLinesOf, VOICE_FILE, WORDS_FILE } from '../retarget/speak';
import { holdVoice } from '../inputs/record';
import { speaksHosted } from '../voice/index';
import { CREDIT_OPTIONS, walletFor } from './credits';
import type { Transcript } from '../speech/types';
import { checkFill } from '../template/check';
import { dialogueFillProblems, dialogueOf, recordVoiceAsked, voiceAskedOf, voiceProblems, voiceWanted } from '../template/speech-rules';
import { soundProblems } from '../music/provenance';
import { SPEECH_FILE } from '../describe/speech-kind';
import { isSoundFile, SOUND_FILE } from '../sound/reading';
import { speechIn } from './speech-kind';
import { captionSizeProblems } from '../template/project';
import { notSaidBy, projectReadingProblems, projectSceneSources, readingOfTemplate } from '../elements/findings';
import { FACTS_FILE } from '../template/facts';
import { generatedNarrationProblems, fillPackage, STRUCTURE_FILE } from '../template/fill';
import { narrationPlan } from '../voice/narration';
import { RETIMING_FILE } from '../replication/retiming';
import { lengthAskedOf, recordLengthAsked } from '../project/length-asked';
import { layerMoveFillProblems } from '../generate/prompt-advice';
import { materialReceiptFile } from '../generate/provenance';
import { fillReplicationProblems } from '../replication/production';
import { loadTemplate, saveTemplate } from '../template/save';
import { splitLongShots } from '../template/split';
import { routeFillProblems } from '../template/routes';
import { holdRoutes } from '../template/routes-record';
import { startsOf } from '../template/structure';
import { generatedFills, swapTest, type SwapFill } from '../template/swap';
import { FILES, SHOTS_FILE, type TemplatePackage } from '../template/types';
import type { TextTrack } from '../text/types';
import type { Measure, Problem, Project } from '../types';
import { workDir } from '../work';
import { configuredModel } from './make';
import { readingIn, unrecoveredIn } from './elements';
import { ELEMENTS_FILE } from '../elements/types';
import { FIT_TEMPO, fitTempoOf, looping } from './loop-shared';
import { captionTitle, command, userPath, VideoCommandError, type Commands } from './shared';
const TEMPLATE: PositionalSpec = { name: 'template-dir', help: 'a directory written by template save' };
const FILL: OptionSpec = { flag: '--fill', required: true, metavar: 'FILE', help: 'the fill: {"shots": [...], "captions": [...]}, matched by position' };
const ASSETS: OptionSpec = { flag: '--assets', metavar: 'DIR', help: 'where the fill\'s files are (its paths are relative to it)' };
const PACE: OptionSpec = { flag: '--pace', kind: 'number', help: 'characters a second of the voice that will speak the lines: a line over its beat\'s budget is an error, as in plan' };
/** With a voice that gives no word times and no transcriber on this machine: go without popost.ai's (priced) timing of the words. */
export const NO_WORD_TIMES: OptionSpec = { flag: '--no-word-times', kind: 'flag', help: 'with --speak and a voice that gives no word times (a free catalog voice): do not have popost.ai time its words, which is priced; the captions are then spread over each line. Not needed when a transcriber on this machine hears the voice' };
export const VOICE_ASKED: OptionSpec = { flag: '--voice-asked', metavar: 'WORDS', help: 'the user\'s own words that asked for a narration, when the reference has none: only then may the video have a voice-over. Kept in the project (voice-asked.json) once template fill has it, and named in the delivery notes' };

const errorsIn = (problems: readonly Problem[]): Problem[] => problems.filter((p) => p.level === 'error');

/** A file of a described reference, or undefined when it is not there. */
const optionalJson = <T>(rt: Runtime, file: string): Promise<T | undefined> => rt.fs.readText(file).then((t) => JSON.parse(t) as T, () => undefined);

const readFill = async (rt: Runtime, typed: string): Promise<RetargetPlan> => {
  const fill = await readUserJson(rt, typed).catch((e: unknown) => {
    if (e instanceof SyntaxError) throw new VideoCommandError('The fill ' + typed + ' is not valid JSON (' + e.message + ').');
    throw e;
  });
  return fill as RetargetPlan;
};

/**
 * The problems of a fill as the plan step's repair loop reports them, and the budgets it was held to. With them, what
 * was not asked for is refused (template/speech-rules.ts, music/provenance.ts): a voice the reference gives no reason
 * for, and with the files at hand a sound without a record of where it came from and an on-camera line no clip says.
 */
const fillProblems = async (rt: Runtime, pkg: TemplatePackage, fill: RetargetPlan, dir: string | undefined, pace: number | undefined, tempo: number | undefined, voice: { speak?: boolean; asked?: string }): Promise<Problem[]> => {
  const checked = await checkFill(rt, pkg, fill, dir === undefined ? {} : { dir });
  if (errorsIn(checked).length) return checked;
  const asked = await voiceAskedOf(rt, voice.asked, dir);
  const refused = [
    ...voiceProblems(pkg.template.speech, voiceWanted(fill, { ...(voice.speak ? { speak: true } : {}) }), asked),
    ...(dir !== undefined && typeof fill.sound === 'string' ? await soundProblems(rt, dir, fill.sound, 'sound') : []),
    ...(dir !== undefined ? await dialogueFillProblems(rt, pkg, fill, dir, asked) : []),
  ];
  // The budgets are read only of a fill whose captions are a list of strings, which checkFill has made sure of.
  return [...checked, ...refused, ...budgetProblems(pkg, fill, paceBudgets(pkg, pace, tempo))];
};

/** What a fill with errors prints: its problems, and the text a model would be sent to correct them. */
const refused = (rt: Runtime, error: string, problems: Problem[]): number => {
  const errors = errorsIn(problems);
  printJson(rt, { ok: false, error, errors: errors.length, problems, repair: repairMessage(errors) });
  return 2;
};

/** What template save says of the reading it carried: the shots with an effect of its own, and those dropped whole. */
const readingEntry = (pkg: TemplatePackage): Record<string, unknown> => {
  const custom = pkg.template.shots.flatMap((s, k) => (s.effect ? ['shots[' + k + ']'] : []));
  return {
    shots: pkg.template.shots.filter((s) => s.elements).length,
    ...(custom.length ? { custom } : {}),
    ...(pkg.template.dropped?.length ? { dropped: pkg.template.dropped.map((d) => d.shot), closing: 'shots[' + (pkg.template.shots.length - 1) + ']' } : {}),
  };
};

const save = command(
  'a template from what describe wrote: template.json (the structure), slots.json (what may change, within which limits) and TEMPLATE.md (one screen)',
  {
    positionals: [{ name: 'reference-dir', help: 'what popost video describe wrote (measure.json, and text.json and transcript.json when they were read)' }],
    options: [
      { flag: '--out', required: true, metavar: 'DIR', help: 'the template directory to write' },
      { flag: '--name', required: true, help: 'the template\'s name' },
      { flag: '--label', help: 'where it came from, for people (never a file name of a private data set); default: the name' },
      { flag: '--fps', kind: 'number', help: 'target frame rate from 1 to 120; choose before filling (default: half a source rate above 40, otherwise rounded)' },
      { flag: '--max-shot', kind: 'number', help: 'cut a longer shot into parts of at most this many seconds (for clips a generator makes): a long animation between its movements, any other shot into equal parts' },
    ],
  },
  looping(async (args, rt) => {
    const ref = userPath(rt, args.req('reference-dir'));
    const out = userPath(rt, args.req('out'));
    const read = await optionalJson<Measure>(rt, rt.path.join(ref, 'measure.json'));
    if (!read) throw new VideoCommandError('No measure.json in ' + ref + '. Run: popost video describe <video> --out ' + ref);
    const maxShot = args.number('max-shot') ?? 0;
    const split = maxShot > 0 ? splitLongShots(read, maxShot) : { measure: read, added: 0 };
    const text = await optionalJson<TextTrack>(rt, rt.path.join(ref, 'text.json'));
    const transcript = await optionalJson<Transcript>(rt, rt.path.join(ref, 'transcript.json'));
    const inset = await optionalJson<Inset>(rt, rt.path.join(ref, INSET_FILE));
    const label = args.string('label');
    // The kind of the speech (describe wrote speech.json): the beats follow it, so it is confirmed before a template is saved.
    const speech = await speechIn(rt, ref);
    if (speech && !speech.confirmed) {
      const fix = 'Open the pictures of the phrases (popost video speech-kind show ' + args.req('reference-dir') + ') and record each kind: popost video speech-kind confirm ' + args.req('reference-dir') + ' --narration ... --on-camera ... --sung ... --fragments ... (or --all <kind>). Then save again.';
      printJson(rt, { ok: false, error: 'The kind of the reference\'s speech is not confirmed (' + SPEECH_FILE + ' in ' + ref + '); nothing was written. Whether its ' + speech.phrases.length + ' phrases are narration, said on camera or sung decides whether the re-make has a voice-over and which lines a person says in a clip.', errors: 1, problems: [{ level: 'error', at: SPEECH_FILE, message: 'The speech kind is unconfirmed.', fix }] });
      return 2;
    }
    // The reading of the sound (describe wrote sound.json): the template keeps what follows for the re-make's sound.
    const soundRead = await optionalJson<unknown>(rt, rt.path.join(ref, SOUND_FILE));
    // The reading of the frames, when it was written: held to the measurement first, and refused with its errors.
    const reading = await readingIn(rt, ref, read, text);
    const wrong = reading?.problems.filter((p) => p.level === 'error') ?? [];
    if (wrong.length) {
      printJson(rt, { ok: false, error: ELEMENTS_FILE + ' in ' + ref + ' has ' + wrong.length + ' error(s); nothing was written. Correct them (popost video elements check ' + args.req('reference-dir') + ') and save again.', errors: wrong.length, problems: wrong });
      return 2;
    }
    const r = await saveTemplate(rt, {
      measure: split.measure, ...(args.number('fps') !== undefined ? { fps: args.number('fps') } : {}), ...(text ? { text } : {}), ...(transcript ? { transcript } : {}), ...(inset ? { inset } : {}), name: args.req('name'), ...(label ? { label } : {}), outDir: out, referenceDir: ref,
      ...(reading ? { reading: { elements: reading.elements, dir: ref, measure: read } } : {}),
      unrecovered: await unrecoveredIn(rt, ref, reading?.elements ?? { shots: [] }),
      ...(speech ? { speech } : {}),
      ...(isSoundFile(soundRead) ? { sound: soundRead } : {}),
    });
    if (errorsIn(r.problems).length) return refused(rt, 'The reference cannot be saved until its required facts are resolved.', r.problems);
    const pkg = await loadTemplate(rt, out);
    const cap = pkg.slots.captions?.capacity;
    const errors = errorsIn(r.problems).length;
    printJson(rt, {
      ok: errors === 0, dir: out, files: [FILES.template, FILES.slots, FILES.card],
      shots: pkg.template.shots.length, beats: pkg.template.captions?.beats.length ?? 0, frames: pkg.template.frames, fps: pkg.template.canvas.fps,
      ...(split.added ? { cutsAdded: split.added, maxShot } : {}),
      ...(cap ? { lineHolds: { cjk: cap.cjk, latin: cap.latin, lines: cap.lines, measured: cap.measured } } : {}),
      ...(pkg.template.speech ? { speech: { ...pkg.template.speech, voiceOver: pkg.template.speech.kinds.includes('narration'), onCameraBeats: (pkg.template.captions?.beats ?? []).flatMap((b, i) => (b.speech === 'on-camera' ? [i] : [])) } } : {}),
      ...(pkg.template.sound ? { sound: { music: pkg.template.sound.music, ...(pkg.template.sound.style ? { style: pkg.template.sound.style } : {}), ambience: pkg.template.sound.ambience, effects: pkg.template.sound.effects.length, plan: pkg.template.sound.plan } } : {}),
      ...(reading ? { reading: readingEntry(pkg) } : { note: 'There is no ' + ELEMENTS_FILE + ' in ' + ref + ', so the template does not say what each shot holds. Open the pictures, write it (popost video elements questions ' + args.req('reference-dir') + ') and save again.' }),
      errors, problems: r.problems, next: 'popost video template show ' + out,
    });
    return errors ? 2 : 0;
  }),
);

const see = command(
  'what each shot of the reference shows, one sentence each, read from its frames by the model POPOST_LLM_* names (it must read pictures); written to <template-dir>/shots.txt, which plan gives to the model that writes the fill. An agent that looks itself uses popost video look',
  { positionals: [TEMPLATE], options: [{ flag: '--video', required: true, help: 'the reference video the template was saved from' }] },
  looping(async (args, rt) => {
    const dir = userPath(rt, args.req('template-dir'));
    const model = configuredModel(rt);
    const { template: t } = await loadTemplate(rt, dir);
    const starts = startsOf(t);
    const shots = t.shots.map((s, k) => ({ start: (starts[k] ?? 0) / t.canvas.fps, end: ((starts[k] ?? 0) + s.frames) / t.canvas.fps }));
    const r = await seeShots(rt, { video: userPath(rt, args.req('video')), shots, model });
    const file = rt.path.join(dir, SHOTS_FILE);
    await rt.fs.writeFile(file, r.notes.join('\n') + '\n');
    const errors = errorsIn(r.problems).length;
    printJson(rt, {
      ok: errors === 0, model: model.name, file, shots: shots.length, read: r.notes.filter(Boolean).length,
      notes: r.notes.map((note, k) => ({ at: 'shots[' + k + ']', note })), requests: r.requests, inputTokens: r.usage.input, outputTokens: r.usage.output,
      errors, problems: r.problems,
    });
    return errors ? 2 : 0;
  }),
);

const show = command(
  'TEMPLATE.md and the slots with their limits: everything needed to write a fill',
  { positionals: [TEMPLATE] },
  looping(async (args, rt) => {
    const dir = userPath(rt, args.req('template-dir'));
    const { template: t, slots } = await loadTemplate(rt, dir);
    const shotsFile = rt.path.join(dir, SHOTS_FILE);
    const notes = await rt.fs.readText(shotsFile).then((x) => x.split('\n').map((l) => l.trim()), () => undefined);
    // The reading of the frames per shot, as template.json keeps it, a picture's path from the working directory.
    const read = t.shots.flatMap((s, k) => (s.elements || s.effect ? [{
      at: 'shots[' + k + ']', ...s.elements,
      ...(s.effect ? { effect: { ...s.effect, ...(s.effect.picture ? { picture: rt.path.relative(rt.cwd, rt.path.resolve(dir, s.effect.picture)) } : {}) } } : {}),
    }] : []));
    printJson(rt, {
      ok: true, dir, name: t.name, source: t.source, canvas: t.canvas, frames: t.frames, seconds: Number((t.frames / t.canvas.fps).toFixed(2)),
      card: await rt.fs.readText(rt.path.join(dir, FILES.card)), slots,
      ...(notes ? { shotNotes: slots.shots.map((s, k) => ({ at: s.at, note: notes[k] ?? '' })) } : {}),
      ...(read.length ? { shotElements: read } : {}), ...(t.dropped?.length ? { dropped: t.dropped } : {}),
      // What was not recovered of the reference: the delivery notes say of each what was assumed instead.
      ...(t.unrecovered?.length ? { notRecovered: t.unrecovered } : {}),
      next: 'write fill.json, then: popost video template check ' + dir + ' --fill fill.json (template fill looks at its files once they are in the project)',
    });
  }),
);

const check = command(
  'the problems of a fill, each with its place, its limit and one fix; files are looked at only with --assets, and when that directory holds a video.json (the project), its captions are held to the template\'s size',
  { positionals: [TEMPLATE], options: [FILL, ASSETS, PACE, { ...FIT_TEMPO, help: 'with --pace: the most a line will be sped up to fit its beat (template fill --fit-tempo); every budget grows by it' }, VOICE_ASKED] },
  looping(async (args, rt) => {
    const pkg = await loadTemplate(rt, userPath(rt, args.req('template-dir')));
    const assets = args.string('assets');
    const dir = assets === undefined ? undefined : userPath(rt, assets);
    // A project (after template fill and hand edits): what video.json changed against the template's measurements.
    const projectFile = dir === undefined ? undefined : rt.path.join(dir, 'video.json');
    // One that is not JSON is left to popost video check, which says what is wrong with it.
    const project = projectFile === undefined ? undefined : await optionalJson<Project>(rt, projectFile).catch(() => undefined);
    // The project against the template's reading of the frames: an effect drawn by a preset, the layout changed, the platform's words.
    const reading = project && dir !== undefined ? projectReadingProblems(readingOfTemplate(pkg, (p) => rt.path.relative(rt.cwd, rt.path.resolve(pkg.dir ?? '', p))), project, await projectSceneSources(rt, dir, project)) : [];
    const asked = args.string('voice-asked');
    const fromFill = await fillProblems(rt, pkg, await readFill(rt, args.req('fill')), dir, args.number('pace'), fitTempoOf(args), { ...(asked ? { asked } : {}) });
    // A project warning that says what the fill's warning already says, in the same or other words, is left out (the fill's place is kept).
    const problems = [...fromFill, ...(project ? captionSizeProblems(pkg, project) : []), ...notSaidBy(fromFill, reading)];
    const errors = errorsIn(problems);
    if (errors.length) return refused(rt, 'The fill has ' + errors.length + ' error(s). Correct them and check it again.', problems);
    printJson(rt, { ok: true, errors: 0, problems, filesChecked: assets !== undefined, ...(project ? { projectChecked: projectFile } : {}), ...(assets === undefined ? { note: 'The files were not looked at: give --assets <dir>.' } : {}) });
  }),
);

const fill = command(
  'the project of a fill: video.json, reference.measure.json and reference.facts.json (what the checks compare the project with) in --out, the voice too with --speak. Files the fill names are read from --assets (and copied in) or, without it, from --out itself, so it can run again and again in a project you are building up without changing the files you put there',
  {
    positionals: [TEMPLATE],
    options: [
      FILL,
      { flag: '--out', required: true, metavar: 'DIR', help: 'the project directory' },
      ASSETS,
      { flag: '--speak', kind: 'flag', help: 'speak the captions in the fill\'s voice and re-flow every beat to its spoken line; a popost.ai voice is priced first (without --confirm the price is printed with exit code 3)' },
      { flag: '--keep-length', kind: 'flag', help: 'with --speak: a beat keeps its reference length when its line is shorter (a take of the narration is then cut wherever the reference waits longer than the voice); without it the picture follows the voice' },
      { flag: '--keep-pauses', kind: 'flag', help: 'with --speak: retain long silent reference holds between phrases; otherwise the take runs continuously' },
      FIT_TEMPO,
      PACE,
      VOICE_ASKED,
      { flag: '--length-seconds', kind: 'number', metavar: 'N', help: 'only when the user asked for a video of another length than the reference: that length in seconds, with --length-asked; kept in the project, and check, preflight and render hold the video to it instead of the reference\'s length' },
      { flag: '--length-asked', metavar: 'WORDS', help: 'the user\'s own words that asked for that length' },
      NO_WORD_TIMES,
      ...CREDIT_OPTIONS,
    ],
  },
  looping(async (args, rt) => {
    const pkg = await loadTemplate(rt, userPath(rt, args.req('template-dir')));
    const asWritten = await readFill(rt, args.req('fill'));
    const outDir = userPath(rt, args.req('out'));
    const lengthAsked = lengthAskedOf(args.number('length-seconds'), args.string('length-asked'));
    if (lengthAsked.error) throw new VideoCommandError(lengthAsked.error);
    // A shot that puts a living thing on a designed ground is made the way the user chose (template/routes-record.ts).
    const decided = await holdRoutes(rt, outDir, pkg.template, { project: args.req('out'), template: args.req('template-dir') });
    const assets = args.string('assets');
    const assetsDir = assets === undefined ? undefined : userPath(rt, assets);
    const speak = args.flag('speak');
    const fitTempo = fitTempoOf(args);
    if (fitTempo && !speak) throw new VideoCommandError('--fit-tempo changes the tempo of the spoken lines: give --speak too.');
    // The user's words that asked for a narration: given now, or kept in the project by an earlier fill.
    const voiceAsked = await voiceAskedOf(rt, args.string('voice-asked'), outDir);
    // The replication record is read before the voice is priced too: a fill it refuses costs no price round trip.
    const nativeAudio = await generatedNarrationProblems(rt, asWritten, assetsDir ?? outDir, { project: outDir, speak, voiceAsked }, pkg);
    if (nativeAudio.length) return refused(rt, 'Generated footage keeps its native soundtrack; separate TTS was not requested.', nativeAudio);
    // The narration of the spans that are not AI clips speaks with the voice of the clips ("voice": "speaker:<id>").
    const voiced = await narrationPlan(rt, assetsDir ?? outDir, asWritten, speak);
    if (voiced.problems.length) return refused(rt, 'The narration would not speak with the voice of the AI clips; nothing was written.', voiced.problems);
    const plan = voiced.plan;
    const before = [
      ...routeFillProblems(decided.routes, decided.chosen, plan.shots),
      ...await fillProblems(rt, pkg, plan, assetsDir ?? outDir, args.number('pace'), fitTempo, { speak, ...(voiceAsked ? { asked: voiceAsked } : {}) }),
      ...await fillReplicationProblems(rt, pkg.dir, assetsDir ?? outDir, { speak, sound: plan.sound, beds: plan.beds, projectDir: outDir }),
    ];
    if (errorsIn(before).length) return refused(rt, 'The fill has ' + errorsIn(before).length + ' error(s); nothing was written. Correct them and run it again.', before);
    // The lines a popost.ai voice speaks are priced before anything is written: without --confirm the price is all there is.
    const dialogue = speak ? await dialogueOf(rt, pkg, plan, assetsDir ?? outDir, voiceAsked) : [];
    // A popost.ai voice speaks only the voice and the lines the user confirmed among the inputs (inputs/record.ts).
    if (speak && speaksHosted(rt, plan.voice)) await holdVoice(rt, outDir, args.req('out'), args.flag('confirm'), { ...(asWritten.voice ? { voice: asWritten.voice } : {}), lines: spokenLinesOf(plan, dialogue) });
    const cost = speak ? await spokenCost(rt, plan, dialogue, { noWordTimes: args.flag('no-word-times') }) : undefined;
    const wallet = cost ? await walletFor(rt, args, cost.items) : undefined;
    const r = await fillPackage(rt, pkg, { fill: plan, outDir, speak, ...(args.flag('keep-length') ? { hold: true } : {}), ...(args.flag('keep-pauses') ? { keepPauses: true } : {}), ...(fitTempo ? { fitTempo } : {}), ...(assetsDir ? { assetsDir } : {}), ...(wallet ? { wallet } : {}), ...(cost?.hear === false ? { hear: false } : {}), ...(voiceAsked ? { voiceAsked } : {}) });
    if (!r.project) return refused(rt, 'The fill has ' + errorsIn(r.problems).length + ' error(s); nothing was written. Correct them and run it again.', r.problems);
    const wantsVoice = voiceWanted(plan, { speak }).length > 0;
    const askedFor = voiceAsked && wantsVoice && pkg.template.speech && !pkg.template.speech.kinds.includes('narration') ? voiceAsked : undefined;
    if (askedFor) await recordVoiceAsked(rt, outDir, askedFor);
    if (lengthAsked.length) await recordLengthAsked(rt, outDir, lengthAsked.length);
    // A reference shot read as a layer move, filled with a generated clip (a file with a materials receipt): a warning.
    const footage = plan.shots.map((s) => ('footage' in s && typeof s.footage === 'string' ? s.footage : undefined));
    const generated = new Set<string>();
    for (const f of new Set(footage)) if (f && await rt.fs.stat(materialReceiptFile(rt.path.resolve(assetsDir ?? outDir, f)))) generated.add(f);
    const layerMoves = layerMoveFillProblems(pkg.template.shots.map((s) => s.elements), footage, (f) => generated.has(f));
    // A fill writes video.json anew: the effects sfx place laid before are placed again, as they were asked for, on the
    // new timing. A placement that fails now leaves the fill as it is and says so.
    const again = await placedOptions(rt, outDir);
    const effects = again ? await placeEffects(rt, outDir, again).then(
      (e) => ({ placed: typeof e.placed === 'number' ? e.placed : 0, ...(typeof e.why === 'string' ? { why: e.why } : {}) }),
      (e: unknown) => ({ placed: 0, why: 'the effects placed before could not be placed again: ' + (e instanceof Error ? e.message : String(e)) + ' Run popost video sfx place ' + outDir + '.' }),
    ) : undefined;
    const written = ['video.json', STRUCTURE_FILE, FACTS_FILE, ...(await rt.fs.stat(rt.path.join(outDir, RETIMING_FILE)) ? [RETIMING_FILE] : []), ...(r.spoken ? [VOICE_FILE, WORDS_FILE, 'assets/voice/'] : []), ...(askedFor ? ['voice-asked.json'] : [])];
    printJson(rt, {
      ok: true, dir: outDir, project: rt.path.join(outDir, 'video.json'), written,
      segments: r.project.segments.length, tracks: r.project.tracks.length, frames: r.project.segments.reduce((n, s, k) => n + (s.frames ?? r.lengths?.[k] ?? 0), 0),
      ...(r.spoken ? { spoken: r.spoken } : {}), problems: [...r.problems, ...layerMoves],
      notes: [...r.notes, ...(r.spoken ? voiced.notes : []), ...(r.spoken && cost?.note ? [cost.note] : []), ...(askedFor ? ['The reference has no narration; the voice-over is there because the user asked for it ("' + askedFor + '"). Say so in the delivery notes.'] : [])],
      chargedCredits: wallet?.spent ?? 0,
      ...(effects ? { effects: { ...effects, note: 'The sound effects placed before (popost video sfx place) were placed again on this fill.' } } : {}),
      // A project that never had effects placed gets none from a fill: the reference's effects ask for them.
      next: (!effects && pkg.template.sound && pkg.template.sound.sfx !== 'no' ? 'popost video sfx place ' + outDir + ' (' + (pkg.template.sound.sfx === 'yes' ? 'the reference has sound effects' : 'nobody listened to the reference\'s effects, so the re-make sounds its own transitions and cues: do not skip it') + '; later fills keep them), then ' : '') + 'popost video check ' + outDir + ' --layout',
    });
  }),
  (args) => args.string('out'),
  captionTitle('fill'),
);

const test = command(
  'swap tests: the template filled several ways (generated fills of colours and lines of three lengths without --fills), each checked, rendered small, measured and scored against the template\'s structure; writes evidence.json',
  {
    positionals: [TEMPLATE],
    options: [
      { flag: '--fills', metavar: 'FILE', help: 'a JSON list of { "name", "fill", "assetsDir"? }' },
      { flag: '--work', metavar: 'DIR', help: 'where each fill\'s project and render go (default: template-test/<name> in the work directory)' },
      { flag: '--scale', kind: 'number', help: 'render scale (default: the longer side about 320 pixels)' },
    ],
  },
  looping(async (args, rt) => {
    const dir = userPath(rt, args.req('template-dir'));
    const pkg = await loadTemplate(rt, dir);
    const fillsFile = args.string('fills');
    const fills = fillsFile ? ((await readUserJson(rt, fillsFile)) as SwapFill[]) : generatedFills(pkg);
    if (!Array.isArray(fills)) throw new VideoCommandError('The fills ' + fillsFile + ' are not a list: write a JSON list of { "name", "fill", "assetsDir"? }.');
    const given = args.string('work');
    const work = given ? userPath(rt, given) : rt.path.join(workDir(rt), 'template-test', pkg.template.name.replace(/[^\w.-]+/g, '-'));
    const scale = args.number('scale');
    const e = await swapTest(rt, {
      templateDir: dir, fills, workDir: work,
      ...(scale === undefined ? {} : { scale }),
      // A fill takes a while: a person watching sees which one, on stderr; stdout keeps the one JSON document.
      onFill: (name, done, total) => rt.stderr('fill ' + name + ' (' + done + '/' + total + ')\n'),
    });
    printJson(rt, {
      ok: true, evidence: rt.path.join(dir, FILES.evidence), work,
      passed: e.fills.filter((f) => f.passed).length, fills: e.fills.length, seconds: e.seconds, best: e.best, margin: e.margin,
      results: e.fills.map((f) => ({ name: f.name, passed: f.passed, stage: f.stage, ...(f.scores ? { structure: f.scores.structure, transitions: f.scores.transitions } : {}), seconds: f.seconds, reason: f.reason })),
    });
  }),
);

export const templateCommands: Commands = { save, see, show, check, fill, test };

