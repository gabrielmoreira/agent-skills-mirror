/**
 * One take for a run of shots in which the same person talks on. A list that orders one speaking clip per shot pays
 * for a lead, a tail and a rounding to whole seconds in every clip, forces a sentence that crosses a cut into one of
 * two clips, and gets a new take at every join: another look, another light, another voice. So the speaking clips of
 * a list are grouped here before anything is paid for: clips that follow one another in the reference, said by the
 * same person in the same sitting, become one request whose lines are all their lines in order. A fill then plays
 * that one file in every shot of the run (retarget/speech-lengths.ts gives each shot its own lines and plays the
 * take on through the cuts), and what a shot shows around the person is its items' business, not a new clip.
 *
 * A run ends where the next speaking clip is another person's or another sitting's, where a beat between them is not
 * theirs (a narrator, another clip), where the reference is silent for more than PAUSE_CUT, and at a clip that has
 * to be a call of its own: one that is made or agreed already, one made from frames or reference clips, one with
 * several speakers or lines off camera, and one that says so ("ownTake": the reason).
 *
 * A take longer than the model's longest clip is cut into parts, each as long as fits: between two sentences, by
 * preference where the reference pauses or cuts, never inside a line. The seconds of a take are what its lines need
 * (speech-budget.ts). A list in which nothing is joined or cut comes back as it was, the same objects: nothing that
 * was made or priced changes its request. Pure.
 */
import { error, warning } from '../project/check-common';
import type { Problem } from '../types';
import { isDialogue, type BeatTimes, type DialogueSpeech, type SpeechLine } from './dialogue';
import { sittingIdOf } from './sitting';
import { speechBudget, type MeasuredPace } from './speech-budget';

/** The reference is silent for longer than this between two clips (seconds): the person stopped talking, and the take ends. */
export const PAUSE_CUT = 1;
/** A silence of the reference at least this long between two lines is a pause a take may be cut in (seconds). */
export const PAUSE_HEARD = 0.3;
/** A cut at a pause or a reference cut is preferred while the part keeps this share of the longest that fits. */
export const PREFER_SHARE = 0.75;
/** The longest clip a list may ask for when no model says its own (the bound of "seconds" in a request). */
export const LIST_LONGEST = 30;
/** A first line that begins later than this after its shot does (seconds) makes the take start with the line. */
const LATE_START = 0.5;

/** The longest clip the model makes, and the shortest; from: the model's own entry, the caller's number, or the list's bound. */
export interface TakeLimit { seconds: number; least?: number; from: 'model' | 'asked' | 'list' }

/** The fields of a request the grouping reads; everything else is carried along untouched. */
export interface TakeRequest {
  file?: unknown; prompt?: unknown; seconds?: unknown; cast?: unknown; speech?: unknown; sitting?: unknown; aspect?: unknown; sound?: unknown;
  products?: unknown; anchor?: unknown; firstFrame?: unknown; lastFrame?: unknown; continues?: unknown; videos?: unknown; audios?: unknown;
  /** Why this clip stays a call of its own (each shot another outfit, another place): it is never joined to its neighbours. */
  ownTake?: unknown;
  /** The shots the clip cuts between (shot-list.ts). */
  shots?: unknown;
  note?: unknown;
}

/** How one shot plays a take: its lines of the take (from 1), or the take running on through a shot no line ends in. */
export interface TakeUse { shot: number; file: string; from?: number; until?: number; on?: true }

export interface Take {
  file: string;
  /** The files of the list whose lines it says (one: a clip that was cut, or left as it was). */
  of: string[];
  /** First and last shot (from 1) and beat. */
  shots: [number, number];
  beats: [number, number];
  lines: number;
  seconds: number;
  /** Why it ends where it does when the run goes on: the model's longest clip, cut at a sentence, a pause or a reference cut; 'line': no sentence ended in reach. */
  cut?: 'sentence' | 'pause' | 'shot' | 'line';
}

/** Two speaking clips next to one another in the reference that stay apart, and why. */
export interface Apart { before: string; after: string; why: string }

export interface TakePlan {
  /** The list with its takes in place of the clips they join or cut; the same array when nothing changed. */
  requests: readonly unknown[];
  changed: boolean;
  takes: Take[];
  uses: TakeUse[];
  apart: Apart[];
  /** Seconds the speaking clips were ordered for, and are now. */
  before: number;
  after: number;
  limit: TakeLimit;
  problems: Problem[];
}

interface Clip { index: number; request: TakeRequest; speech: DialogueSpeech; file: string; first: number; last: number; fixed?: string }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const VIDEO = /\.(mp4|mov|webm)$/i;
const list = (v: unknown): string => JSON.stringify(Array.isArray(v) ? [...v].map(String).sort() : []);
const r1 = (v: number): number => Math.round(v * 10) / 10;

/** A line that ends a sentence, and one that ends in the middle of one (a comma, a colon, a dash); else neither is known. */
const ENDS = /[.!?。！？…~～]+["'”’」』）)\]]*\s*$/u;
const RUNS_ON = /[,，、;；:：—–-]+["'”’」』）)\]]*\s*$/u;

/** The speaking clips of a list that name beats of the template, in the reference's order; fixed: why one is a call of its own. */
const clipsOf = (requests: readonly unknown[], times: BeatTimes, settled: ReadonlySet<string>): Clip[] =>
  requests.flatMap((r, index): Clip[] => {
    if (!isRecord(r) || typeof r.file !== 'string' || !VIDEO.test(r.file) || !isDialogue(r.speech)) return [];
    const speech = r.speech, beats = speech.lines.map((l) => (l && Number.isInteger(l.beat) && times.beats[l.beat as number] ? (l.beat as number) : undefined));
    if (!beats.length || beats.some((b) => b === undefined)) return [];
    const mine = beats as number[], speakers = new Set(speech.lines.map((l) => l.speaker));
    const fixed = typeof r.ownTake === 'string' && r.ownTake.trim() ? 'it says so ("ownTake": ' + JSON.stringify(r.ownTake.trim()) + ')'
      : settled.has(r.file) ? 'it is made or agreed already'
        : Array.isArray(r.shots) ? 'it has a shot list of its own ("shots")'
        : r.firstFrame !== undefined || r.lastFrame !== undefined || r.continues !== undefined ? 'it is made from a frame'
          : (Array.isArray(r.videos) && r.videos.length) || (Array.isArray(r.audios) && r.audios.length) ? 'it follows a reference clip or sound'
            : speakers.size !== 1 || speech.lines.some((l) => l.offscreen) ? 'several people speak in it, or someone off camera'
              : mine.some((b, i) => i > 0 && b <= (mine[i - 1] as number)) ? 'its lines are not in the order of the beats' : undefined;
    return [{ index, request: r as TakeRequest, speech, file: r.file, first: Math.min(...mine), last: Math.max(...mine), ...(fixed ? { fixed } : {}) }];
  }).sort((a, b) => a.first - b.first);

/** Why clip b does not go on in the take of clip a; undefined when it does. */
const apartWhy = (a: Clip, b: Clip, times: BeatTimes): string | undefined => {
  if (a.fixed) return a.file + ' is a call of its own: ' + a.fixed;
  if (b.fixed) return b.file + ' is a call of its own: ' + b.fixed;
  if (a.speech.lines[0]?.speaker !== b.speech.lines[0]?.speaker || list(a.request.cast) !== list(b.request.cast)) return 'another person speaks';
  if (isRecord(a.request.sitting) && typeof a.request.sitting.apart === 'string') return a.file + ' shares no sitting ("apart")';
  if (isRecord(b.request.sitting) && typeof b.request.sitting.apart === 'string') return b.file + ' shares no sitting ("apart")';
  if (sittingIdOf(a.request) !== sittingIdOf(b.request)) return 'another sitting (place, outfit or light)';
  const same = (k: 'aspect' | 'sound' | 'anchor'): boolean => JSON.stringify(a.request[k] ?? null) === JSON.stringify(b.request[k] ?? null);
  if (a.speech.language !== b.speech.language || !same('aspect') || !same('sound') || !same('anchor') || list(a.request.products) !== list(b.request.products) || JSON.stringify([a.speech.pace ?? null, a.speech.paceAsked ?? null]) !== JSON.stringify([b.speech.pace ?? null, b.speech.paceAsked ?? null]))
    return 'the two are asked for differently (language, aspect, sound, products, anchor or pace)';
  if (b.first !== a.last + 1) return b.first <= a.last ? 'their beats are interleaved' : 'beat' + (b.first - a.last === 2 ? ' ' + (a.last + 1) + ' between them is' : 's ' + (a.last + 1) + ' to ' + (b.first - 1) + ' between them are') + ' not theirs';
  const gap = ((times.beats[b.first]?.start ?? 0) - (times.beats[a.last]?.end ?? 0)) / times.fps;
  return gap > PAUSE_CUT ? 'the reference is silent for ' + r1(gap) + ' s between them' : undefined;
};

const shotAt = (shots: readonly number[], frame: number): number => Math.max(0, shots.reduce((k, start, i) => (start <= frame ? i : k), 0));
const shotOfBeat = (times: BeatTimes, beat: number): number => { const b = times.beats[beat]; return shotAt(times.shots, b ? Math.floor((b.start + b.end) / 2) : 0); };

interface Ctx { times: BeatTimes; limit: TakeLimit; measured?: readonly MeasuredPace[] }

/** The speech of lines i..j of a run as one clip says it, and the whole seconds it needs. */
const partSpeech = (base: DialogueSpeech, lines: readonly SpeechLine[], c: Ctx): DialogueSpeech => {
  const { shot: _s, start: _z, lines: _l, ...rest } = base;
  const first = c.times.beats[lines[0]?.beat as number], shot = first ? c.times.shots[shotAt(c.times.shots, first.start)] ?? 0 : 0;
  // A first line that begins well into its shot: the clip starts with the line, or it would open on seconds of silence.
  return { ...rest, lines: [...lines], ...(first && (first.start - shot) / c.times.fps > LATE_START ? { start: 'line' as const } : {}) };
};
const needOf = (base: DialogueSpeech, lines: readonly SpeechLine[], c: Ctx): number =>
  speechBudget(partSpeech(base, lines, c), { times: c.times, ...(c.measured ? { measured: c.measured } : {}) })?.needs ?? Infinity;

/** Where a run may be cut after its line j: at the end of a sentence, in a pause of the reference, at a cut of the reference. */
const cutAfter = (lines: readonly SpeechLine[], j: number, times: BeatTimes): { ok: boolean; pause: boolean; shot: boolean } => {
  const text = String(lines[j]?.text ?? ''), a = times.beats[lines[j]?.beat as number], b = times.beats[lines[j + 1]?.beat as number];
  const pause = a !== undefined && b !== undefined && (b.start - a.end) / times.fps >= PAUSE_HEARD;
  const shot = a !== undefined && b !== undefined && shotAt(times.shots, Math.floor((a.start + a.end) / 2)) !== shotAt(times.shots, Math.floor((b.start + b.end) / 2));
  // Lines written without punctuation: the reference's own pause or cut says where a sentence may end.
  return { ok: ENDS.test(text) || (!RUNS_ON.test(text) && (pause || shot)), pause, shot };
};

/** The parts of a run of lines, each within the limit: [first line, last line, why it ends there]. */
const partsOf = (base: DialogueSpeech, lines: readonly SpeechLine[], c: Ctx, problems: Problem[], at: string): [number, number, Take['cut']?][] => {
  const out: [number, number, Take['cut']?][] = [];
  let i = 0;
  while (i < lines.length) {
    const fits = (j: number): boolean => needOf(base, lines.slice(i, j + 1), c) <= c.limit.seconds;
    if (fits(lines.length - 1)) { out.push([i, lines.length - 1]); break; }
    let far = i;
    while (far + 1 < lines.length && fits(far + 1)) far++;
    if (!fits(i)) problems.push(warning(at, 'The line ' + JSON.stringify(lines[i]?.text) + ' (beat ' + lines[i]?.beat + ') needs ' + needOf(base, lines.slice(i, i + 1), c) + ' s by itself, more than the model\'s longest clip (' + c.limit.seconds + ' s).', 'Shorten the line or give part of it to the beat before or after: a line is never cut.'));
    const places = Array.from({ length: far - i + 1 }, (_x, q) => i + q).map((j) => ({ j, ...cutAfter(lines, j, c.times) })).filter((p) => p.ok);
    const longest = places[places.length - 1];
    if (!longest) { out.push([i, far, 'line']); i = far + 1; continue; }
    const least = needOf(base, lines.slice(i, longest.j + 1), c) * PREFER_SHARE;
    const liked = places.filter((p) => (p.pause || p.shot) && needOf(base, lines.slice(i, p.j + 1), c) >= least).pop() ?? longest;
    out.push([i, liked.j, liked.shot ? 'shot' : liked.pause ? 'pause' : 'sentence']);
    i = liked.j + 1;
  }
  return out;
};

/** A file name for the nth part of a clip that was cut: "assets/host.mp4" -> "assets/host-2.mp4", free in the list. */
const partFile = (file: string, n: number, taken: ReadonlySet<string>): string => {
  const dot = file.lastIndexOf('.'), stem = file.slice(0, dot), ext = file.slice(dot);
  let name = stem + '-' + n + ext;
  for (let k = n + 1; taken.has(name); k++) name = stem + '-' + k + ext;
  return name;
};

/** How the shots of a take play it: each the lines the reference says in it, a shot no line ends in the take running on. */
export const usesOf = (file: string, lines: readonly SpeechLine[], times: BeatTimes): TakeUse[] => {
  const shots = lines.map((l) => shotOfBeat(times, l.beat as number));
  const first = shots[0] ?? 0, last = shots[shots.length - 1] ?? first;
  return Array.from({ length: last - first + 1 }, (_x, q) => first + q).map((k): TakeUse => {
    const mine = shots.flatMap((s, j) => (s === k ? [j + 1] : []));
    return mine.length ? { shot: k + 1, file, from: mine[0] as number, until: mine[mine.length - 1] as number } : { shot: k + 1, file, on: true };
  });
};

/** The runs of the clips: each clip with the clips that go on in its take. */
const runsOf = (clips: readonly Clip[], times: BeatTimes): { runs: Clip[][]; apart: Apart[] } => {
  const runs: Clip[][] = [], apart: Apart[] = [];
  clips.forEach((c, i) => {
    const before = clips[i - 1], why = before ? apartWhy(before, c, times) : 'first';
    if (before && why === undefined) (runs[runs.length - 1] as Clip[]).push(c);
    else { runs.push([c]); if (before && why) apart.push({ before: before.file, after: c.file, why }); }
  });
  return { runs, apart };
};

/**
 * The takes of a list. times: the template's; limit: the model's longest clip; settled: the files of the list that
 * are made or agreed already (never regrouped); measured: how fast the project's speakers were heard to speak.
 */
export const planTakes = (requests: readonly unknown[], o: { times: BeatTimes; limit: TakeLimit; settled?: ReadonlySet<string>; measured?: readonly MeasuredPace[] }): TakePlan => {
  const c: Ctx = { times: o.times, limit: o.limit, ...(o.measured ? { measured: o.measured } : {}) };
  const clips = clipsOf(requests, o.times, o.settled ?? new Set());
  const { runs, apart } = runsOf(clips, o.times);
  const problems: Problem[] = [], takes: Take[] = [], uses: TakeUse[] = [];
  const taken = new Set(requests.flatMap((r) => (isRecord(r) && typeof r.file === 'string' ? [r.file] : [])));
  const replaced = new Map<number, unknown[]>();
  const secondsOf = (r: TakeRequest): number => (typeof r.seconds === 'number' ? r.seconds : 0);
  const before = clips.reduce((n, x) => n + secondsOf(x.request), 0);
  for (const run of runs) {
    const head = run[0] as Clip, lines = run.flatMap((x) => x.speech.lines), owner = run.flatMap((x) => x.speech.lines.map(() => x));
    const place = (file: string, part: readonly SpeechLine[], seconds: number, of: string[], cut?: Take['cut']): void => {
      const bs = part.map((l) => l.beat as number);
      takes.push({ file, of, shots: [shotOfBeat(o.times, bs[0] as number) + 1, shotOfBeat(o.times, bs[bs.length - 1] as number) + 1], beats: [bs[0] as number, bs[bs.length - 1] as number], lines: part.length, seconds, ...(cut ? { cut } : {}) });
      uses.push(...usesOf(file, part, o.times));
    };
    // A clip that is a call of its own, and a single clip its model can make: left exactly as it was written.
    const parts = head.fixed ? [[0, lines.length - 1] as [number, number]] : partsOf(head.speech, lines, c, problems, '[' + head.index + '].speech.lines');
    if (run.length === 1 && parts.length === 1) { place(head.file, lines, secondsOf(head.request), [head.file]); continue; }
    const used = new Set<string>();
    const made = parts.map(([i, j, cut]) => {
      const part = lines.slice(i, j + 1), from = owner[i] as Clip, of = [...new Set(owner.slice(i, j + 1).map((x) => x.file))];
      const file = used.has(from.file) ? partFile(from.file, 2, new Set([...taken, ...used])) : from.file;
      used.add(file);
      const seconds = Math.max(o.limit.least ?? 1, needOf(head.speech, part, c));
      place(file, part, seconds, of, cut);
      return { ...from.request, file, seconds, speech: partSpeech(head.speech, part, c) };
    });
    run.forEach((x, k) => replaced.set(x.index, k === 0 ? made : []));
  }
  const changed = replaced.size > 0;
  const out = changed ? requests.flatMap((r, i) => replaced.get(i) ?? [r]) : requests;
  const after = takes.reduce((n, t) => n + t.seconds, 0);
  return { requests: out, changed, takes, uses, apart, before, after, limit: o.limit, problems };
};

const TAKES_COMMAND = 'popost video takes <requests.json> --template <template> --out <project> --write <new list>';

/**
 * What a list is told that orders several clips where one take would do: named with the shots, the seconds either way
 * and the command that writes the takes. An error when the model's longest clip is known (the list is refused before
 * anything is paid for), else a warning. A list that is already in takes says nothing.
 */
export const takeProblems = (requests: unknown, o: { times?: BeatTimes; limit?: TakeLimit; settled?: ReadonlySet<string>; measured?: readonly MeasuredPace[] }): Problem[] => {
  if (!Array.isArray(requests) || !o.times) return [];
  const limit = o.limit ?? { seconds: LIST_LONGEST, from: 'list' as const };
  const plan = planTakes(requests, { times: o.times, limit, ...(o.settled ? { settled: o.settled } : {}), ...(o.measured ? { measured: o.measured } : {}) });
  const joined = plan.takes.filter((t) => t.of.length > 1);
  if (!joined.length) return [];
  const files = new Set(joined.flatMap((t) => t.of));
  const named = joined.slice(0, 4).map((t) => 'shots ' + t.shots[0] + ' to ' + t.shots[1] + ' (' + t.of.length + ' clips, ' + t.seconds + ' s as one)').join('; ');
  const level = limit.from === 'list' ? warning : error;
  return [level('speech', files.size + ' speaking clips are ordered apart for shots in which the same person talks on in the same sitting: ' + named + (joined.length > 4 ? '; and ' + (joined.length - 4) + ' more' : '') + '. The list orders ' + plan.before + ' s of speaking clips; in takes it is ' + plan.after + ' s. Every clip of its own has its own lead, tail and whole seconds, and every join between two is a new take: the look, the light and the voice drift.',
    'Make one take per run: ' + TAKES_COMMAND + ' joins them (and cuts a take longer than the model\'s longest clip, ' + limit.seconds + ' s, between sentences), and says which lines each shot plays; name the take\'s file in every shot of its run (video-performers.md, "One take per run"). A clip that must stay a call of its own (another outfit or place in each shot) says why: "ownTake": "<the reason>".')];
};
