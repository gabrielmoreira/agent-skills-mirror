/**
 * Music breaks: the moments a reference's music stops on purpose (a drop before the last hook, a tape stop between
 * sections), read from what describe measured (sound/measure.ts: the level every half second and the silences) in a
 * reference a listener heard music in. The re-make's bed stops there too: its track gets "gaps" (timeline/mix.ts),
 * unless the music plan turns them off (references/video-sound.md, "Music breaks"). Pure.
 *
 * A break is a measured silence, or a dip: one to three level steps (0.5 to 1.5 s) that each lie BREAK_DEPTH_DB or
 * more under the median level of the BREAK_AROUND_SECONDS before and after them. Not a break: anything in the first or
 * last BREAK_EDGE_SECONDS (intro, outro), anything outside the music the listener heard (its sections, when it gave
 * them), a quiet stretch longer than DIP_MAX_SECONDS, and a kind of break that comes more often than once every
 * BREAK_RARE_SECONDS (the gaps between the notes of a sparse music, the pauses of a voice over a quiet bed). In a
 * reference with speech (the listener heard some, or a confirmed speech kind other than none) only silences count: a
 * pause of the voice over a quiet bed is a dip too, so dips are left out and counted (dipsUnderSpeech).
 */
import { SILENCE_DB, type SoundMeasure } from './measure';

/**
 * silence: the sound stops altogether (a measured silence); dip: its level falls far under the music around it for a
 * moment. Seconds of the reference. depthDb: how far under the median level of the few seconds around it (for a
 * silence: at least that far, counted from the silence threshold).
 */
export interface MusicBreak { from: number; to: number; kind: 'silence' | 'dip'; depthDb: number }

/** How far under the music around it a moment lies to be a break, in dB. */
export const BREAK_DEPTH_DB = 12;
/** The music around a moment: the level steps of this many seconds before it and after it. */
export const BREAK_AROUND_SECONDS = 3;
/** A dip lasts one level step at least and this long at most; a longer quiet stretch is a part without music. */
export const DIP_MAX_SECONDS = 1.5;
/** The first and last seconds of a video are its intro and outro: a quiet start or end is not a break. */
export const BREAK_EDGE_SECONDS = 0.5;
/** Breaks are rare: a kind of break that comes more often than once every this many seconds is the texture of the sound. */
export const BREAK_RARE_SECONDS = 3;

/**
 * What the reading says of the music: whether a listener heard it, its sections when the listener gave them, and
 * whether the reference has speech (then dips are not breaks).
 */
export interface HeardMusic { music: string; sections?: readonly { from: number; to: number }[]; speech?: boolean }

/** The breaks of a reading, and the dips left out of them because the reference has speech. */
export interface BreaksRead { breaks: MusicBreak[]; dipsUnderSpeech: number }

/** Whether speech kinds say the reference has speech: any kind other than none (unknown is no answer). */
export const speaks = (kinds: readonly string[] | undefined): boolean => (kinds ?? []).some((k) => k !== 'none' && k !== 'unknown');

const r1 = (v: number): number => Math.round(v * 10) / 10;
const r2 = (v: number): number => Math.round(v * 100) / 100;

const median = (xs: readonly number[]): number | undefined => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : ((s[m - 1] as number) + (s[m] as number)) / 2;
};

/** The levels of the n steps before step a and the n steps after step b (steps a..b left out). */
const around = (db: readonly number[], a: number, b: number, n: number): number[] => [...db.slice(Math.max(0, a - n), a), ...db.slice(b + 1, b + 1 + n)];

/** Runs of consecutive true values, as [first, last] indices. */
const runsOf = (flags: readonly boolean[]): [number, number][] =>
  flags.reduce<[number, number][]>((out, on, i) => {
    if (!on) return out;
    const last = out[out.length - 1];
    return last && last[1] === i - 1 ? [...out.slice(0, -1), [last[0], i]] : [...out, [i, i]];
  }, []);

const silenceBreaks = (silences: readonly [number, number][], db: readonly number[], step: number, n: number): MusicBreak[] =>
  silences.flatMap(([from, to]): MusicBreak[] => {
    const a = Math.floor(from / step), b = Math.max(a, Math.ceil(to / step) - 1);
    const level = median(around(db, a, b, n));
    return level !== undefined && level - SILENCE_DB >= BREAK_DEPTH_DB ? [{ from, to, kind: 'silence', depthDb: r1(level - SILENCE_DB) }] : [];
  });

const dipBreaks = (db: readonly number[], step: number, n: number, seconds: number): MusicBreak[] => {
  const low = db.map((v, i) => { const m = median(around(db, i, i, n)); return m !== undefined && m - v >= BREAK_DEPTH_DB; });
  return runsOf(low).flatMap(([a, b]): MusicBreak[] => {
    if ((b - a + 1) * step > DIP_MAX_SECONDS + 1e-9) return [];
    const level = median(around(db, a, b, n)), steps = db.slice(a, b + 1);
    if (level === undefined || level - Math.max(...steps) < BREAK_DEPTH_DB) return [];
    return [{ from: r2(a * step), to: r2(Math.min(seconds, (b + 1) * step)), kind: 'dip', depthDb: r1(level - Math.min(...steps)) }];
  });
};

/** Where the music may break: the video less its edges, and within the sections the listener heard, when it gave them. */
const musicSpan = (seconds: number, sections: HeardMusic['sections']): [number, number] => {
  const start = sections?.length ? Math.min(...sections.map((s) => s.from)) - BREAK_EDGE_SECONDS : 0;
  const end = sections?.length ? Math.max(...sections.map((s) => s.to)) + BREAK_EDGE_SECONDS : seconds;
  return [Math.max(BREAK_EDGE_SECONDS, start), Math.min(seconds - BREAK_EDGE_SECONDS, end)];
};

/** The breaks of one kind inside the music, or none when they come too often to be stops. */
const rare = (list: readonly MusicBreak[], [start, end]: [number, number]): MusicBreak[] => {
  const inside = list.filter((b) => b.from >= start && b.to <= end);
  return inside.length <= Math.max(1, Math.floor((end - start) / BREAK_RARE_SECONDS)) ? inside : [];
};

const overlaps = (b: MusicBreak, spans: readonly [number, number][]): boolean => spans.some(([a, z]) => Math.min(z, b.to) > Math.max(a, b.from));

/**
 * The music breaks of a reference, in time order: none unless a listener heard music (music "yes"); only silences,
 * with the dips counted apart, when it has speech. measured may be partial (a reading written by hand): what is
 * missing gives no break.
 */
export const readMusicBreaks = (measured: Partial<SoundMeasure> | undefined, heard: HeardMusic): BreaksRead => {
  const seconds = measured?.seconds ?? 0, db = measured?.level?.db ?? [], step = measured?.level?.step ?? 0.5;
  if (heard.music !== 'yes' || !(seconds > 2 * BREAK_EDGE_SECONDS) || !(step > 0)) return { breaks: [], dipsUnderSpeech: 0 };
  const n = Math.max(1, Math.round(BREAK_AROUND_SECONDS / step)), span = musicSpan(seconds, heard.sections);
  const silences = measured?.silences ?? [];
  const quiet = rare(silenceBreaks(silences, db, step, n), span);
  const dips = rare(dipBreaks(db, step, n, seconds).filter((d) => !overlaps(d, silences)), span);
  if (heard.speech) return { breaks: quiet, dipsUnderSpeech: dips.length };
  return { breaks: [...quiet, ...dips].sort((a, b) => a.from - b.from), dipsUnderSpeech: 0 };
};

export const musicBreaksOf = (measured: Partial<SoundMeasure> | undefined, heard: HeardMusic): MusicBreak[] => readMusicBreaks(measured, heard).breaks;

const s1 = (v: number): string => v.toFixed(1);

/** The breaks in words: "39.3-40.0 s (silence), 12.0-12.5 s (dip, 15 dB)". */
export const breaksSaid = (breaks: readonly MusicBreak[]): string =>
  breaks.map((b) => s1(b.from) + '-' + s1(b.to) + ' s (' + (b.kind === 'silence' ? 'silence' : 'dip, ' + Math.round(b.depthDb) + ' dB') + ')').join(', ');

/** The sentence of the default plan about the breaks. */
export const breaksSentence = (breaks: readonly MusicBreak[]): string =>
  'Music: the reference\'s music stops at ' + breaksSaid(breaks) + '; the bed stops there too (its "gaps"), unless the user wants it to play straight through (popost video music plan --breaks none).';

/** Why dips were left out: the reference has speech. */
export const speechNote = (dips: number): string =>
  (dips === 1 ? '1 dip of its level is' : dips + ' dips of its level are') + ' not taken for music breaks, because the reference has speech and a pause of the voice over a quiet bed looks the same; only full silences count';

/** What the default plan says of the breaks and of the dips left out under speech; undefined when there is neither. */
export const breaksSays = (breaks: readonly MusicBreak[], dipsUnderSpeech = 0): string | undefined => {
  const note = dipsUnderSpeech > 0 ? speechNote(dipsUnderSpeech) : '';
  if (breaks.length) return breaksSentence(breaks) + (note ? ' ' + note.charAt(0).toUpperCase() + note.slice(1) + '.' : '');
  return note ? 'Music: ' + note + ', and the reference has none: the bed plays straight through.' : undefined;
};

/**
 * The gaps of the re-make's bed for these breaks (seconds of the reference), in seconds of the video. map: the re-flow
 * of a fill re-timed to its spoken lines (project frames of the reference to project frames of the video): each gap
 * keeps its length and ends where the reference's music comes back, moved with the shots. Without it the reference's
 * times stand. total: the video's length; a gap is cut there.
 */
export const gapsOf = (breaks: readonly { from: number; to: number }[], o: { fps: number; map?: (frame: number) => number; total?: number }): [number, number][] =>
  breaks.flatMap((b): [number, number][] => {
    const end = o.map ? o.map(Math.round(b.to * o.fps)) / o.fps : b.to;
    const from = r2(Math.max(0, end - (b.to - b.from))), to = r2(o.total !== undefined ? Math.min(o.total, end) : end);
    return to > from ? [[from, to]] : [];
  });
