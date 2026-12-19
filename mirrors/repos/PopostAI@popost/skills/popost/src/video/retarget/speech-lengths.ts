/**
 * Which shots of a fill take their length from the speech of their clip ("follow", types.ts Follow), and the lengths
 * that gives them now. The reference's shot lengths are what the clips were asked for; once a clip is made, a shot that
 * sounds it lasts as long as it speaks. A run of footage shots over one clip (runs.ts) ends each of its segments at the
 * end of the last line the reference says in it (the receipt numbers the lines by their beats), and the last one at
 * the end of what the clip says; a segment no line ends in keeps the reference's length and the clip plays on through
 * it ("in": "continue"). A shot whose whole length a speaking window fills (an item that plays the shot through) lasts
 * as long as the window speaks. One take may be played by several of these (a full-frame shot for one line, a window
 * for the next): each then plays the lines the reference says in its shots and no more ("from", "until"), so that no
 * word is heard twice and nobody cuts the take into files. Windows of one take in shots in a row play it on: each after
 * the first starts where the shot before stopped it ("continues" on its track), ends after its own lines, and a shot no
 * line ends in keeps the reference's length while the take runs through it, so the mouth and the words are continuous
 * across the cuts. After a break (a shot that does not play the take) a use starts at its line. Shots without speech
 * keep the reference's rhythm.
 *
 * The lengths are worked out by the same settling the build does (timeline/follow.ts) on what the clips say
 * (project/said.ts), so the project as filled and as built agree frame for frame; when a clip is measured again or
 * made anew, the build follows it and the fill need not run again. Not with a voice-over: its lines are laid on frames
 * of the whole video, and a length that moves would move them out of place. Pure: retarget/clips.ts reads the files.
 */
import type { FootageInfo, Follow, Problem, Project, Segment, Track } from '../types';
import { settleProject, type SaidClip } from '../timeline/follow';
import { CONTINUE, soundingRuns, type FootageClock, type ShotRun } from './runs';

type Shot = Record<string, unknown>;
const rec = (s: unknown): Shot => (s && typeof s === 'object' ? (s as Shot) : {});
const two = (n: number): string => String(n).padStart(2, '0');
const speedOf = (s: Shot): number => (typeof s.speed === 'number' && s.speed > 0 ? s.speed : 1);

export interface SpeechLengthInput {
  shots: readonly unknown[];
  /** For each shot (from 0), the shot its segment starts with (blocks.ts). */
  blockOf: readonly number[];
  /** Each shot's length and first source frame as the fill has them before (project frames; frames of the clip). */
  lengths: readonly number[];
  ins: readonly (number | undefined)[];
  fps: number;
  /** The reference's caption beats and shot starts, in project frames on the reference's clock. */
  beats: readonly { start: number; end: number }[];
  refStarts: readonly number[];
  refTotal: number;
  footage?: Readonly<Record<string, FootageClock>>;
  /** What each clip with a speech receipt says, by its path in the plan (project/said.ts). */
  said?: Readonly<Record<string, SaidClip>>;
  beds?: readonly { shots: readonly [number, number] }[];
}

export interface SpeechLengths {
  /** By the first shot of a segment: how its length follows speech. */
  follow: ReadonlyMap<number, Follow>;
  /** First shots of segments that play the clip of the segment before on, written "in": "continue". */
  continues: ReadonlySet<number>;
  /** Files whose lines the following segments play (their captions are placed by the line). */
  files: ReadonlySet<string>;
  /** Each shot's length now. */
  lengths: number[];
  /** By shot: the items (by index) whose window plays its take on from the shot before ("continues" on the track). */
  playsOn: ReadonlyMap<number, ReadonlySet<number>>;
}

const NONE: SpeechLengths = { follow: new Map(), continues: new Set(), files: new Set(), lengths: [], playsOn: new Map() };

/** The beat of a clip's line j (from 0), heard or asked. */
const beatOf = (said: SaidClip, j: number): number | undefined => (said.lines[j] ?? said.asked[j])?.beat;

/** The segments (by first shot) of a run, in order. */
const blocksOf = (run: ShotRun, blockOf: readonly number[]): number[] => [...new Set(blockOf.slice(run.first, run.last + 1))];

/** The shots of the segment that starts with shot b. */
const shotsOf = (b: number, blockOf: readonly number[]): number[] => blockOf.flatMap((x, k) => (x === b ? [k] : []));

/** How each segment of a run follows its clip: to the end of the last line the reference says in it, the last to the end. */
const runFollows = (o: SpeechLengthInput, run: ShotRun, said: SaidClip, lastOfClip: boolean, played = 0): Map<number, Follow> => {
  const blocks = blocksOf(run, o.blockOf);
  const spanOf = (b: number): [number, number] => {
    const ks = shotsOf(b, o.blockOf);
    return [o.refStarts[ks[0] as number] ?? 0, o.refStarts[(ks[ks.length - 1] as number) + 1] ?? o.refTotal];
  };
  // The line a segment owns: the reference says its beat in that segment's shots (the middle of the beat).
  const owner = (beat: number): number | undefined => {
    const b = o.beats[beat];
    if (!b) return undefined;
    const mid = (b.start + b.end) / 2;
    return blocks.find((x) => { const [a, e] = spanOf(x); return mid >= a && mid < e; });
  };
  const until = new Map<number, number>();
  said.lines.forEach((_l, j) => {
    const beat = beatOf(said, j), b = beat === undefined ? undefined : owner(beat);
    if (b !== undefined) until.set(b, Math.max(until.get(b) ?? 0, j + 1));
  });
  const out = new Map<number, Follow>();
  // played: the lines of the clip that shots before this run play (a window); the run starts at the line after them.
  let reached = played;
  blocks.forEach((b, i) => {
    const last = i === blocks.length - 1, u = Math.max(reached, until.get(b) ?? 0), from = i === 0 && played > 0 ? { from: played + 1 } : {};
    // The last segment of the clip's last run plays what is left to say; when nothing is, it keeps its length.
    if (last && lastOfClip) { if (reached < said.lines.length) out.set(b, from); }
    else if (u > reached) out.set(b, { ...from, until: u });
    reached = u;
  });
  return out;
};

/** The lines of a clip a group of following segments plays up to (a count): all of them when one follows to the end. */
const reachOf = (follow: ReadonlyMap<number, Follow>, said: SaidClip, before: number): number =>
  [...follow.values()].reduce((n, f) => Math.max(n, f.until ?? said.lines.length), before);

/** The last line (a count) the reference says in shot k, of a clip's lines by their beats; 0 when it says none there. */
const saidInShot = (o: SpeechLengthInput, k: number, said: SaidClip): number => {
  const a = o.refStarts[k] ?? 0, e = o.refStarts[k + 1] ?? o.refTotal;
  return said.lines.reduce((n, _l, j) => {
    const beat = beatOf(said, j), b = beat === undefined ? undefined : o.beats[beat];
    const mid = b ? (b.start + b.end) / 2 : undefined;
    return mid !== undefined && mid >= a && mid < e ? j + 1 : n;
  }, 0);
};

/**
 * How the shot a speaking window fills follows its clip. The only use of the clip follows it whole, from where the
 * window starts it. When other shots play the same take, the window plays its own lines: from the line after those
 * played before it, until the last line the reference says in its shot, or to the end when it is the last use.
 * Undefined: nothing can be said (the plan gave the window a frame to start at, or no line is the shot's), and the
 * shot keeps the reference's length.
 */
const windowFollow = (o: SpeechLengthInput, w: { k: number; j: number; file: string }, played: number, later: boolean): Follow | undefined => {
  const clip = 'shot-' + two(w.k + 1) + '-video-' + (w.j + 1), said = o.said?.[w.file] as SaidClip;
  const item = rec((rec(o.shots[w.k]).items as unknown[])[w.j]);
  if (played === 0 && !later) return { clip };
  if (typeof item.in === 'number') return later ? undefined : { clip };
  if (played >= said.lines.length) return undefined;
  const until = Math.max(played, saidInShot(o, w.k, said)), from = played > 0 ? { from: played + 1 } : {};
  if (!later) return { clip, ...from };
  return until > played ? { clip, ...from, until } : undefined;
};

/** A shot the speaking window of an item fills from its first frame to its last: the item's index. */
const speakingItem = (o: SpeechLengthInput, k: number): { j: number; file: string } | undefined => {
  const items = rec(o.shots[k]).items;
  if (!Array.isArray(items)) return undefined;
  for (const [j, raw] of items.entries()) {
    const item = rec(raw), file = item.video, span = item.span;
    const whole = !Array.isArray(span) || (Number(span[0]) === 0 && Number(span[1]) === 1);
    if (typeof file === 'string' && whole && item.audio !== false && o.said?.[file]?.lines.length && o.footage?.[file]) return { j, file };
  }
  return undefined;
};

const underBed = (o: SpeechLengthInput, k: number): boolean => (o.beds ?? []).some((b) => k >= b.shots[0] - 1 && k <= b.shots[1] - 1);

/** The segments that follow one clip together: a run of footage, or one shot a speaking window fills. */
interface Group { file: string; follow: Map<number, Follow>; continues: number[]; item?: { k: number; j: number; on?: true } }

/**
 * How a window that plays its take on from the shot before follows it: to the end of the last line the reference says
 * in its shot, the last use to the end of the take; undefined for a shot no line ends in (it keeps its length).
 */
const onFollow = (o: SpeechLengthInput, w: { k: number; j: number; file: string }, played: number, later: boolean): Follow | undefined => {
  const clip = 'shot-' + two(w.k + 1) + '-video-' + (w.j + 1), said = o.said?.[w.file] as SaidClip;
  if (!later) return played < said.lines.length ? { clip } : undefined;
  const until = Math.max(played, saidInShot(o, w.k, said));
  return until > played ? { clip, until } : undefined;
};

/** Which segments follow speech: runs of footage that sound a clip, and shots a speaking window fills. */
const groupsOf = (o: SpeechLengthInput): Group[] => {
  const out: Group[] = [];
  const runs = soundingRuns(o.shots, o.beds ?? []).filter((r) => o.said?.[r.file]?.lines.length && o.footage?.[r.file]);
  const windows = o.shots.flatMap((_s, k) => {
    if (o.blockOf[k] !== k || shotsOf(k, o.blockOf).length > 1 || underBed(o, k)) return [];
    const item = speakingItem(o, k);
    return item && !runs.some((r) => r.file === item.file && k >= r.first && k <= r.last) ? [{ k, ...item }] : [];
  });
  // In the order of the shots: what each use of a clip plays depends on the lines the uses before it played.
  const uses = [...runs.map((run) => ({ at: run.first, run })), ...windows.map((w) => ({ at: w.k, w }))].sort((a, b) => a.at - b.at);
  const played = new Map<string, number>();
  for (const use of uses) {
    const file = 'run' in use ? use.run.file : use.w.file, said = o.said?.[file] as SaidClip, before = played.get(file) ?? 0;
    const laterWindow = windows.some((w) => w.file === file && w.k > use.at);
    if ('run' in use) {
      const run = use.run, from = o.ins[run.first] ?? 0;
      const lastOfClip = !laterWindow && !runs.some((r) => r !== run && r.file === run.file && (o.ins[r.first] ?? 0) > from);
      // A run after a window of its clip starts at the line after the window's, unless the plan says where it starts.
      const follow = runFollows(o, run, said, lastOfClip, rec(o.shots[run.first]).in === undefined ? before : 0);
      if (follow.size) out.push({ file, follow, continues: blocksOf(run, o.blockOf).slice(1) });
      played.set(file, reachOf(follow, said, before));
      continue;
    }
    const w = use.w;
    if (out.some((g) => g.follow.has(w.k))) continue;
    const later = laterWindow || runs.some((r) => r.file === file && r.first > w.k);
    // The shot before plays the same take in a window too (or the plan says "in": "continue"): this window plays it on.
    // After a full-frame shot of the take a window starts at its line: the picture changes there anyway.
    const given = rec((rec(o.shots[w.k]).items as unknown[])[w.j]).in;
    const on = typeof given !== 'number' && (given === CONTINUE || windows.some((x) => x.file === file && x.k === w.k - 1));
    if (on) {
      const f = onFollow(o, w, before, later);
      out.push({ file, follow: new Map(f ? [[w.k, f]] : []), continues: [], item: { k: w.k, j: w.j, on: true } });
      if (f) played.set(file, reachOf(new Map([[w.k, f]]), said, before));
      continue;
    }
    const follow = windowFollow(o, w, before, later);
    if (!follow) continue;
    out.push({ file, follow: new Map([[w.k, follow]]), continues: [], item: { k: w.k, j: w.j } });
    played.set(file, reachOf(new Map([[w.k, follow]]), said, before));
  }
  return out;
};

const choose = (groups: readonly Group[]): { follow: Map<number, Follow>; continues: Set<number>; files: Set<string>; items: Map<number, { j: number; file: string; on?: true }> } => ({
  follow: new Map(groups.flatMap((g) => [...g.follow])),
  continues: new Set(groups.flatMap((g) => g.continues)),
  files: new Set(groups.map((g) => g.file)),
  items: new Map(groups.flatMap((g) => (g.item ? [[g.item.k, { j: g.item.j, file: g.file, ...(g.item.on ? { on: true as const } : {}) }] as const] : []))),
});

/** The segments of the fill reduced to what settling reads: lengths, clips, where they start, and how they follow. */
const sketch = (o: SpeechLengthInput, c: ReturnType<typeof choose>): Project => {
  const heads = [...new Set(o.blockOf)];
  const segments: Segment[] = heads.map((b) => {
    const s = rec(o.shots[b]), id = 'shot-' + two(b + 1), file = typeof s.footage === 'string' ? s.footage : undefined;
    const frames = shotsOf(b, o.blockOf).reduce((n, k) => n + (o.lengths[k] ?? 0), 0);
    const base = file ? { material: file, ...(c.continues.has(b) ? { continues: true as const } : { in: o.ins[b] ?? 0 }), ...(speedOf(s) !== 1 ? { speed: speedOf(s) } : {}) } : { color: '#000000' };
    const f = c.follow.get(b);
    return { id, ...(f ? { follow: f } : { frames: Math.max(1, frames) }), base };
  });
  const tracks: Track[] = [...c.items].map(([k, { j, file, on }]) => {
    const item = rec((rec(o.shots[k]).items as unknown[])[j]);
    return { id: 'shot-' + two(k + 1) + '-video-' + (j + 1), type: 'video', material: file, box: [0, 0, 1, 1], ...(on ? { continues: true as const } : typeof item.in === 'number' ? { in: item.in } : {}), ...(speedOf(item) !== 1 ? { speed: speedOf(item) } : {}), during: { segment: 'shot-' + two(k + 1) } };
  });
  const files = [...new Set([...segments.flatMap((s) => ('material' in s.base ? [s.base.material] : [])), ...[...c.items.values()].map((x) => x.file)])];
  return { version: 1, canvas: { width: 2, height: 2, fps: o.fps }, materials: files.map((f) => ({ id: f, kind: 'video' as const, file: f })), segments, tracks };
};

/** Each shot's length when its segment is n frames long: in proportion to what the shots had, the last taking the rest. */
const spread = (o: SpeechLengthInput, b: number, n: number, out: number[]): void => {
  const ks = shotsOf(b, o.blockOf), was = ks.reduce((x, k) => x + (o.lengths[k] ?? 0), 0);
  let used = 0;
  ks.forEach((k, i) => {
    const v = i === ks.length - 1 ? n - used : Math.max(1, Math.round(((o.lengths[k] ?? 0) * n) / Math.max(1, was)));
    out[k] = Math.max(1, v);
    used += out[k] as number;
  });
};

/**
 * The segments of a fill that follow speech and the lengths they have now; none when no shot sounds a clip whose lines
 * are known, or when settling refuses (the problems say why, as warnings: the fill keeps the reference's lengths).
 */
export const speechLengths = (o: SpeechLengthInput): SpeechLengths & { problems: Problem[] } => {
  const footage: Record<string, FootageInfo> = Object.fromEntries(Object.entries(o.footage ?? {}).map(([f, x]) => [f, { width: 2, height: 2, fps: x.fps, frames: x.frames, hasAudio: true }]));
  const problems: Problem[] = [];
  let groups = groupsOf(o);
  // A group settling refuses (a segment whose line was played before it starts, say) keeps the reference's lengths.
  for (;;) {
    const c = choose(groups);
    if (!c.follow.size) return { ...NONE, problems };
    const heads = [...new Set(o.blockOf)];
    const settled = settleProject(sketch(o, c), { footage, said: o.said ?? {} });
    const refused = settled.problems.find((p) => p.level === 'error');
    const k = refused ? Number(/^segments\[(\d+)\]/.exec(refused.at)?.[1]) : undefined;
    // A window that cannot play on is named by its track ("shot-07-video-1"): its group is the one of that shot.
    const shot = refused ? Number(/^tracks\.shot-(\d+)-video-/.exec(refused.at)?.[1]) - 1 : NaN;
    const group = k !== undefined && !Number.isNaN(k) ? groups.find((g) => g.follow.has(heads[k] as number) || g.continues.includes(heads[k] as number)) : groups.find((g) => g.item?.k === shot);
    if (refused && group) {
      problems.push({ level: 'warning', at: 'shots[' + (group.item?.k ?? heads[k as number] ?? 0) + ']', message: 'The shots that play "' + group.file + '" keep the reference\'s lengths: their lengths cannot follow its speech. ' + refused.message, fix: 'Look at where the shots start in the clip ("in") and what it says there; template fill gives them lengths of its speech once each line ends in the shot the reference says it in.' });
      groups = groups.filter((g) => g !== group);
      continue;
    }
    if (refused) return { ...NONE, problems: [...problems, { ...refused, level: 'warning' }] };
    const lengths = [...o.lengths];
    heads.forEach((b, i) => { if (c.follow.has(b) || c.continues.has(b)) spread(o, b, settled.project.segments[i]?.frames ?? 1, lengths); });
    const playsOn = new Map<number, Set<number>>();
    for (const [k, x] of c.items) if (x.on) playsOn.set(k, new Set([...(playsOn.get(k) ?? []), x.j]));
    return { follow: c.follow, continues: c.continues, files: c.files, lengths, playsOn, problems };
  }
};

/** "in": "continue" as video.json has it, in place of the flag the build reads (Base.continues). */
export const writtenProject = (project: Project): unknown => {
  if (!project.segments.some((s) => 'material' in s.base && s.base.continues)) return project;
  return {
    ...project,
    segments: project.segments.map((s) => {
      if (!('material' in s.base) || !s.base.continues) return s;
      const { continues: _c, ...rest } = s.base;
      return { ...s, base: { ...rest, in: CONTINUE } };
    }),
  };
};

/** A footage base that plays the clip of the segment before on ("in": "continue"), in place of a frame of its own. */
export const continuing = <B extends object>(base: B, yes: boolean): B => {
  if (!yes || !('material' in base)) return base;
  const { in: _in, ...rest } = base as B & { in?: number };
  return { ...rest, continues: true } as B;
};

/** The piecewise linear map from frames on one set of knots (shot starts and the end) to another. */
export const knotMap = (xs: readonly number[], ys: readonly number[]): ((frame: number) => number) => (frame) => {
  for (let k = 1; k < xs.length; k++) {
    const x0 = xs[k - 1] as number, x1 = xs[k] as number, y0 = ys[k - 1] as number, y1 = ys[k] as number;
    if (frame <= x1 || k === xs.length - 1) return x1 === x0 ? y1 : Math.round(y0 + ((frame - x0) * (y1 - y0)) / (x1 - x0));
  }
  return frame;
};

/** The fill's note on the lengths that follow speech: each such segment's length in the reference and now. */
export const followNote = (sl: SpeechLengths, blockOf: readonly number[], before: readonly number[], now: readonly number[], fps: number): string => {
  const s2 = (n: number): string => (n / fps).toFixed(2) + ' s';
  const sum = (xs: readonly number[], b: number): number => xs.reduce((n, x, k) => (blockOf[k] === b ? n + x : n), 0);
  const shots = [...sl.follow.keys()].map((b) => '"shot-' + two(b + 1) + '" ' + s2(sum(before, b)) + ' -> ' + s2(sum(now, b)));
  return sl.follow.size + ' segment(s) last as long as their clips speak ("follow" in video.json; the reference\'s length was only the estimate the clip was asked for): ' + shots.join(', ') + '. The build works their lengths out again from what the clips are heard to say, so a clip measured or made again needs no new fill; captions of the lines they say are placed by the line ("during": { "beat": n }).';
};
