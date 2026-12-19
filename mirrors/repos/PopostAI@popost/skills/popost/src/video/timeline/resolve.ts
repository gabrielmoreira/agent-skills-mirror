/**
 * Project -> Resolved: absolute frames for segments, transitions, items and audio, every default filled in.
 * The frame conventions are those in the header of types.ts.
 */
import type {
  FootageFacts, FootageInfo, FootageSpec, Material, Project, Resolved, ResolvedAudio, ResolvedBase, ResolvedFootage, ResolvedItem,
  ResolvedPlay, ResolvedSegment, ResolvedTransition, Segment, SoundMode, TransitionSpec,
} from '../types';
import { checkProject, formatProblems } from '../project/check';
import { TRANSITION_DEFAULTS, transitionFrames } from '../presets/transition';
import { fillColor, isGradient } from '../presets/fill';
import { fullMove } from '../presets/camera';
import { spanFrames, timelineOf, wholeVideo, type Timeline } from './spans';
import { focusOf, resolveItems } from './items';
import { sequenceKey, sequenceLength } from './footage';
import { duckOf, givingWay, heardSpan, joinSpans, SFX_DUCK_DB, withGaps } from './mix';
import { trackWords, type TrackWords, type WordsTable } from './words';

export { resolveMotion } from './items';
export type { WordsTable } from './words';

/** What the build step read from each video material's file, by material id (types.ts FootageInfo). */
export type FootageTable = Readonly<Record<string, FootageInfo>>;

interface Ctx { project: Project; tl: Timeline; materials: ReadonlyMap<string, Material>; fps: number; footage: FootageTable }

/** A material's file as a URL path relative to the project directory ("assets/a.webp"). */
export const materialSrc = (m: Material | undefined): string => {
  if (!m?.file) throw new Error('resolve: material "' + (m?.id ?? '?') + '" has no file. Set "file" on the material.');
  return m.file.replace(/\\/g, '/').split('/').filter((p) => p !== '' && p !== '.').join('/');
};

const material = (ctx: Ctx, id: string): Material | undefined => ctx.materials.get(id);

const factsOf = (ctx: Ctx, id: string): FootageFacts => {
  const f = ctx.footage[id];
  if (!f || 'error' in f)
    throw new Error('resolve: video material "' + id + '" needs the frame rate and frame count of its file' + (f ? ' (' + f.error + ')' : '') +
      '. buildPage reads them with probe(); a direct caller passes them: resolve(project, { "' + id + '": { width, height, fps, frames, hasAudio } }).');
  return f;
};

const playOf = (spec: FootageSpec, id: string, start: number): ResolvedPlay => ({ material: id, start, in: spec.in ?? 0, speed: spec.speed ?? 1, ...(spec.resample === 'interpolate' ? { resample: 'interpolate' as const } : {}) });

export const resolveTransition = (spec: TransitionSpec | undefined, boundary: number, fps: number): ResolvedTransition | undefined => {
  if (!spec || spec.transition === 'cut') return undefined;
  const kind = spec.transition;
  const d = TRANSITION_DEFAULTS[kind];
  const frames = spec.frames ?? transitionFrames(kind, fps);
  const side = spec.side ?? 'both';
  // The span straddles the boundary, or lies wholly after it ('after') or before it ('before'): header of types.ts.
  const a = side === 'both' ? boundary - Math.floor(frames / 2) : side === 'after' ? boundary : boundary - frames;
  return {
    kind,
    a,
    frames,
    boundary,
    direction: spec.direction ?? d.direction,
    mode: spec.mode ?? d.mode,
    via: spec.via ?? d.via,
    // A one-sided effect settles ('after') or builds up ('before') by default.
    ease: spec.ease ?? (side === 'after' ? 'out' : side === 'before' ? 'in' : d.ease),
    side,
    strength: spec.strength ?? 1,
  };
};

/** A scene's clock against the video's, when it was written for another length: "planned" seconds over frames. */
const clockRate = (planned: number | undefined, frames: number, fps: number): { rate?: number } =>
  planned !== undefined && frames > 0 ? { rate: (planned * fps) / frames } : {};

const resolveBase = (ctx: Ctx, s: Segment, start: number, frames: number): ResolvedBase => {
  if ('color' in s.base) return { kind: 'color', color: fillColor(s.base.color), ...(isGradient(s.base.color) ? { gradient: s.base.color } : {}) };
  if ('material' in s.base) {
    const m = material(ctx, s.base.material);
    const cam = s.base.camera;
    const rate = cam && !('moves' in cam) ? cam : {};
    const moves = cam && 'moves' in cam ? { moves: cam.moves.map((mv) => fullMove(mv, start)) } : {};
    const g = s.base.ground;
    const ground = g === undefined ? {} : { ground: { color: fillColor(g), ...(isGradient(g) ? { gradient: g } : {}) } };
    const o = s.base.overlay;
    const overlay = o ? { overlay: { src: o.scene.replace(/\\/g, '/'), ...(o.slots ? { slots: o.slots } : {}), ...(o.offset !== undefined ? { offset: o.offset } : {}), ...clockRate(o.planned, frames, ctx.fps) } } : {};
    const view = { fit: s.base.fit ?? 'cover', ...ground, zoom: rate.zoom ?? 0, pan: rate.pan ?? [0, 0], ...moves, ...focusOf(s.base.focus), ...overlay } as const;
    if (m?.kind === 'video') return { kind: 'video', play: playOf(s.base, m.id, start), ...view };
    return { kind: 'image', src: materialSrc(m), ...view };
  }
  if (!('scene' in s.base)) throw new Error('resolve: segment "' + s.id + '" has no base.');
  return { kind: 'scene', src: s.base.scene.replace(/\\/g, '/'), ...(s.base.slots ? { slots: s.base.slots } : {}), ...(s.base.offset !== undefined ? { offset: s.base.offset } : {}), ...clockRate(s.base.planned, frames, ctx.fps) };
};

const resolveSegment = (ctx: Ctx, s: Segment, k: number): ResolvedSegment => {
  const start = ctx.tl.starts[k] ?? 0;
  const transition = k === 0 ? undefined : resolveTransition(s.in, start, ctx.fps);
  return { id: s.id, index: k, start, end: start + (ctx.tl.lengths[k] ?? 0), base: resolveBase(ctx, s, start, ctx.tl.lengths[k] ?? 0), ...(transition ? { transition } : {}) };
};

/** An audio track on the timeline, with what the mix needs to know of it. */
interface TrackSound { sound: ResolvedAudio; role?: 'voice' | 'music' | 'sfx'; bed: boolean; fixed: boolean; lines: [number, number][]; material: string; lead: boolean; gaps: [number, number][] }

const trackSounds = (ctx: Ctx): TrackSound[] =>
  ctx.project.tracks.flatMap((t): TrackSound[] => {
    if (t.type !== 'audio') return [];
    const span = t.during ? spanFrames(ctx.tl, t.during) : wholeVideo(ctx.tl);
    if (!span) throw new Error('resolve: audio "' + t.id + '" is placed in a segment that does not exist.');
    // A video file without an audio stream (a clip made without sound) is silence: there is nothing to play or mix.
    const facts = material(ctx, t.material)?.kind === 'video' ? ctx.footage[t.material] : undefined;
    if (facts && !('error' in facts) && !facts.hasAudio) return [];
    const from = t.bed ? { from: { frame: t.in ?? 0, fps: factsOf(ctx, t.material).fps } } : t.in ? {from:{frame:t.in,fps:ctx.fps}} : {};
    // An effect is placed by the frame its file starts on ("at") and plays to its own end.
    const sound: ResolvedAudio = { id: t.id, src: materialSrc(material(ctx, t.material)), start: t.at ?? span.start, ...(t.during ? { end: span.end } : {}), gain: t.gain ?? 0, ...from, ...(t.fadeOut ? { fadeOut: t.fadeOut } : {}) };
    // A voice's lines are counted from the track's start; what lies past its end is not heard.
    const lines = t.role === 'voice' ? (t.lines ?? []).flatMap(([a, b]): [number, number][] => { const x: [number, number] = [span.start + a, Math.min(span.end, span.start + b)]; return x[1] > x[0] ? [x] : []; }) : [];
    // The gain of an effect is its level in the mix (the placement rule's), not a wish to stay out of it: only "lead" keeps it up under a voice.
    // Its gaps (seconds of the video) on the frames of the timeline: it is silent there whatever its layer.
    const gaps = (t.gaps ?? []).map(([a, b]): [number, number] => [Math.round(a * ctx.fps), Math.round(b * ctx.fps)]);
    return [{ sound, ...(t.role ? { role: t.role } : {}), bed: t.bed === true, fixed: t.gain !== undefined && t.role !== 'sfx', lines, material: t.material, lead: t.lead === true, gaps }];
  });

const itemSounds = (ctx: Ctx, items: readonly ResolvedItem[]): ResolvedAudio[] => {
  const byId = new Map(items.map((it) => [it.id, it] as const));
  return ctx.project.tracks.flatMap((t): ResolvedAudio[] => {
    if (t.type === 'audio' || t.type === 'caption' || t.sound === undefined) return [];
    const item = byId.get(t.id);
    return item ? [{ id: t.id + '.sound', src: materialSrc(material(ctx, t.sound)), start: item.start, gain: 0 }] : [];
  });
};

/**
 * A use of footage that sounds: its sound, whether its level is the fill's own ("audio"), and when a person in it
 * speaks. carried: a bed plays its sound, so the use itself adds none (its person is still heard, through the bed).
 */
interface ClipSound { sound: ResolvedAudio; fixed: boolean; speech: [number, number][]; carried?: true; mode?: SoundMode; music?: { exhibit: boolean; basis?: string } }

/**
 * The footage's own sound of every base and video item. "audio" gives its gain, false none. Without "audio": under a
 * bed the bed carries the sound; else a clip made with speech always sounds (its person is heard), and another clip
 * sounds unless a sound of the project's own (an audio track without a role) lies over it. It plays at the footage's
 * speed.
 */
const clipSounds = (ctx: Ctx, segments: readonly ResolvedSegment[], items: readonly ResolvedItem[], tracks: readonly TrackSound[]): ClipSound[] => {
  const fromBases = segments.flatMap((s, k) => {
    const spec = ctx.project.segments[k]?.base;
    return s.base.kind === 'video' && spec && 'material' in spec ? [{ id: s.id, spec: spec as FootageSpec, play: s.base.play, end: s.end }] : [];
  });
  // A sound of the project's own (an audio track that is neither a bed nor a layer of the mix) keeps footage silent unless a use says otherwise.
  const ownSound = tracks.some((t) => !t.bed && !t.role);
  // Under a bed (the sound of a clip running on under the shots cut from it) those shots do not sound a second time.
  const beds = tracks.filter((t) => t.bed).map((t) => ({ start: t.sound.start, end: t.sound.end ?? ctx.tl.total }));
  const bedded = (frame: number): boolean => beds.some((s) => frame >= s.start && frame < s.end);
  const byId = new Map(items.map((it) => [it.id, it] as const));
  const fromItems = ctx.project.tracks.flatMap((t) => {
    const it = byId.get(t.id);
    return t.type === 'video' && it?.play ? [{ id: t.id, spec: t as FootageSpec, play: it.play, end: it.end }] : [];
  });
  return [...fromBases, ...fromItems].flatMap((u): ClipSound[] => {
    const facts = factsOf(ctx, u.play.material);
    const use = { start: u.play.start, end: u.end, inSeconds: u.play.in / facts.fps, speed: u.play.speed };
    // The role of the sound here: the use's own word, else the mode the clip was made with (types.ts, SoundMode).
    const mode = u.spec.soundMode ?? facts.sound;
    // A silent clip is never heard, whatever else is said of it.
    if (mode === 'silent') return [];
    const lines = (facts.speech ?? []).flatMap((line) => { const span = heardSpan(line, use, ctx.fps); return span ? [span] : []; });
    // A use whose person is the video's speaker is speech through its whole length when the times of its lines are not known.
    const speech: [number, number][] = mode === 'speech' && !lines.length && u.end > u.play.start ? [[u.play.start, u.end]] : mode === 'exhibit' || mode === 'ambience' ? [] : lines;
    const carried = u.spec.audio === undefined && bedded(u.play.start);
    // A mode says the sound is wanted: an exhibit and an ambience are heard under a sound of the project's own too.
    const gain = u.spec.audio ?? (carried ? false : speech.length || mode !== undefined ? 0 : ownSound ? false : 0);
    if (!facts.hasAudio || (gain === false && !(carried && speech.length))) return [];
    const src = materialSrc(material(ctx, u.play.material));
    const music = mode === 'exhibit' ? { exhibit: true } : facts.clipMusic ? { exhibit: false, basis: facts.clipMusic } : undefined;
    return [{ sound: { id: u.id + '.audio', src, start: u.play.start, end: u.end, gain: gain === false ? 0 : gain, from: { frame: u.play.in, fps: facts.fps }, ...(u.play.speed !== 1 ? { speed: u.play.speed } : {}) }, fixed: u.spec.audio !== undefined && mode === undefined, speech, ...(gain === false ? { carried: true as const } : {}), ...(mode ? { mode } : {}), ...(music && gain !== false ? { music } : {}) }];
  });
};

/**
 * The sound of the timeline, in layers (mix.ts). A clip in which a person speaks is heard at its level and gives way
 * to nothing. Every other clip's own sound, and a bed, gives way to the lines of the voice-over and to the lines other
 * clips say; music (an audio track with that role) gives way to every speech, and altogether to a clip that brings
 * music of its own; a sound effect comes down a little under a voice. A level a fill or a track fixes itself
 * ("audio", "gain") stays as it is. The role of a clip's sound (SoundMode: speech, exhibit, ambience, silent) comes
 * from the use or from the clip's receipt.
 */
const mixedAudio = (ctx: Ctx, segments: readonly ResolvedSegment[], items: readonly ResolvedItem[]): Pick<Resolved, 'audio' | 'speech' | 'music'> => {
  const tracks = trackSounds(ctx);
  const clips = clipSounds(ctx, segments, items, tracks);
  const voice = joinSpans(tracks.flatMap((t) => t.lines));
  // Actual strict speech can continue under B-roll through a bed even when its original face is not visible.
  const observedBeds = tracks.flatMap(t => {
    if (!t.bed) return [];
    const f = factsOf(ctx, t.material);
    if (!f.speechObserved) return [];
    const use = { start: t.sound.start, end: t.sound.end ?? ctx.tl.total, inSeconds: t.sound.from ? t.sound.from.frame / t.sound.from.fps : 0, speed: t.sound.speed ?? 1 };
    const spans = (f.speech ?? []).flatMap(s => { const heard = heardSpan(s, use, ctx.fps); return heard ? [heard] : []; });
    return spans.length ? [{ id: t.sound.id, spans: joinSpans(spans), sound: t.sound }] : [];
  });
  const dialogue = [
    ...clips.filter(c => c.speech.length && !(c.carried && observedBeds.some(b => b.sound.src === c.sound.src && b.sound.start <= c.sound.start && (b.sound.end ?? ctx.tl.total) >= (c.sound.end ?? ctx.tl.total))))
      .map(c => ({ id: c.sound.id, spans: joinSpans(c.speech) })),
    ...observedBeds.map(b => ({ id: b.id, spans: b.spans })),
  ];
  const under = (spans: readonly (readonly [number, number])[], a: ResolvedAudio): ResolvedAudio => {
    const duck = duckOf(spans.filter(([s, e]) => e > a.start && s < (a.end ?? ctx.tl.total)), ctx.fps);
    return duck ? { ...a, duck } : a;
  };
  const saidBy = (not?: string): [number, number][] => dialogue.filter((d) => d.id !== not).flatMap((d) => d.spans);
  // Clips that bring music of their own (an exhibit; a clip made with music on a recorded basis): the music track gives way for them.
  const clipMusic = clips.filter((c) => c.music && !c.carried).map((c) => ({ id: c.sound.id, file: c.sound.src, span: [c.sound.start, c.sound.end ?? ctx.tl.total] as [number, number], exhibit: c.music?.exhibit === true, ...(c.music?.basis ? { basis: c.music.basis } : {}) }));
  const layered = (t: TrackSound): ResolvedAudio => {
    const speaks = t.bed && (factsOf(ctx, t.material).speech?.length ?? 0) > 0;
    if (t.role === 'sfx') {
      // An effect sits above the music and below speech: a little lower while someone speaks, unless it leads its moment.
      const duck = t.lead ? undefined : duckOf([...voice, ...saidBy()].filter(([s, e]) => e > t.sound.start && s < (t.sound.end ?? ctx.tl.total)), ctx.fps, SFX_DUCK_DB);
      return duck ? { ...t.sound, duck } : t.sound;
    }
    if (t.fixed || t.role === 'voice' || speaks || !(t.role === 'music' || t.bed)) return t.sound;
    const lowered = under([...voice, ...saidBy()], t.sound);
    if (t.role !== 'music') return lowered;
    const duck = givingWay(lowered.duck, clipMusic.map((c) => c.span).filter(([s, e]) => e > t.sound.start && s < (t.sound.end ?? ctx.tl.total)), ctx.fps);
    return duck ? { ...lowered, duck } : lowered;
  };
  const fromTracks = tracks.map((t) => {
    const a = layered(t), duck = withGaps(a.duck, t.gaps, ctx.fps);
    return duck ? { ...a, duck } : a;
  });
  const fromClips = clips.filter((c) => !c.carried).map((c) => (c.fixed || c.speech.length ? c.sound : under([...voice, ...saidBy(c.sound.id)], c.sound)));
  const heard = voice.length || dialogue.length ? { speech: { voice, dialogue } } : {};
  const musicTracks = tracks.filter((t) => t.role === 'music').map((t) => ({ id: t.sound.id, span: [t.sound.start, t.sound.end ?? ctx.tl.total] as [number, number], fixed: t.fixed }));
  const music = musicTracks.length || clipMusic.length ? { music: { tracks: musicTracks, clips: clipMusic } } : {};
  return { audio: [...fromTracks, ...itemSounds(ctx, items), ...fromClips], ...heard, ...music };
};

/**
 * The video materials the timeline shows, with their source rate, length and size, and the interpolated sequences of
 * their uses with resample 'interpolate' (their pictures are made by the build step).
 */
const footageTable = (ctx: Ctx, segments: readonly ResolvedSegment[], items: readonly ResolvedItem[]): Record<string, ResolvedFootage> => {
  const plays = [...segments.flatMap((s) => (s.base.kind === 'video' ? [s.base.play] : [])), ...items.flatMap((it) => (it.play ? [it.play] : []))];
  const ids = new Set(plays.map((p) => p.material));
  return Object.fromEntries([...ids].map((id) => {
    const f = factsOf(ctx, id);
    const mapped = plays.filter((p) => p.material === id && p.resample === 'interpolate');
    const sequences = Object.fromEntries(mapped.map((p) => [sequenceKey(p), { frames: sequenceLength(p, f, ctx.fps) }] as const));
    return [id, { src: materialSrc(material(ctx, id)), fps: f.fps, frames: f.frames, width: f.width, height: f.height, ...(mapped.length ? { sequences } : {}) }] as const;
  }));
};

/** The words of the audio tracks on the timeline, for the preview. */
const wordsOut = (words: readonly TrackWords[]): NonNullable<Resolved['words']> =>
  words.flatMap((w) => (w.tokens ? [{ track: w.track, tokens: w.tokens.map((t) => ({ text: t.text, start: t.start, end: t.end, confidence: t.confidence })) }] : []));

/**
 * Resolves a project that passed check; throws an Error listing the problems of one that would not. footage: what
 * the build step read from each video material's file (needed when the project shows a video material). words: what
 * it read from each words file (needed for phrase spans and captions that follow the words; compile/words.ts). The
 * frame pictures' directory is not known here; the build step adds it (compile/footage.ts).
 */
export const resolve = (project: Project, footage: FootageTable = {}, words: WordsTable = {}): Resolved => {
  const errors = checkProject(project, { footage, words }).filter((p) => p.level === 'error');
  if (errors.length > 0) throw new Error('resolve: the project has ' + errors.length + ' error(s); fix them first (check lists them).\n' + formatProblems(errors));
  const ctx: Ctx = {
    project,
    tl: timelineOf(project),
    materials: new Map(project.materials.map((m) => [m.id, m] as const).reverse()),
    fps: project.canvas.fps,
    footage,
  };
  const fonts = new Set(project.materials.flatMap((m) => (m.kind === 'font' ? [m.id] : [])));
  const spoken = trackWords(project, ctx.tl, words);
  const items = resolveItems({ tl: ctx.tl, materials: ctx.materials, fps: ctx.fps, canvas: project.canvas, src: materialSrc, fonts, words: spoken }, project.tracks);
  const heard = wordsOut(spoken);
  const segments = project.segments.map((s, k) => resolveSegment(ctx, s, k));
  return {
    canvas: { ...project.canvas },
    frames: ctx.tl.total,
    segments,
    items,
    ...mixedAudio(ctx, segments, items),
    footage: footageTable(ctx, segments, items),
    fonts: project.materials.flatMap((m) => (m.kind === 'font' && m.file ? [{ family: m.id, src: materialSrc(m) }] : [])),
    ...(heard.length ? { words: heard } : {}),
  };
};
