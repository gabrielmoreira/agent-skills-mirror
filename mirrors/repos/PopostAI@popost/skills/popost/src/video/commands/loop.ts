import { assertSeparateAudio, nativeBeats } from '../native-audio';
import { generatedNarrationProblems } from '../template/fill';
import { narrationPlan } from '../voice/narration';
/**
 * `popost video` commands that turn a reference into a new video: plan (a fill for a template, by a model or by the
 * agent itself with --dry), materials (clips and pictures from prompts), retarget (a plan on a described reference),
 * readback (a render read back against its project), look (pictures to open), and the groups template and eval. Each
 * prints one JSON document; problems a caller can fix come back with exit code 2.
 */
import { holdVoice } from '../inputs/record';
import type { ParsedArgs, PositionalSpec } from '../../args';
import { isFile, printJson } from '../../core/util';
import type { Runtime } from '../../runtime';
import { readUserText } from '../../workflow/io';
import { buildPage } from '../compile/index';
import { readback } from '../eval/readback';
import { runReadback } from '../eval/readback-run';
import { contrastByShot } from '../eval/contrast';
import { lookAt, secondMoments, shotMoments, unitMoments, type LookMoment, type LookPicture } from '../look/index';
import { sheetsLike } from '../look/like';
import { probe } from '../media/ffmpeg';
import { measureCached as measureVideo } from '../measure/cache';
import { askFill, DEFAULT_ATTEMPTS, paceBudgets } from '../plan/ask';
import { listMaterials } from '../plan/materials';
import { envModel, type Model } from '../plan/model';
import { planMessages, planRules } from '../plan/prompt';
import { pictureUrl } from '../scene/pictures';
import { roughTokens } from '../describe/index';
import { reflowMeasure, retarget, type RetargetPlan } from '../retarget/index';
import { speakRetarget, spokenCost, spokenLinesOf, VOICE_FILE, WORDS_FILE } from '../retarget/speak';
import { clipFacts } from '../retarget/clips';
import { writtenProject } from '../retarget/speech-lengths';
import { transcriptionPrice } from '../speech/hosted';
import { commandTranscriber, hearsFree, NO_TRANSCRIBER, transcriberKind } from '../speech/index';
import { keptFor } from '../eval/readback-run';
import { deliveryFor, draftFix, draftOf, draftWhy, recordLook, unseenOf, type Delivery } from '../render/record';
import { speechGate, type SpeechGate } from '../sound/speech-gate';
import { soundlessFilmProblems } from '../project/check-soundless';
import { runSoundtrackCheck, scriptOfBuilt } from '../sound/soundtrack-run';
import type { Transcript } from '../speech/types';
import { jsonText, loadTemplate } from '../template/save';
import { FILES, SHOTS_FILE } from '../template/types';
import { commandTextReader } from '../text/index';
import type { TextTrack } from '../text/types';
import type { Measure, Problem } from '../types';
import { commandSpeaker, speaksHosted } from '../voice/index';
import { BUDGET_SLACK, measureVoicePace, pacePrice, scriptOfLanguage } from '../voice/pace';
import type { Wallet } from '../wallet';
import { CREDIT_OPTIONS, walletFor } from './credits';
import { workDir } from '../work';
import { evalCommands } from './eval';
import { FIT_TEMPO, fitTempoOf, looping } from './loop-shared';
import { briefOf } from './make';
import { materials } from './materials';
import { briefTitle, captionTitle, command, userPath, VideoCommandError, type Commands } from './shared';
import { NO_WORD_TIMES, templateCommands, VOICE_ASKED } from './template';
import { speechIn } from './speech-kind';
import { factsOfSpeech, kindRanges } from '../describe/speech-kind';
import { soundProblems } from '../music/provenance';
import { recordVoiceAsked, voiceAskedOf, voiceProblems, voiceWanted } from '../template/speech-rules';
import { sourceBeats } from '../template/structure';

const TEMPLATE: PositionalSpec = { name: 'template-dir', help: 'a directory written by template save' };
const TTS_HINT = 'connect a popost.ai account with popost auth login (recommended: popost: voices need no local tool; they are priced first and charged only with --confirm --max-credits N), or set POPOST_TTS_CMD to a speaker of your own (skills/popost/tools/video/ has examples)';
const OCR_HINT = 'set POPOST_OCR_CMD to a text reader of your own: a command called as <command> <list.json> <out.json> (references/video-tools.md)';

const errorsIn = (problems: readonly Problem[]): number => problems.filter((p) => p.level === 'error').length;
const optionalJson = <T>(rt: Runtime, file: string): Promise<T | undefined> => rt.fs.readText(file).then((t) => JSON.parse(t) as T, () => undefined);

/** What a shot of a fill can be, for whoever writes one by hand. */
const shotForms = (generate: boolean): Record<string, unknown> => ({
  footage: { footage: 'assets/clip.mp4', in: 0, speed: 1, fit: 'cover' },
  picture: { picture: 'assets/picture.webp', zoom: 0.04, fit: 'cover' },
  color: { color: '#101014' },
  card: { card: { title: 'a few words', lines: ['a line'] } },
  scene: { scene: 'scenes/shot-01.html', slots: { title: 'new words' }, note: 'an HTML page in the project that draws the whole shot (references/video-scenes.md); every shot takes one' },
  ...(generate ? { generate: { generate: 'what the clip shows, in English', note: 'the clip is made from these words (materials); with --product, @image1 is the product' } } : {}),
});

const planModel = (rt: Runtime): Model => {
  let model: Model | undefined;
  try {
    model = envModel(rt);
  } catch (error) {
    throw new VideoCommandError(error instanceof Error ? error.message : String(error));
  }
  if (!model) throw new VideoCommandError('No model is configured. Set POPOST_LLM_URL (an OpenAI-compatible base URL), POPOST_LLM_MODEL and POPOST_LLM_KEY, or use --dry to get everything needed to write the fill yourself.');
  return model;
};

/** The notes on what each shot of the source showed: --shots, else what template see wrote beside the template. */
const shotNotesOf = async (rt: Runtime, dir: string, given: string | undefined): Promise<string[] | undefined> => {
  const beside = rt.path.join(dir, SHOTS_FILE);
  const text = given !== undefined ? await readUserText(rt, given) : (await isFile(rt, beside)) ? await rt.fs.readText(beside) : undefined;
  return text?.split('\n').map((l) => l.trim()).filter(Boolean);
};

/**
 * --voice without --pace: the voice is timed once, and the pace kept in the work directory. Timing a popost.ai voice
 * speaks a few sample lines: priced first, paid only with --confirm --max-credits N.
 */
const voicePace = async (rt: Runtime, args: ParsedArgs, o: { voice?: string; speed?: number; pace?: number; language?: string; brief: string }): Promise<{ pace?: number; paceFile?: string; wallet?: Wallet }> => {
  if (o.pace !== undefined || !o.voice) return o.pace === undefined ? {} : { pace: o.pace };
  const paceFile = rt.path.join(workDir(rt), 'voice-pace.json');
  const timing = { voice: o.voice, ...(o.speed ? { speed: o.speed } : {}), script: scriptOfLanguage(o.language, o.brief), cacheFile: paceFile };
  const wallet = speaksHosted(rt, o.voice) ? await walletFor(rt, args, await pacePrice(rt, timing)) : undefined;
  const speaker = commandSpeaker(rt, wallet);
  if (!speaker) throw new VideoCommandError('--voice times the voice by speaking a sentence, which needs a speaker: ' + TTS_HINT + ', or give --pace <characters a second>.');
  const pace = await measureVoicePace(rt, { speaker, ...timing });
  return { pace, paceFile, ...(wallet ? { wallet } : {}) };
};

const plan = command(
  'a model writes the fill of a template from a brief; the answer is checked with the template\'s rules and sent back with its problems until it passes (POPOST_LLM_*). --dry calls no model and prints everything needed to write the fill yourself: the slots and their limits, the budgets, the rules, the materials and the request',
  {
    positionals: [TEMPLATE],
    options: [
      { flag: '--brief', required: true, help: 'what the new video is about: the text, or a file that holds it' },
      { flag: '--assets', metavar: 'DIR', help: 'the materials: footage and pictures, with a note on each in materials.json' },
      { flag: '--out', default: 'fill.json', metavar: 'FILE', help: 'the fill to write; <fill>.attempts.json and <fill>.requests.json go beside it' },
      { flag: '--attempts', kind: 'int', default: DEFAULT_ATTEMPTS, help: 'answers allowed until the fill passes' },
      { flag: '--language', help: 'the language of the captions, as a word a model understands, such as Chinese (default: the brief\'s)' },
      { flag: '--dry', kind: 'flag', help: 'call no model: print the slots, limits, budgets, rules, materials and the request as JSON' },
      { flag: '--generate', kind: 'flag', help: 'a shot may be {"generate": "what the clip shows"}: the clips to make go to <fill>.requests.json for materials' },
      { flag: '--max-seconds', kind: 'number', default: 5, help: 'the longest clip the generator makes' },
      { flag: '--product', help: 'pictures in --assets sent with every generated clip as @image1, @image2 …, separated by commas' },
      { flag: '--shots', metavar: 'FILE', help: 'one line per shot saying what the source showed (default: shots.txt beside the template)' },
      { flag: '--voice', help: 'the voice that will speak the lines, such as popost:default-female: timed once (a popost.ai voice is priced first: without --confirm the price is printed with exit code 3), every line gets the most characters it can say in its beat, and the fill names it' },
      { flag: '--speed', kind: 'number', help: 'the speed of that voice (1 is normal)' },
      VOICE_ASKED,
      { flag: '--pace', kind: 'number', help: 'characters a second of the voice, instead of timing it' },
      ...CREDIT_OPTIONS,
      { ...FIT_TEMPO, help: 'the most a line may be sped up to fit its beat (template fill --fit-tempo, 1.12 is hardly heard): every budget grows by it' },
    ],
  },
  looping(async (args, rt) => {
    const dir = userPath(rt, args.req('template-dir'));
    const brief = await briefOf(rt, args.req('brief'));
    const pkg = await loadTemplate(rt, dir);
    const card = await rt.fs.readText(rt.path.join(dir, FILES.card));
    const assets = args.string('assets');
    const assetsDir = assets === undefined ? undefined : userPath(rt, assets);
    const materials = assetsDir ? await listMaterials(rt, assetsDir) : [];
    const language = args.string('language');
    const product = args.string('product');
    const maxSeconds = args.number('max-seconds') ?? 5;
    const generate = args.flag('generate') ? { minSeconds: Math.min(5, maxSeconds), maxSeconds, ...(product ? { images: product.split(',').map((p) => p.trim()) } : {}) } : undefined;
    const shotNotes = await shotNotesOf(rt, dir, args.string('shots'));
    const voice = args.string('voice');
    const speed = args.number('speed');
    const pace = args.number('pace');
    // A voice the reference gives no reason for is refused before it is timed (timing a popost.ai voice is paid).
    if (voice && generate) throw new VideoCommandError('AI-generated video uses native speech; plan without --voice. Uploaded timbre is a native voice reference.');
    if (voice) await assertSeparateAudio(rt, assetsDir);
    const noVoice = voiceProblems(pkg.template.speech, voice ? ['--voice'] : [], await voiceAskedOf(rt, args.string('voice-asked'), assetsDir));
    if (noVoice.length) {
      printJson(rt, { ok: false, error: noVoice[0]?.message + ' ' + noVoice[0]?.fix, errors: noVoice.length, problems: noVoice });
      return 2;
    }
    const timed = await voicePace(rt, args, { brief, ...(voice ? { voice } : {}), ...(speed ? { speed } : {}), ...(pace === undefined ? {} : { pace }), ...(language ? { language } : {}) });
    const tempo = fitTempoOf(args);
    const budgets = paceBudgets(pkg, timed.pace, tempo);
    const prompt = { card, slots: pkg.slots, brief, materials, ...(language ? { language } : {}), ...(generate ? { generate: { product: product !== undefined } } : {}), ...(shotNotes ? { shotNotes } : {}), ...(budgets ? { budgets: budgets.max } : {}) };
    const fillCommand = 'popost video template fill ' + dir + ' --fill <fill.json> --out <project-dir>' + (assetsDir ? ' --assets ' + assetsDir : '');
    if (args.flag('dry')) {
      // The agent writes this fill itself, and template fill --speak reads the voice from it: the rules say to put it in.
      const own = { ...prompt, ...(voice ? { voice: { name: voice, ...(speed ? { speed } : {}) } } : {}) };
      const messages = planMessages(own);
      const lines = pkg.slots.captions?.lines ?? [];
      printJson(rt, {
        ok: true, dry: true, template: dir, brief, ...(language ? { language } : {}),
        answer: { shots: pkg.slots.shots.length, captions: lines.length, ...(voice ? { voice } : {}), ...(voice && speed ? { speed } : {}) },
        slots: pkg.slots,
        ...(budgets ? { budgets: { pace: budgets.pace, ...(budgets.tempo ? { tempo: budgets.tempo } : {}), slack: BUDGET_SLACK, lines: budgets.max.map((max, i) => ({ at: 'captions[' + i + ']', seconds: lines[i]?.seconds, max })) } } : {}),
        rules: planRules(own), forms: shotForms(generate !== undefined), materials,
        ...(shotNotes ? { shotNotes: shotNotes.map((note, k) => ({ at: 'shots[' + k + ']', note })) } : {}),
        ...(generate ? { generate } : {}), ...(timed.paceFile ? { paceFile: timed.paceFile } : {}), chargedCredits: timed.wallet?.spent ?? 0,
        messages, tokens: messages.reduce((n, m) => n + roughTokens(m.content), 0),
        next: 'write the fill, then check and build it: ' + fillCommand + (budgets ? ' --pace ' + budgets.pace : '') + (voice ? ' --speak' : '') + (tempo ? ' --fit-tempo ' + tempo : ''),
      });
      return;
    }
    const model = planModel(rt);
    const out = userPath(rt, args.string('out') ?? 'fill.json');
    const stem = out.replace(/\.json$/, '');
    // The model that writes the fill sees the product's pictures too.
    const productPictures = generate?.images && assetsDir ? await Promise.all(generate.images.map((p) => pictureUrl(rt, rt.path.join(assetsDir, p), 512))) : undefined;
    const r = await askFill(rt, {
      pkg, card, brief, model, materials, ...(assetsDir ? { assetsDir } : {}), attempts: args.number('attempts') ?? DEFAULT_ATTEMPTS, ...(language ? { language } : {}),
      ...(generate ? { generate } : {}), ...(shotNotes ? { shotNotes } : {}), ...(budgets ? { budgets } : {}), ...(productPictures ? { productPictures } : {}),
    });
    const attemptsFile = stem + '.attempts.json';
    await rt.fs.writeFile(attemptsFile, jsonText({ model: r.model, first: r.first, passed: r.fill !== undefined, attempts: r.attempts }));
    const attempts = r.attempts.map((t, i) => ({ attempt: i + 1, errors: errorsIn(t.problems), seconds: Number((t.ms / 1000).toFixed(1)), ...(t.usage ? { inputTokens: t.usage.input, outputTokens: t.usage.output } : {}), problems: t.problems }));
    if (!r.fill) {
      printJson(rt, { ok: false, error: 'No fill passed in ' + r.attempts.length + ' attempts (' + r.model + '). What each answer got wrong is in ' + attemptsFile + '.', model: r.model, attemptsFile, attempts });
      return 2;
    }
    // The voice and its speed are the caller's choice, not the model's: they go into the fill as given.
    const fill: RetargetPlan = { ...r.fill, ...(voice ? { voice } : {}), ...(speed ? { speed } : {}) };
    await rt.fs.writeFile(out, jsonText(fill));
    const requestsFile = stem + '.requests.json';
    if (r.requests?.length) await rt.fs.writeFile(requestsFile, jsonText(r.requests));
    printJson(rt, {
      ok: true, model: r.model, fill: out, attemptsFile, first: r.first, attempts, ...(timed.pace ? { pace: timed.pace } : {}), ...(timed.paceFile ? { paceFile: timed.paceFile } : {}), chargedCredits: timed.wallet?.spent ?? 0,
      ...(r.requests?.length ? { requests: { file: requestsFile, clips: r.requests.length, seconds: r.requests.reduce((n, q) => n + (q.seconds ?? 0), 0), next: 'make them first: popost video materials ' + requestsFile + ' --out ' + (assetsDir ?? '<project-dir>') } } : {}),
      next: fillCommand.replace('<fill.json>', out) + ' --speak' + (tempo ? ' --fit-tempo ' + tempo : ''),
    });
  }),
  (args) => args.string('assets'),
  briefTitle('brief'),
);

const retargetCommand = command(
  'a new project on the structure of a described reference. The plan has no times: "shots" (what fills each shot) and "captions" (a line per beat), by position. --speak has the lines spoken (a popost.ai voice is priced first: without --confirm the price is printed with exit code 3), re-flows the timing to them and writes the words of the voice',
  {
    positionals: [{ name: 'reference-dir', help: 'what popost video describe wrote' }],
    options: [
      { flag: '--plan', required: true, metavar: 'FILE', help: 'the plan: {"shots": [...], "captions": [...]}' },
      { flag: '--out', required: true, metavar: 'DIR', help: 'the project directory to write' },
      { flag: '--speak', kind: 'flag', help: 'speak the captions and re-flow the timing to them' },
      VOICE_ASKED,
      { flag: '--keep-length', kind: 'flag', help: 'with --speak: a beat keeps its reference length when its line is shorter (a take of the narration is then cut wherever the reference waits longer than the voice); without it the picture follows the voice' },
      { flag: '--fps', kind: 'number', help: 'target frame rate from 1 to 120, chosen before retiming' },
      { flag: '--keep-pauses', kind: 'flag', help: 'with --speak: preserve long silent reference holds between phrases' },
      FIT_TEMPO,
      { flag: '--language', help: 'what the voice speaks, such as zh, for the transcriber that times its words when the voice gives no word times' },
      NO_WORD_TIMES,
      ...CREDIT_OPTIONS,
    ],
  },
  async (args, rt) => {
    const fitTempo = fitTempoOf(args);
    if (fitTempo && !args.flag('speak')) throw new VideoCommandError('--fit-tempo changes the tempo of the spoken lines: give --speak too.');
    const ref = userPath(rt, args.req('reference-dir'));
    const outDir = userPath(rt, args.req('out'));
    const measure = await optionalJson<Measure>(rt, rt.path.join(ref, 'measure.json'));
    if (!measure) throw new VideoCommandError('No measure.json in ' + ref + '. Run: popost video describe <video> --out ' + ref);
    const text = await optionalJson<TextTrack>(rt, rt.path.join(ref, 'text.json'));
    const transcript = await optionalJson<Transcript>(rt, rt.path.join(ref, 'transcript.json'));
    const planFile = userPath(rt, args.req('plan'));
    const written = await optionalJson<RetargetPlan>(rt, planFile);
    if (!written) throw new VideoCommandError('The plan file ' + planFile + ' could not be read as JSON.');
    // The kind of the reference's speech (speech.json): confirmed before its beats are used, and what was not asked for is refused.
    const speech = await speechIn(rt, ref);
    if (speech && !speech.confirmed) throw new VideoCommandError('The kind of the reference\'s speech is not confirmed. Run popost video speech-kind show ' + args.req('reference-dir') + ', then popost video speech-kind confirm, and run this again.');
    const kinds = kindRanges(speech);
    const sourceDialogue = kinds ? sourceBeats(measure, text, transcript, kinds).beats.flatMap((b, i) => (b.speech === 'on-camera' ? [i] : [])) : [];
    // The narration of the spans that are not AI clips speaks with the voice of the clips ("voice": "speaker:<id>").
    const voiced = await narrationPlan(rt, outDir, written, args.flag('speak'));
    const given = voiced.plan;
    const native = await nativeBeats(rt, outDir, given, measure.shots.map(s => s.start), measure.source.frames, sourceBeats(measure, text, transcript, kinds).beats);
    const dialogue = [...new Set([...sourceDialogue, ...native])];
    // The clips' own frame rates ("in": "continue") and what the speaking clips say (retarget/clips.ts).
    const clips = await clipFacts(rt, outDir, given);
    const reference = { measure, ...(args.number('fps') !== undefined ? { fps: args.number('fps') } : {}), ...(text ? { text } : {}), ...(transcript ? { transcript } : {}), ...(kinds ? { kinds } : {}), ...(dialogue.length ? { dialogue } : {}), ...clips };
    const first = retarget({ ...reference, plan: given });
    const askedVoice = await voiceAskedOf(rt, args.string('voice-asked'), outDir);
    const refusedSound = [
      ...await generatedNarrationProblems(rt, given, outDir, { speak: args.flag('speak'), nativeSkipped: native }),
      ...voiced.problems,
      ...voiceProblems(speech ? factsOfSpeech(speech) : undefined, voiceWanted(given, { speak: args.flag('speak') }), askedVoice),
      ...(typeof given.sound === 'string' ? await soundProblems(rt, outDir, given.sound, 'sound') : []),
    ];
    if (!first.project || refusedSound.length) {
      const problems = [...first.problems, ...refusedSound];
      printJson(rt, { ok: false, error: 'The plan has ' + errorsIn(problems) + ' error(s); nothing was written.', problems, notes: first.notes });
      return 2;
    }
    // The lines a popost.ai voice speaks are priced before anything is written: without --confirm the price is all there is.
    if (args.flag('speak') && speaksHosted(rt, given.voice)) await holdVoice(rt, outDir, args.req('out'), args.flag('confirm'), { ...(written.voice ? { voice: written.voice } : {}), lines: spokenLinesOf(given, dialogue) });
    const cost = args.flag('speak') ? await spokenCost(rt, given, dialogue, { noWordTimes: args.flag('no-word-times') }) : undefined;
    const wallet = cost ? await walletFor(rt, args, cost.items) : undefined;
    await rt.fs.mkdir(outDir);
    if (askedVoice && speech && !factsOfSpeech(speech).kinds.includes('narration') && voiceWanted(given, { speak: args.flag('speak') }).length) await recordVoiceAsked(rt, outDir, askedVoice);
    const speaker = args.flag('speak') ? commandSpeaker(rt, wallet) : undefined;
    if (args.flag('speak') && !speaker) throw new VideoCommandError('--speak needs a speaker: ' + TTS_HINT + '.');
    const transcriber = cost?.hear === false ? undefined : await commandTranscriber(rt, wallet);
    const language = args.string('language');
    const spoken = speaker ? await speakRetarget(rt, { input: { ...reference, plan: given }, outDir, speaker, ...(transcriber ? { transcriber } : {}), ...(language ? { language } : {}), ...(args.flag('keep-length') ? { hold: true } : {}), ...(args.flag('keep-pauses') ? { keepPauses: true } : {}), ...(fitTempo ? { fitTempo } : {}) }) : undefined;
    const r = spoken ? spoken.result : first;
    if (!r.project || (spoken && !r.timing)) {
      printJson(rt, { ok: false, error: 'The re-flowed project could not be built.', problems: r.problems, notes: r.notes });
      return 2;
    }
    // The reference on the re-flowed clock, under the name the preview and "compare" look for.
    if (spoken && r.timing) await rt.fs.writeFile(rt.path.join(outDir, 'reference.measure.json'), JSON.stringify(reflowMeasure(measure, r.timing.map, r.timing.total, r.project.canvas.fps), null, 2) + '\n');
    await rt.fs.writeFile(rt.path.join(outDir, 'video.json'), JSON.stringify(writtenProject(r.project), null, 2) + '\n');
    const fps = r.project.canvas.fps;
    printJson(rt, {
      ok: true, dir: outDir, project: rt.path.join(outDir, 'video.json'),
      written: ['video.json', ...(spoken ? ['reference.measure.json', VOICE_FILE, WORDS_FILE, 'assets/voice/'] : [])],
      segments: r.project.segments.length, tracks: r.project.tracks.length,
      ...(spoken ? { spoken: { lines: spoken.lines.filter((l) => l.file).length, seconds: Number((spoken.lines.reduce((n, l) => n + l.frames, 0) / fps).toFixed(1)) } } : {}),
      problems: r.problems, notes: [...(spoken ? [...spoken.notes, ...voiced.notes, ...(cost?.note ? [cost.note] : [])] : []), ...r.notes], chargedCredits: wallet?.spent ?? 0, next: 'popost video check ' + outDir,
    });
  },
  (args) => args.string('out'),
  captionTitle('plan'),
);

/**
 * What readback says of the speech of the clips a render plays: what its captions and cuts follow (`timing`), the clips
 * not measured, and whether it can be delivered. Not deliverable (an error): a render made with --draft while clips
 * were unmeasured, and a project whose clips can be measured and are not. Nothing can measure them here: a warning,
 * and the record says the captions and the cuts follow the asked slots, for the delivery notes.
 */
const clipSpeechOf = (gate: SpeechGate, draft: string[] | undefined, shown: string): { record?: Record<string, unknown>; problems: Problem[] } => {
  if (!gate.playing.length && !draft) return { problems: [] };
  const drafted: Problem[] = draft ? [{ level: 'error', at: 'render', message: 'This render was made with --draft while ' + draftWhy(draft) + ': it is a draft, not the video to deliver.', fix: 'First ' + draftFix(draft, shown) + ', then render again without --draft and read that render back.' }] : [];
  const problems = [...drafted, ...(gate.problem ? [gate.problem] : [])];
  const deliverable = !problems.some((p) => p.level === 'error');
  const record = {
    timing: gate.timing, playing: gate.playing.length, ...(gate.unmeasured.length ? { unmeasured: gate.unmeasured } : {}), ...(draft ? { draft: true } : {}), deliverable,
    ...(gate.timing === 'asked-slots' ? { note: 'The captions and the cuts of the clips listed follow the slots their lines were asked for, not measured speech' + (gate.canMeasure ? '.' : ' (nothing here can measure it): say so in the delivery notes.') } : {}),
  };
  return { record, problems };
};

const readbackCommand = command(
  'reads a render with the text reader (POPOST_OCR_CMD) and the transcriber (POPOST_ASR_CMD, optional) and checks it against its project: is every caption legible, is every spoken line heard, do they line up, is the text of every shot large enough to read on a phone, does every caption stand out from what is behind it. Writes readback.json into the project. For a render popost video render wrote: review (what no look showed yet), deliverable (no error here, nothing unseen, no draft) and next',
  {
    positionals: [{ name: 'project-dir', help: 'the directory that holds video.json' }, { name: 'render', help: 'the video rendered from it' }],
    options: [
      { flag: '--language', help: 'what the speech is in, such as zh (default: the transcriber detects it)' },
      { flag: '--no-speech', kind: 'flag', help: 'do not hear the voice (nothing is charged for it)' },
      ...CREDIT_OPTIONS,
    ],
  },
  async (args, rt) => {
    const dir = userPath(rt, args.req('project-dir'));
    const video = userPath(rt, args.req('render'));
    const page = await buildPage(rt, dir);
    if (!page.resolved) {
      printJson(rt, { ok: false, error: 'The project has errors; run popost video check ' + dir + ' first.', problems: page.problems });
      return 2;
    }
    const reader = commandTextReader(rt);
    if (!reader) throw new VideoCommandError('readback needs a text reader: ' + OCR_HINT + '.');
    if (!(await isFile(rt, video))) throw new VideoCommandError('There is no file at ' + video + '. Check the path; a relative one is read from ' + rt.cwd + '.');
    const voiced = page.resolved.audio.some((x) => x.id === 'sound');
    // The lines the video should say (speaking clips, the voice-over): its whole sound track is held against them (sound/soundtrack.ts).
    const script = page.project ? await scriptOfBuilt(rt, dir, { project: page.project, resolved: page.resolved, ...(page.facts ? { facts: page.facts } : {}) }) : undefined;
    const speaks = voiced || Boolean(script?.lines.length);
    // The language the clips' receipts name, so that this and speech-check --final share one kept transcript.
    const language = args.string('language') ?? script?.languages[0];
    // popost.ai hears only a project that speaks, priced first (a kept transcript of the same sound is free).
    const kind = args.flag('no-speech') ? undefined : await transcriberKind(rt);
    const wallet = kind === 'hosted' && speaks ? await walletFor(rt, args, await transcriptionPrice(rt, video, 'the voice of the render', keptFor(rt, dir, language))) : undefined;
    const transcriber = hearsFree(kind) || wallet ? await commandTranscriber(rt, wallet) : undefined;
    const { text, transcript, contrast, took } = await runReadback(rt, { dir, video, resolved: page.resolved, reader, ...(transcriber ? { transcriber } : {}), ...(language ? { language } : {}), write: (line) => rt.stderr(line + '\n') });
    const planned = await optionalJson<RetargetPlan>(rt, rt.path.join(dir, 'plan.json'));
    const read = readback(page.resolved, text, { contrast, ...(transcript && voiced ? { transcript, spokenTrack: 'captions', ...(planned?.say ? { say: planned.say } : {}) } : {}) });
    // Whether the render can be delivered as to the speech of its clips: measured, or a draft made without (sound/speech-gate.ts).
    const gate = await speechGate(rt, dir, args.req('project-dir'));
    const clipSpeech = clipSpeechOf(gate, await draftOf(rt, video).catch(() => undefined), args.req('project-dir'));
    // The finished sound track against the script: words said twice, lines missing or cut off, words no line has.
    const soundtrack = transcript && script?.lines.length ? await runSoundtrackCheck(rt, { dir, video, resolved: page.resolved, script, transcript }) : undefined;
    const r = { ...read, problems: [...read.problems, ...clipSpeech.problems, ...(soundtrack?.problems ?? []), ...await soundlessFilmProblems(rt, dir, page.resolved, { shown: args.req('project-dir'), final: true, ...(page.project ? { project: page.project } : {}) })], ...(clipSpeech.record ? { clipSpeech: clipSpeech.record } : {}), ...(soundtrack ? { soundtrack: { lines: soundtrack.script.lines.length, findings: soundtrack.findings } } : {}) };
    const file = rt.path.join(dir, 'readback.json');
    await rt.fs.writeFile(file, JSON.stringify(r, null, 2) + '\n');
    const errors = errorsIn(r.problems);
    // A recorded render: what of it no look showed yet (render/seen.ts). It is delivered only with every check passed and every shot seen.
    const delivery = await deliveryFor(rt, video).catch(() => undefined);
    printJson(rt, {
      ok: errors === 0, file, texts: r.lines.length, legible: r.legibleShare,
      ...(delivery ? { review: delivery.review, deliverable: errors === 0 && delivery.deliverable, ...(delivery.left.length ? { next: delivery.left.join(' ') } : {}) } : {}),
      ...(clipSpeech.record ? { clipSpeech: clipSpeech.record } : {}),
      ...(soundtrack ? { soundtrack: { lines: soundtrack.script.lines.length, findings: soundtrack.findings.map((f) => ({ kind: f.kind, level: f.level, seconds: f.seconds, words: f.words, segments: f.segments, files: f.files })) } } : {}),
      ...(r.heardShare === undefined ? { speechChecked: false, ...(transcriber ? {} : { why: args.flag('no-speech') ? '--no-speech was given' : kind === 'hosted' ? 'the project has no voice and no speaking clip' : NO_TRANSCRIBER }) } : { speechChecked: true, heard: r.heardShare, meanLag: r.meanLag ?? 0 }),
      lines: r.lines.map((l) => ({ start: l.start, end: l.end, legible: l.legible, ...(l.heardScore === undefined ? {} : { heard: l.heardScore }), ...(l.lag === undefined ? {} : { lag: l.lag }), text: l.text })),
      textSizes: r.shots.filter((s) => s.lines).map((s) => ({ at: s.at, seconds: s.seconds, lines: s.lines, smallest: s.smallest, median: s.median })),
      captionContrast: contrastByShot(r.contrast),
      errors, problems: r.problems, took, chargedCredits: wallet?.spent ?? 0,
    });
    return errors ? 2 : 0;
  },
  (args) => args.string('project-dir'),
);

/** "1.5,4" -> [1.5, 4]. */
const secondsOf = (text: string): number[] => {
  const list = text.split(',').map((x) => Number(x.trim()));
  if (!list.length || list.some((n) => !Number.isFinite(n) || n < 0)) throw new VideoCommandError('--at takes seconds from 0, separated by commas, for example 1.5,4; got "' + text + '".');
  return list;
};

/**
 * What a look at a recorded render adds to its answer (render/seen.ts): what of the render is still to look at, whether
 * it can be delivered, and next, the look's own advice first.
 */
const reviewFields = (d: Delivery | undefined, own?: string): Record<string, unknown> => {
  const next = [...(own ? [own] : []), ...(d?.left ?? [])].join(' ');
  return { ...(d ? { review: d.review, deliverable: d.deliverable } : {}), ...(next ? { next } : {}) };
};

/** Records a look at whichever video is a recorded render: the first, else the one beside it, by the frames its pictures show of it. */
const recordPictures = async (rt: Runtime, video: string, against: string | undefined, pictures: readonly LookPicture[]): Promise<Delivery | undefined> =>
  (await recordLook(rt, video, pictures.flatMap((p) => (p.window ? [] : [p.frame])), pictures.flatMap((p) => (p.window ? [p.frame] : []))).catch(() => undefined))
  ?? (against === undefined ? undefined : await recordLook(rt, against, pictures.flatMap((p) => (p.against ? [p.against.frame] : []))).catch(() => undefined));

/** look --shots-like: describe's pictures of a reference made again of this video, to open beside the reference's. */
const lookLike = async (rt: Runtime, video: string, typed: string, out: string): Promise<void> => {
  const like = userPath(rt, typed);
  const m = await optionalJson<Measure>(rt, rt.path.join(like, 'measure.json'));
  if (!m) throw new VideoCommandError('No measure.json in ' + like + '. --shots-like takes what popost video describe wrote for the reference: popost video describe <reference> --out ' + like);
  const r = await sheetsLike(rt, video, m, out);
  const delivery = await recordLook(rt, video, r.sheets.flatMap((s) => s.frames)).catch(() => undefined);
  printJson(rt, {
    ok: true, video, like, dir: out, scale: r.scale,
    pictures: r.sheets.map((s) => ({ file: s.file, frames: s.frames.length, from: s.seconds[0] ?? 0, to: s.seconds[s.seconds.length - 1] ?? 0 })),
    ...reviewFields(delivery, 'Hold each against the reference\'s picture of the same name in ' + like + ' (shots/NN-frames.jpg, shots/NN-part-PP.jpg, transitions/NN.jpg, opening.jpg): the same frames, the same effects, each effect as visible as there? An effect, motion or transition the reference has and yours lacks or hides is fixed, not noted. Open a reference picture again only for a detail your notes lack. After a fix, look only at what the new render drew anew (its next names popost video look <render> --unseen) and at the worst shots of its compare: every picture opened is sent to the model.'),
    ...(r.notes.length ? { notes: r.notes } : {}),
  });
};

/** look --unseen: the shots and transitions of a recorded render that no look showed in the state it shows them. */
const unseenMomentsOf = async (rt: Runtime, video: string, typed: string): Promise<LookMoment[]> => {
  const left = await unseenOf(rt, video);
  if (!left) throw new VideoCommandError('--unseen draws what was never looked at of a render that popost video render wrote from this working directory (or with the same POPOST_VIDEO_WORK), found by its bytes; ' + video + ' is not one (rendered elsewhere, or changed since). For three frames of every shot: popost video look ' + typed + ' --out DIR.');
  return unitMoments(left.units);
};

const look = command(
  'pictures of a video to open: three frames of every shot (shot-NN-a/-b/-c.jpg) and a sheet of them side by side (shot-NN.jpg), the shots read from --reference-dir or measured; or the frames at --at seconds (at-NN.jpg). --against puts each beside the other video\'s frame at the same share of its length, labelled A and B. --shots-like <describe dir> makes the pictures describe wrote of the reference (opening.jpg, shots/NN-frames.jpg, transitions/NN.jpg) of this video at the matching moments. --unseen draws only the shots and transitions of a render that no look showed yet, and its windows that show a person (an item, a cropped base, an opening) close up at each of their moments (window-<id>.jpg). A look at a render popost video render wrote is recorded: the shots and transitions its pictures show count as looked at until a render draws them differently, and review, deliverable and next say what is left',
  {
    positionals: [{ name: 'video', help: 'a video file ffmpeg can read' }],
    options: [
      { flag: '--out', required: true, metavar: 'DIR', help: 'the directory to write the pictures into' },
      { flag: '--reference-dir', metavar: 'DIR', help: 'what popost video describe wrote for this video: its shots (default: the video is measured)' },
      { flag: '--at', help: 'seconds to show instead of the shots, separated by commas, for example 1.5,4' },
      { flag: '--against', help: 'another video (a re-creation and its reference): each picture shows both, A the first and B this one' },
      { flag: '--against-at', help: 'with --against and --at: the other video\'s seconds to show beside them, one for each of --at (default: the same share of its length); compare prints them' },
      { flag: '--width', kind: 'int', default: 480, help: 'width of one frame in pixels' },
      { flag: '--shots-like', metavar: 'DIR', help: 'what popost video describe wrote for the reference: writes its pictures (opening.jpg, shots/NN-frames.jpg, transitions/NN.jpg) of this video, a render of it, at the same share of its length, to open beside the reference\'s; frames as wide as the reference\'s' },
      { flag: '--unseen', kind: 'flag', help: 'for a render popost video render wrote: only its shots, transitions and person windows that no look showed yet in the state it shows them (review.unseen of render, compare and readback), a sheet of each (shot-NN.jpg, transition-NN.jpg; window-<id>.jpg: the window close up at its start, middle, end and where it moves, the only look that covers a window); with --against, shots and transitions beside the reference' },
    ],
  },
  async (args, rt) => {
    const video = userPath(rt, args.req('video'));
    if (!(await isFile(rt, video))) throw new VideoCommandError('There is no file at ' + video + '. Check the path; a relative one is read from ' + rt.cwd + '.');
    const like = args.string('shots-like');
    if (like !== undefined) {
      if (args.flag('unseen') || ['at', 'against', 'against-at', 'reference-dir'].some((o) => args.string(o) !== undefined)) throw new VideoCommandError('--shots-like makes the pictures of a describe directory; it takes no --at, --against, --against-at, --reference-dir or --unseen.');
      await lookLike(rt, video, like, userPath(rt, args.req('out')));
      return;
    }
    const againstTyped = args.string('against');
    const against = againstTyped === undefined ? undefined : userPath(rt, againstTyped);
    if (against !== undefined && !(await isFile(rt, against))) throw new VideoCommandError('There is no file at ' + against + ' (--against).');
    const width = args.number('width') ?? 480;
    if (width < 16) throw new VideoCommandError('--width is the width of one frame in pixels, at least 16; got ' + width + '.');
    const { moments, shotsFrom, notes } = await lookMoments(rt, args, video, against);
    const dir = userPath(rt, args.req('out'));
    if (!moments.length) {
      printJson(rt, { ok: true, video, dir, width, shotsFrom, pictures: [], sheets: [], ...reviewFields(await deliveryFor(rt, video).catch(() => undefined), 'Every shot, transition and person window of this render was looked at in the state it shows them: nothing to draw.') });
      return;
    }
    const r = await lookAt(rt, { video, outDir: dir, moments, width, ...(against ? { against } : {}) });
    printJson(rt, {
      ok: true, video, ...(against ? { against, sides: { A: video, B: against } } : {}), dir, width, shotsFrom,
      pictures: r.pictures, sheets: r.sheets, ...(notes.length ? { notes } : {}), ...reviewFields(await recordPictures(rt, video, against, r.pictures)),
    });
  },
);

/** The moments a look shows: --unseen's, --at's, three of each shot of --reference-dir's, or of each shot measured. */
const lookMoments = async (rt: Runtime, args: ParsedArgs, video: string, against: string | undefined): Promise<{ moments: LookMoment[]; shotsFrom: string; notes: string[] }> => {
  const at = args.string('at');
  const againstAt = args.string('against-at');
  if (againstAt !== undefined && (against === undefined || at === undefined)) throw new VideoCommandError('--against-at goes with --against and --at: one second of the other video for each of --at.');
  const refTyped = args.string('reference-dir');
  if (args.flag('unseen')) {
    if (at !== undefined || refTyped !== undefined) throw new VideoCommandError('--unseen draws the shots the record says were never looked at; it takes no --at, --against-at or --reference-dir.');
    return { moments: await unseenMomentsOf(rt, video, args.req('video')), shotsFrom: 'unseen', notes: [] };
  }
  const p = await probe(rt, video);
  if (at !== undefined) {
    const moments = secondMoments(secondsOf(at), p.fps, p.frames);
    if (againstAt === undefined || against === undefined) return { moments, shotsFrom: '--at', notes: [] };
    const theirs = secondsOf(againstAt);
    if (theirs.length !== moments.length) throw new VideoCommandError('--against-at has ' + theirs.length + ' second(s) and --at ' + moments.length + ': give one for each.');
    const fps = (await probe(rt, against)).fps;
    return { moments: moments.map((m, i) => ({ ...m, against: Math.round((theirs[i] ?? 0) * fps) })), shotsFrom: '--at', notes: [] };
  }
  if (refTyped === undefined) return { moments: shotMoments((await measureVideo(rt, video)).shots), shotsFrom: 'measured', notes: [] };
  const ref = userPath(rt, refTyped);
  const m = await optionalJson<Measure>(rt, rt.path.join(ref, 'measure.json'));
  if (!m) throw new VideoCommandError('No measure.json in ' + ref + '. Run: popost video describe <video> --out ' + ref);
  // The shots are in frames of the described video; they are placed by their time in this one.
  const ratio = p.fps / m.source.fps;
  const notes = Math.abs(m.source.frames * ratio - p.frames) > 1 ? ['The reference directory describes a video of ' + m.source.frames + ' frames at ' + m.source.fps + ' fps; this one has ' + p.frames + ' at ' + p.fps + '. Is it the same video?'] : [];
  return { moments: shotMoments(m.shots.map((s) => ({ start: Math.round(s.start * ratio), end: Math.round(s.end * ratio) }))), shotsFrom: rt.path.join(ref, 'measure.json'), notes };
};

export const loopCommands: Commands = { plan, materials, retarget: retargetCommand, readback: readbackCommand, look };

/** Command groups with commands of their own, e.g. `popost video template fill`. */
export const loopGroups: Readonly<Record<string, Commands>> = { template: templateCommands, eval: evalCommands };
