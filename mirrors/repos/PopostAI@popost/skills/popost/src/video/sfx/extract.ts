/**
 * Effect sounds taken from a reference, as alternatives to the catalogue for the user's own re-make (popost video sfx
 * extract): onsets that stand out from the bed around them (by level contrast), cut from just before the onset to where
 * the level falls back, never on a spoken word (the transcript) and, under music, not on its beat unless a listener
 * named an effect there; scored by contrast and length; a kind when the sound analysis names one near it. Every cut
 * has a receipt: the reference's sha256, start and end, method, score, and that it is for the user's own re-make and
 * never uploaded anywhere (cloud save refuses a project that plays one). findEffectSounds is pure.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { runFfmpegOk } from '../media/ffmpeg';
import { onsetEnvelope, onsetsOf, rmsDb, type Onset } from '../sound/measure';
import { EFFECT_RECEIPT } from '../music/provenance';

export const EXTRACT_METHOD = 'onset-contrast-v1';
export const REFERENCE_DIR = 'assets/sfx/reference';
export const CANDIDATES_FILE = 'candidates.json';
export const REFERENCE_NOTE = 'Taken from the reference for the user\'s own re-make only: it stays on this machine and is never uploaded anywhere.';

/** An onset stands out when its first 0.15 s rises this far above the bed of the 1.5 s before it. */
export const MIN_CONTRAST_DB = 9;
/** Quieter than this, an onset is not a sound worth keeping. */
const MIN_LEVEL_DB = -45;
const PRE = 0.02, HIT = 0.15, BED = 1.5, MIN_LEN = 0.06, MAX_LEN = 1.5, HOP = 0.01;
/** A sound ends where its level stays back near the bed this long (a run of keystrokes is one sound). */
const QUIET = 0.12;
/** Within this of a word, of a beat or of a named effect. */
const NEAR = 0.07, NAMED_NEAR = 0.25;

/** The cue name of a kind a listener gave (free words), when it is one of the catalogue's. */
const KINDS: readonly [RegExp, string][] = [
  [/whoosh|swoosh|swish|swipe|woosh/i, 'whoosh'], [/typ|keyboard/i, 'type'], [/\bpops?\b|bubble|pluck/i, 'pop'], [/click|tap|button|mouse/i, 'click'],
  [/impact|\bhit\b|thud|boom|slam|punch/i, 'impact'], [/riser|swell|build-?up/i, 'riser'], [/ding|chime|bell|notification|ping/i, 'ding'],
  [/shimmer|sparkle|twinkle|glitter/i, 'shimmer'], [/glitch|static|stutter/i, 'glitch'], [/tick|clock/i, 'tick'], [/shutter|camera/i, 'shutter'],
  [/rumble|sub-?bass/i, 'rumble'], [/scribble|pencil|marker|\bpen\b/i, 'draw'],
];
export const cueOfKind = (words: string): string | undefined => KINDS.find(([re]) => re.test(words))?.[1];

export interface FindInput {
  pcm: Float32Array;
  rate: number;
  /** The reference's onsets (sound.json); found here when not given. */
  onsets?: readonly Onset[];
  /** Seconds when someone speaks (the transcript's words). */
  speech?: readonly (readonly [number, number])[];
  /** What a listener named, with its time. */
  effects?: readonly { at: number; what: string; kind: string }[];
  /** The music's beats, in seconds, when it has a sure grid. */
  beats?: readonly number[];
  max?: number;
}
export interface FoundSound { at: number; start: number; end: number; contrastDb: number; levelDb: number; score: number; cue?: string; what?: string }
export interface Passed { at: number; why: 'faint' | 'speech' | 'beat' | 'inside' | 'overlap' | 'short' }

const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const median = (v: number[]): number => { const s = [...v].sort((a, b) => a - b); return s.length ? (s[Math.floor(s.length / 2)] as number) : -90; };

/** Effects are brighter than the beds under them: their contrast is also measured above this frequency (Hz). */
const BRIGHT_HZ = 1500;
/** An onset is found a little late by its envelope: the peak is looked for from this long before it. */
const EARLY = 0.03;

/** A second-order high-pass (Butterworth biquad) at fc Hz. */
const highPass = (x: Float32Array, rate: number, fc: number): Float32Array => {
  const w = (2 * Math.PI * fc) / rate, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2;
  const [b0, b1, b2, a0, a1, a2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al];
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * (x[i] as number) + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i] as number; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
};

/** The level of every HOP seconds (RMS of twice that), in dBFS. */
const levels = (pcm: Float32Array, rate: number): number[] => {
  const hop = Math.round(HOP * rate), out: number[] = [];
  for (let i = 0; i + hop <= pcm.length; i += hop) out.push(rmsDb(pcm, Math.max(0, i - hop / 2), Math.min(pcm.length, i + hop + hop / 2)));
  return out;
};

/** The candidates of a sound, the best first by score, at most max (default 12), then in time order. */
export const findEffectSounds = (o: FindInput): { found: FoundSound[]; passed: Passed[] } => {
  // The whole band and its bright part: an effect stands out in one of them (a thud in the first, a click in the second).
  const bands = [levels(o.pcm, o.rate), levels(highPass(o.pcm, o.rate, BRIGHT_HZ), o.rate)];
  const broad = bands[0] as number[], at = (s: number): number => Math.max(0, Math.min(broad.length - 1, Math.round(s / HOP)));
  const seconds = o.pcm.length / o.rate;
  const onsets = o.onsets ?? onsetsOf(onsetEnvelope(o.pcm), o.rate);
  const passed: Passed[] = [], raw: FoundSound[] = [];
  const times = onsets.map((x) => x.t).sort((a, b) => a - b);
  for (const t of times) {
    // An onset inside the sound of an earlier one belongs to it.
    const last = raw[raw.length - 1];
    if (last && t < last.end) { passed.push({ at: r3(t), why: 'inside' }); continue; }
    const named = o.effects?.find((e) => Math.abs(e.at - t) <= NAMED_NEAR);
    const read = bands.map((lv) => { const bed = median(lv.slice(at(t - BED), at(t - EARLY))); return { lv, bed, contrast: Math.max(...lv.slice(at(t - EARLY), at(t + HIT) + 1)) - bed }; });
    const best = (read[1] as (typeof read)[number]).contrast > (read[0] as (typeof read)[number]).contrast ? read[1] as (typeof read)[number] : read[0] as (typeof read)[number];
    const { lv, bed, contrast } = best;
    const peak = Math.max(...broad.slice(at(t - EARLY), at(t + HIT) + 1));
    if (peak < MIN_LEVEL_DB || contrast < MIN_CONTRAST_DB) { passed.push({ at: r3(t), why: 'faint' }); continue; }
    if (!named && o.beats?.some((b) => Math.abs(b - t) <= NEAR)) { passed.push({ at: r3(t), why: 'beat' }); continue; }
    // It ends where the level stays back near the bed for QUIET, or at MAX_LEN.
    let end = Math.min(seconds, t + MAX_LEN);
    const still = Math.round(QUIET / HOP);
    for (let k = at(t + HIT), quiet = 0; k < at(end); k++) { quiet = (lv[k] as number) < bed + 3 ? quiet + 1 : 0; if (quiet >= still) { end = (k - still + 1) * HOP; break; } }
    // The cut starts just before the first loud frame of the onset (an envelope finds it a little late).
    const first = lv.slice(at(t - EARLY), at(t) + 1).findIndex((v) => v >= bed + MIN_CONTRAST_DB / 2);
    const start = Math.max(0, (first >= 0 ? at(t - EARLY) + first : at(t)) * HOP - PRE);
    if (end - start < MIN_LEN) { passed.push({ at: r3(t), why: 'short' }); continue; }
    if (o.speech?.some(([a, b]) => Math.min(b + NEAR, end) > Math.max(a - NEAR, start))) { passed.push({ at: r3(t), why: 'speech' }); continue; }
    const len = end - start, score = contrast * (len <= 0.8 ? 1 : 0.7) * (named ? 1.2 : 1);
    const cue = named ? cueOfKind(named.kind + ' ' + named.what) : undefined;
    raw.push({ at: r3(t), start: r3(start), end: r3(end), contrastDb: Math.round(contrast * 10) / 10, levelDb: Math.round(peak * 10) / 10, score: Math.round(score * 10) / 10, ...(cue ? { cue } : {}), ...(named ? { what: named.what || named.kind } : {}) });
  }
  const kept: FoundSound[] = [];
  for (const f of [...raw].sort((a, b) => b.score - a.score)) {
    if (kept.length >= (o.max ?? 12)) break;
    if (kept.some((k) => Math.min(k.end, f.end) > Math.max(k.start, f.start))) { passed.push({ at: f.at, why: 'overlap' }); continue; }
    kept.push(f);
  }
  return { found: kept.sort((a, b) => a.at - b.at), passed: passed.sort((a, b) => a.at - b.at) };
};

/** The receipt beside a sound cut from the reference: the effect record's fields (music/provenance.ts) and how it was cut. */
export interface ReferenceSound extends FoundSound {
  version: 1; source: 'reference'; id: string; audioSha256: string; file: string;
  reference: { sha256: string; seconds: number }; method: string; note: string;
}

/** Cuts the candidates out of the reference into dir (the project, absolute), each with its receipt, and the list of them. */
export const cutEffectSounds = async (rt: Runtime, dir: string, reference: string, found: readonly FoundSound[], seconds: number): Promise<ReferenceSound[]> => {
  const refSha = sha256(await rt.fs.readFile(reference));
  const out: ReferenceSound[] = [];
  await rt.fs.rm(rt.path.join(dir, REFERENCE_DIR));
  await rt.fs.mkdir(rt.path.join(dir, REFERENCE_DIR));
  for (const [k, f] of found.entries()) {
    const id = 'ref-' + String(k + 1).padStart(2, '0'), file = REFERENCE_DIR + '/' + id + '.wav', full = rt.path.join(dir, file);
    const len = f.end - f.start, fade = Math.min(0.02, len / 4);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-ss', f.start.toFixed(3), '-t', len.toFixed(3), '-i', reference, '-vn', '-ac', '2', '-ar', '48000', '-af', 'afade=t=in:d=0.004,afade=t=out:st=' + (len - fade).toFixed(3) + ':d=' + fade.toFixed(3), '-c:a', 'pcm_s16le', full]);
    const receipt: ReferenceSound = { version: 1, source: 'reference', id, audioSha256: sha256(await rt.fs.readFile(full)), file, reference: { sha256: refSha, seconds: r3(seconds) }, method: EXTRACT_METHOD, ...f, note: REFERENCE_NOTE };
    await rt.fs.writeFile(full + EFFECT_RECEIPT, JSON.stringify(receipt, null, 2) + '\n');
    out.push(receipt);
  }
  await rt.fs.writeFile(rt.path.join(dir, REFERENCE_DIR, CANDIDATES_FILE), JSON.stringify({ version: 1, method: EXTRACT_METHOD, reference: out[0]?.reference ?? { sha256: refSha, seconds: r3(seconds) }, note: REFERENCE_NOTE, sounds: out }, null, 2) + '\n');
  return out;
};

/** The candidates extract wrote into a project (dir: absolute); [] when it has none. */
export const readCandidates = async (rt: Runtime, dir: string): Promise<ReferenceSound[]> => {
  const list = await rt.fs.readText(rt.path.join(dir, REFERENCE_DIR, CANDIDATES_FILE)).then((t) => JSON.parse(t) as { sounds?: ReferenceSound[] }, () => undefined);
  return Array.isArray(list?.sounds) ? list.sounds : [];
};

/** Whether a file (absolute) is a sound cut from a reference, by its receipt. */
export const fromReference = async (rt: Runtime, file: string): Promise<boolean> =>
  rt.fs.readText(file + EFFECT_RECEIPT).then((t) => (JSON.parse(t) as { source?: unknown }).source === 'reference', () => false);
