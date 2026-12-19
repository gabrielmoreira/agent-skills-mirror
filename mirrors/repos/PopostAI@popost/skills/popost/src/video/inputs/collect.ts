/**
 * What `popost video inputs show` gathers, without paying: every request of the list as materials would send it (the
 * same code composes it: makeMaterials with a generator that records the request and answers with its price instead
 * of making anything), the product pictures as they are sent, the cast with its pictures, and the voices with their
 * lines, a sample and a price. Prices come from the platform's free quotes; a generator of the user's own has none.
 */
import { errorText } from '../../core/error-text';
import { isRecord } from '../../providers/base';
import { scrub } from '../../providers/secrets';
import type { Runtime } from '../../runtime';
import { platform } from '../commands/generate';
import { builtInGenerator } from '../commands/product';
import { readCast } from '../generate/cast';
import { cloudSettings, priceClip } from '../generate/cloud';
import { pricePicture } from '../generate/cloud-image';
import { ConfirmNeeded, inputKey, makeMaterials, type AnchorPicture, type ClipWait, type GenerateRequest, type Generator, type MaterialRequest, type PriceToConfirm } from '../generate/index';
import { isDialogue, shotsPlayed, type BeatTimes } from '../generate/dialogue';
import { sittingFrameFile, sittingIdOf, sittingsOf, type Sitting } from '../generate/sitting';
import { accountBalance } from '../hosted-api';
import { readProductSheet } from '../product/sheet';
import { policyOf, type PromptPolicy } from '../prompt-lang';
import type { Problem } from '../types';
import { downloadVoiceAudio, quoteHostedVoice, selectHostedVoice, speechPrice } from '../voice/hosted';
import { speaksHosted } from '../voice/index';
import { readVoices } from '../voice/profile';
import { narrationOf, speakerOfVoice } from '../voice/narration';
import { sampleFile } from '../voice/sample';
import { INPUTS_DIR, readVoicePlan, voiceKey, type PlannedVoice } from './record';

/** A picture that goes to a model with a request, and what it is there. */
export interface SentPicture { file: string; role: 'product' | 'cast' | 'reference' | 'first frame' | 'last frame' | 'anchor' | 'sitting'; name: string }

export interface ShownClip {
  key: string;
  kind: 'video' | 'image';
  file: string;
  /** The request's own words, and the whole prompt as it is sent (product block, cast and sound sentences included). */
  what: string;
  prompt: string;
  seconds?: number;
  aspect?: string;
  model?: string;
  resolution?: string;
  /** null: no price is known (a generator of the user's own, or the quote could not be read: priceNote says). */
  credits: number | null;
  priceNote?: string;
  pictures: SentPicture[];
  sounds: string[];
  clips: string[];
  products: string[];
  cast: string[];
  notes: string[];
}

export interface ShownVoice {
  key: string;
  speaker: string;
  voice: string;
  /** The voice on the platform, when it is one. */
  id?: string;
  name?: string;
  language?: string;
  speed: number;
  lines: string[];
  credits: number | null;
  priceNote?: string;
  /** A recording the user can hear, in the project, and where it comes from; none when there is none without paying. */
  sample?: { file: string; from: string };
  /** No free sample: the cheapest paid one, one sentence, with its price, for the user to ask for. */
  paidSample?: { text: string; credits: number | null; command: string };
  note?: string;
}

export interface Gathered {
  problems: Problem[];
  policy: PromptPolicy;
  model?: string;
  products: { key: string; id: string; what: string; pictures: { file: string; original?: string; crop?: string; face: string }[]; confirm?: string }[];
  cast: { key: string; id: string; description: string; picture?: string; note?: string }[];
  anchor?: { file: string; note: string };
  /** The sittings of the list: what their clips share and the picture that carries it (generate/sitting.ts). */
  sittings: Sitting[];
  clips: ShownClip[];
  kept: string[];
  voices: ShownVoice[];
  balance?: number;
  notes: string[];
}

const oneLine = (text: string): string => text.replace(/\s*\n\s*/g, ' ').trim();
const rel = (rt: Runtime, dir: string, file: string): string => rt.path.relative(rt.path.resolve(dir), rt.path.resolve(dir, file)).split(rt.path.sep).join('/');

/** How the model in use takes prompts, from the platform's list; "user" when it does not say or cannot be read. */
export const promptPolicy = async (rt: Runtime): Promise<{ policy: PromptPolicy; model?: string }> => {
  if (!builtInGenerator(rt)) return { policy: 'user' };
  try {
    const data = await (await platform(rt)).client.request('GET', '/videos/models');
    const wanted = rt.env.POPOST_VIDEO_MODEL?.trim() || (isRecord(data) && typeof data.default === 'string' ? data.default : undefined);
    const model = isRecord(data) && Array.isArray(data.models) ? data.models.find((m) => isRecord(m) && m.id === wanted) : undefined;
    return { policy: policyOf(model), ...(wanted ? { model: wanted } : {}) };
  } catch {
    return { policy: 'user' };
  }
};

interface Recorded { kind: 'video' | 'image'; request: GenerateRequest; price?: PriceToConfirm; priceNote?: string }

/** A generator that makes nothing: it keeps each request as sent and answers with the price a free quote gives. */
const recorder = (rt: Runtime, seen: Map<string, Recorded>): Generator => ({
  make: async (kind, request, _out, env = {}) => {
    const entry: Recorded = { kind, request };
    seen.set(env.POPOST_GEN_INPUT ?? '', entry);
    if (!builtInGenerator(rt)) entry.priceNote = 'not known here: the generator is a tool of your own (POPOST_GEN_CMD)';
    else {
      let secrets: string[] = [];
      try {
        const found = await platform(rt);
        secrets = found.secrets;
        const s = cloudSettings(rt, { yes: false });
        entry.price = kind === 'video' ? await priceClip(rt, found.client, s, request) : await pricePicture(rt, s, found.config, request);
      } catch (e) {
        entry.priceNote = 'could not be read (' + oneLine(scrub(errorText(e), secrets)).slice(0, 200) + '); popost video materials without --confirm prices the list';
      }
    }
    throw new ConfirmNeeded(entry.price ?? { credits: 0 }, 'priced for the input sheet; nothing was made');
  },
});

/** What a clip that waits for another file will get from it, in words (the program says only what it does). */
const awaitNote = (w: ClipWait): string | undefined => {
  if (w.why === 'anchor') return 'a frame of ' + w.file + ' (the anchor clip) is added as its last reference picture once that clip is made, with a sentence that points at it';
  if (w.why === 'voice') return 'made after ' + w.file + ': the voice its speaker has there goes to this clip as its reference sound';
  if (w.why === 'sitting-frame') return 'a frame of ' + w.file + ' (' + (w.at === undefined ? 'its middle' : 'at ' + w.at + ' s') + ') is added as the picture of sitting "' + w.sitting + '" once that clip is made, with a sentence built from what the sitting shares';
  if (w.why === 'sitting-first') return 'made after ' + w.file + ', the first clip of sitting "' + w.sitting + '", once that clip came in and could be looked at';
  return undefined;
};

/** Where on the template a clip with timed lines plays, for composing it for its windows. */
const playedNote = (r: MaterialRequest, times: BeatTimes | undefined): string[] => {
  const shots = isDialogue(r.speech) ? shotsPlayed(r.speech, times, r.seconds) : undefined;
  return shots?.length ? ['placed as its lines ask, it can play over template shot' + (shots.length > 1 ? 's ' + shots[0] + '-' + shots.at(-1) : ' ' + shots[0]) + ': the focus of the shot must lie inside what every window it is shown in there keeps of it (video-performers.md, "Where a clip is shown")'] : [];
};

const sentence = (text: string): string => (/^[^.!?。！？]{1,120}[.!?。！？]?/.exec(text.trim())?.[0] ?? text.trim().slice(0, 120)).trim();

/**
 * A voice that names a speaker ("speaker:host", voice/narration.ts): shown as the voice it stands for once that is
 * made, else as the voice of the speaker's AI clips, priced with the platform's default voice and with the speaker's
 * sample when there is one. The plan keeps the speaker's name, so making the voice later asks nothing again.
 */
const speakerVoiceOf = async (rt: Runtime, dir: string, v: PlannedVoice, speaker: string): Promise<ShownVoice> => {
  const n = await narrationOf(rt, dir, speaker);
  if (n) {
    const shown = await voiceOf(rt, dir, { ...v, voice: n.voice });
    return { ...shown, voice: v.voice, name: (shown.name ?? n.voice) + (n.from === 'fallback' ? ' (instead of ' + speaker + '\'s voice in the AI clips: ' + (n.reason ?? '') + ')' : ' (' + speaker + '\'s voice in the AI clips)') };
  }
  const lines = v.lines.map((l) => l.trim()).filter(Boolean);
  const sample = sampleFile(speaker);
  const own = (await rt.fs.stat(rt.path.join(dir, sample))) ? { sample: { file: sample, from: 'the voice ' + speaker + ' has in the first AI clip they speak in' } } : {};
  const credits = lines.length && speaksHosted(rt) ? await speechPrice(rt, lines, undefined, v.speed ?? 1).then((items) => items.reduce((x, i) => x + i.credits, 0), () => null) : null;
  const later = 'the narration voice is made from ' + speaker + '\'s AI clips once they are made (popost video voice narrator)';
  return { key: voiceKey(v.speaker), speaker: v.speaker, voice: v.voice, name: 'the voice of ' + speaker + ' in the AI clips', ...(v.language ? { language: v.language } : {}), speed: v.speed ?? 1, lines, credits, ...own,
    priceNote: credits === null ? 'not known yet: ' + later : 'estimated with the platform\'s default voice: ' + later };
};

const voiceOf = async (rt: Runtime, dir: string, v: PlannedVoice): Promise<ShownVoice> => {
  const speaker = speakerOfVoice(v.voice);
  if (speaker !== undefined) return speakerVoiceOf(rt, dir, v, speaker);
  const lines = v.lines.map((l) => l.trim()).filter(Boolean);
  const base: ShownVoice = { key: voiceKey(v.speaker), speaker: v.speaker, voice: v.voice, ...(v.language ? { language: v.language } : {}), speed: v.speed ?? 1, lines, credits: null };
  const registered = (await readVoices(rt, dir).catch(() => undefined))?.speakers.find((s) => s.id === v.speaker);
  const from = registered?.origin === 'native' ? 'the voice this speaker has in their first AI clip' : registered?.providerVoice ? 'the platform\'s own preview of this voice, kept when the voice was chosen' : 'the recording the user registered for this speaker';
  const own = registered && (await rt.fs.stat(rt.path.resolve(dir, registered.reference))) ? { file: registered.reference, from } : undefined;
  if (!speaksHosted(rt, v.voice)) return { ...base, ...(own ? { sample: own } : {}), priceNote: 'not known here: the lines are spoken by a tool of your own', ...(own ? {} : { note: 'No sample of this voice can be had without speaking a line: the user hears it first in the result of your own speaker.' }) };
  try {
    const voice = await selectHostedVoice(rt, v.voice);
    const items = lines.length ? await speechPrice(rt, lines, v.voice, v.speed ?? 1) : [];
    const shown: ShownVoice = { ...base, id: voice.id, name: voice.name, language: v.language ?? voice.language, credits: items.reduce((n, i) => n + i.credits, 0), ...(lines.length ? {} : { priceNote: 'no lines in the plan yet' }) };
    if (own) return { ...shown, sample: own };
    if (voice.sampleUrl) {
      const file = INPUTS_DIR + '/voice-' + v.speaker.replace(/[^A-Za-z0-9_-]/g, '_') + '-sample.wav';
      await rt.fs.mkdir(rt.path.join(dir, INPUTS_DIR));
      const got = await downloadVoiceAudio(rt, voice.sampleUrl, rt.path.join(dir, file)).then(() => true, () => false);
      if (got) return { ...shown, sample: { file, from: 'the platform\'s own preview of this voice (free)' } };
    }
    const text = sentence(lines[0] ?? '');
    const credits = text ? await quoteHostedVoice(rt, voice.id, text).catch(() => null) : null;
    return { ...shown, paidSample: { text, credits, command: 'popost video voice quote --voice ' + voice.id + ' --text "<one sentence>"' }, note: 'This voice has no free preview. Nothing was spoken: a sample costs credits, and the user may ask for one.' };
  } catch (e) {
    return { ...base, ...(own ? { sample: own } : {}), priceNote: 'could not be read (' + oneLine(errorText(e)).slice(0, 160) + ')', note: 'The voice could not be looked up on the platform; popost video voice list shows the voices.' };
  }
};

/** Everything a paid run of this list would send, and what it would cost; nothing is made or charged. */
export const gather = async (rt: Runtime, dir: string, o: { requests: MaterialRequest[]; picture?: AnchorPicture; anchor?: boolean; times?: BeatTimes; music?: boolean; lang?: string }): Promise<Gathered> => {
  const { policy, model } = o.requests.length ? await promptPolicy(rt) : { policy: 'user' as const };
  const seen = new Map<string, Recorded>();
  const report = o.requests.length
    ? await makeMaterials(rt, { requests: o.requests, dir, generator: recorder(rt, seen), plan: false, submitOnly: true, product: { paying: false }, policy, ...(o.lang ? { lang: o.lang } : {}), ...(o.times ? { times: o.times } : {}), ...(o.music !== undefined ? { music: o.music } : {}), ...(o.anchor !== undefined ? { anchor: o.anchor } : {}), ...(o.picture ? { picture: o.picture } : {}) })
    : undefined;
  // The recorder's own answer is not a problem of the list: every file "waits for its price".
  const problems = (report?.problems ?? []).filter((p) => !(p.level === 'error' && /^It was not made: it costs/.test(p.message)));
  const sheet = (await readProductSheet(rt, dir)).sheet;
  const cast = await readCast(rt, dir).catch(() => undefined);
  const productPictures = new Map((sheet?.products ?? []).flatMap((p) => p.pictures.map((x) => [x.file, p.id] as const)));
  const castPictures = new Map((cast?.roles ?? []).flatMap((r) => (r.image ? [[r.image, r.id] as const] : [])));
  const sittings = sittingsOf(o.requests);
  const sittingPictures = new Map([...sittings.values()].flatMap((x) => [x.picture ?? (x.frame ? sittingFrameFile({ ...x, frame: x.frame }) : undefined)].filter((f): f is string => f !== undefined).map((f) => [f, x.id] as const)));
  const clips: ShownClip[] = [];
  const kept: string[] = [];
  for (const r of o.requests) {
    const key = inputKey(r.file);
    const sent = seen.get(key);
    if (!sent) { if (await rt.fs.stat(rt.path.resolve(dir, r.file))) kept.push(r.file); continue; }
    const q = sent.request;
    const anchor = o.picture?.file;
    const pictures: SentPicture[] = (q.images ?? []).map((f, i) => {
      const file = rel(rt, dir, f);
      const role = productPictures.has(file) ? 'product' : castPictures.has(file) ? 'cast' : file === anchor ? 'anchor' : sittingPictures.has(file) && sittingIdOf(r) === sittingPictures.get(file) ? 'sitting' : 'reference';
      return { file, role, name: '@image' + (i + 1) + (role === 'product' ? ' ' + productPictures.get(file) : role === 'cast' ? ' ' + castPictures.get(file) : role === 'sitting' ? ' ' + sittingPictures.get(file) : '') };
    });
    for (const [k, role] of [['firstFrame', 'first frame'], ['lastFrame', 'last frame']] as const) if (r[k]) pictures.push({ file: r[k] as string, role, name: role });
    const notes = [
      ...(r.continues ? ['starts from ' + (r.continueAt === undefined ? 'the last frame' : 'source frame ' + r.continueAt) + ' of ' + r.continues + ', taken once that clip is made'] : []),
      // What it waits for, as the program does it: the anchor clip, a voice, its sitting's first clip or frame.
      ...(report?.materials.find((m) => m.file === r.file)?.awaits ?? []).flatMap((w) => awaitNote(w) ?? []),
      ...playedNote(r, o.times),
    ];
    clips.push({
      key, kind: sent.kind, file: r.file, what: r.prompt, prompt: q.prompt,
      ...(q.seconds ?? sent.price?.seconds ? { seconds: q.seconds ?? sent.price?.seconds } : {}), ...(q.aspect ?? sent.price?.aspectRatio ? { aspect: q.aspect ?? sent.price?.aspectRatio } : {}),
      ...(sent.price?.model ? { model: sent.price.model } : {}), ...(sent.price?.resolution ? { resolution: sent.price.resolution } : {}),
      credits: sent.price ? sent.price.credits : null, ...(sent.priceNote ? { priceNote: sent.priceNote } : {}),
      pictures, sounds: (q.audios ?? []).map((f) => rel(rt, dir, f)), clips: (q.videos ?? []).map((f) => rel(rt, dir, f)), products: r.products ?? [], cast: r.cast ?? [], notes,
    });
  }
  const used = new Set(o.requests.flatMap((r) => r.cast ?? []));
  const plan = await readVoicePlan(rt, dir);
  const voices = await Promise.all((plan?.voices ?? []).map((v) => voiceOf(rt, dir, v)));
  const priced = [...seen.values()].map((s) => s.price?.balance).find((b): b is number => typeof b === 'number');
  const balance = priced ?? (voices.some((v) => v.id) ? await accountBalance(rt) : undefined);
  return {
    problems, policy, ...(model ? { model } : {}),
    products: (sheet?.products ?? []).map((p) => ({
      key: 'product:' + p.id, id: p.id, what: p.what.value,
      pictures: p.pictures.map((x) => ({ file: x.file, ...(x.original ? { original: x.original.file } : {}), ...(x.crop ? { crop: x.crop.x + ',' + x.crop.y + ',' + x.crop.width + ',' + x.crop.height } : {}), face: 'no face, looked at by the ' + (x.face?.by ?? 'agent') })),
    })),
    cast: (cast?.roles ?? []).filter((r) => !o.requests.length || used.has(r.id)).map((r) => ({ key: 'cast:' + r.id, id: r.id, description: r.description, ...(r.image ? { picture: r.image } : { note: 'no picture: this person is described in the prompt of the one clip they are in' }) })),
    ...(o.picture ? { anchor: { file: o.picture.file, note: o.picture.person ? 'the character every clip keeps' + (o.picture.person.name ? ' (' + o.picture.person.name + ')' : '') : 'the picture every clip keeps to' } } : {}),
    sittings: [...sittings.values()], clips, kept, voices, ...(balance !== undefined ? { balance } : {}), notes: report?.notes ?? [],
  };
};
