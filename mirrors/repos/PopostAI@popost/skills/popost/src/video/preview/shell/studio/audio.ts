import type { Store, View } from '../app';
import type { Resolved, ResolvedAudio } from '../../../types';
import { fileUrl } from './ui';
import { duckAt } from '../../../timeline/mix';
import { createBuffers, pieceOf, type BufferState, type Decoded, type Piece } from './audio-buffers';

/**
 * The project's sound in the Studio: one voice per sound of the timeline, made only near the playhead. A project of
 * dozens of sounds (a clip's own sound is its whole video file) loaded every file at once when it opened, and the tab
 * froze; now a sound's voice is made when the playhead is inside its place or about to enter it, and let go again
 * when the playhead is far away.
 *
 * The picture never plays ahead of its sound. A sound that has not arrived used to leave the picture playing silent
 * until it had, which reads as broken. Three things keep that from happening:
 * - A sound is read in pieces of WINDOW_SECONDS of its file (pieceFor), whatever its length: the piece under the
 *   playhead is a fraction of a megabyte, where a clip's video file or a long track in WAV is tens of megabytes
 *   (audio-buffers.ts). The piece after it is asked for as soon as the playhead is in one, and is started on the
 *   audio clock at the sample the one before ends on, so the pieces are heard as one sound.
 * - The sounds that start within AHEAD_SECONDS have their first piece fetched and decoded ahead (a few at a time, the
 *   nearest first); a jump stops the downloads the playhead has left, so the piece it needs now has the connection.
 * - Where the piece under the playhead is still not there, the frames wait for it: at play, after a jump and when the
 *   playhead runs into it (ready() and behind(), at most HOLD_MS, after which that piece is not waited for again).
 *
 * A voice is one of two kinds:
 * - decoded (the usual one): the sound is decoded once (audio-buffers.ts) and played from memory on the audio clock,
 *   started at the exact place the frame asks for. Nothing is sought while it plays; it is started again only when
 *   the playhead jumps (more than DRIFT_SECONDS between what is heard and the frame).
 * - element: an audio element kept near the frame clock by setting its position. Used where decoding does not fit:
 *   a sound at another speed (an element changes tempo and keeps pitch, as the render does; a decoded sound would
 *   change pitch), a file too large to decode, one the browser cannot decode. Its URL is asked of fileUrl when it is
 *   made, never kept from the opening: a host may hand out links that last minutes. A seek that takes long leaves the
 *   element behind the clock again, so after one it is given SEEK_REST_MS before the next while playing.
 */
/** An element is made this long before its sound starts, so that it has loaded when the playhead gets there. */
const LEAD_SECONDS = 2;
/** It is let go this far before its start or after its end, so a playhead going to and fro does not make it again and again. */
const KEEP_SECONDS = 4;

/** The files of the sounds starting within this long after the playhead are fetched and decoded ahead. */
export const AHEAD_SECONDS = 20;
/** The frames wait at most this long for the sound under the playhead. */
export const HOLD_MS = 10000;
/**
 * A sound is read and decoded in pieces of this many seconds of its file. Short, so that little has to arrive before the
 * frames go on after a jump: 3 s of a WAV file at 48 kHz in stereo is 0.6 MB.
 */
export const WINDOW_SECONDS = 3;

/** More than this between what is heard and what the frame asks for: the playhead jumped, the voice follows. */
const DRIFT_SECONDS = 0.2;
/** While playing, an element is not sought again sooner than this after a seek. */
const SEEK_REST_MS = 1000;

interface ElementVoice { kind: 'element'; audio: HTMLAudioElement; gain: GainNode; source: MediaElementAudioSourceNode; sought: number }
/**
 * nodes: the sources that run or are set to start, one per piece. at: the place in the file (seconds) the sound was at
 * when the audio clock read 'clock'. until: the place up to which sources are set; Infinity for a whole file.
 */
interface DecodedVoice { kind: 'decoded'; gain: GainNode; nodes: AudioBufferSourceNode[]; at?: { clock: number; place: number }; until: number }
type Voice = ElementVoice | DecodedVoice;

const keyOf = (a: ResolvedAudio): string => a.id + '\n' + a.src;
const fromSeconds = (a: ResolvedAudio): number => (a.from ? a.from.frame / a.from.fps : 0);

/** The frame a sound stops being heard: its place's end, or sooner where its file ends, once the file's length is known. */
const heardEnd = (a: ResolvedAudio, r: Resolved, seconds: number | undefined): number => {
  const end = a.end ?? r.frames;
  if (seconds === undefined) return end;
  return Math.min(end, a.start + Math.ceil(((seconds - fromSeconds(a)) / (a.speed ?? 1)) * r.canvas.fps));
};

/**
 * What the voice of a sound should do at this frame: be made (or kept), be kept if it is there, or go. A faster
 * preview reaches the sound sooner, so its voice is made as much earlier.
 */
const wantAt = (a: ResolvedAudio, r: Resolved, frame: number, seconds: number | undefined, previewSpeed = 1): 'make' | 'keep' | 'drop' => {
  const fps = r.canvas.fps, end = heardEnd(a, r, seconds);
  if (frame >= a.start - LEAD_SECONDS * fps * Math.max(1, previewSpeed) && frame < end) return 'make';
  return frame >= a.start - KEEP_SECONDS * fps && frame < end + KEEP_SECONDS * fps ? 'keep' : 'drop';
};

const silence = (voice: DecodedVoice): void => {
  const nodes = voice.nodes;
  voice.nodes = []; voice.at = undefined; voice.until = 0;
  for (const node of nodes) {
    node.onended = null;
    try { node.stop(); } catch { /* never started */ }
    node.disconnect();
  }
};

/**
 * Sets a source on a decoded piece so that `place` of the file is heard at `when` on the audio clock, up to the place
 * `end`. A piece that begins after that place (a track that starts later than its file) begins that much later.
 */
const strike = (voice: DecodedVoice, context: AudioContext, decoded: Decoded, when: number, place: number, end: number): void => {
  const from = Math.max(place, decoded.offset);
  if (from >= end) return;
  const node = context.createBufferSource();
  node.buffer = decoded.buffer; node.connect(voice.gain);
  node.onended = () => { const i = voice.nodes.indexOf(node); if (i >= 0) voice.nodes.splice(i, 1); node.disconnect(); };
  if (Number.isFinite(end)) node.start(when + (from - place), from - decoded.offset, end - from); else node.start(when + (from - place), from - decoded.offset);
  voice.nodes.push(node);
};

const release = (voice: Voice): void => {
  if (voice.kind === 'decoded') { silence(voice); voice.gain.disconnect(); return; }
  // preload none first: a host that resolves the link later must not start loading an element that is gone.
  voice.audio.pause(); voice.audio.preload = 'none'; voice.audio.removeAttribute('src'); voice.audio.load();
  voice.source.disconnect(); voice.gain.disconnect();
};

/** The level of a sound at the frame, as the render mixes it: a sound that gives way to speech is lowered on its spans (timeline/mix.ts). */
const levelAt = (a: ResolvedAudio, v: View): number => (v.muted ? 0 : 10 ** ((a.gain - duckAt(a.duck, v.frame)) / 20));
const insideAt = (a: ResolvedAudio, frame: number): boolean => frame >= a.start && (a.end === undefined || frame < a.end);
/** The place in its file (seconds) a sound is at on this frame. */
const placeAt = (a: ResolvedAudio, frame: number, fps: number): number => Math.max(0, ((frame - a.start) / fps) * (a.speed ?? 1) + fromSeconds(a));

/** Whether a sound is played decoded at this preview speed: only at its own speed, and only a file that could be decoded. */
export const decodedFits = (a: ResolvedAudio, previewSpeed: number, state: BufferState | undefined): boolean =>
  previewSpeed * (a.speed ?? 1) === 1 && state !== 'failed';

/** The seconds of its file a sound uses on the timeline. */
const spanOf = (a: ResolvedAudio, r: Resolved): { from: number; to: number } => {
  const from = fromSeconds(a);
  return { from, to: from + (((a.end ?? r.frames) - a.start) / r.canvas.fps) * (a.speed ?? 1) };
};

/**
 * The piece of a sound that holds this place of its file (its first piece without one): the seconds the timeline uses
 * of the file, cut every WINDOW_SECONDS from where they begin. A file that is not read in parts is one piece.
 */
export const pieceFor = (a: ResolvedAudio, r: Resolved, place = fromSeconds(a)): Piece => {
  const { from, to } = spanOf(a, r);
  const last = Math.max(0, Math.ceil((to - from) / WINDOW_SECONDS - 1e-6) - 1);
  const k = Math.max(0, Math.min(last, Math.floor((place - from) / WINDOW_SECONDS + 1e-6)));
  return pieceOf(a.src, from + k * WINDOW_SECONDS, Math.min(to, from + (k + 1) * WINDOW_SECONDS));
};

/** The piece after this one in the same sound, if there is one. */
const pieceAfter = (a: ResolvedAudio, r: Resolved, piece: Piece): Piece | undefined => {
  if (!piece.part) return undefined;
  const next = pieceFor(a, r, piece.part.to + 0.001);
  return next.part && next.part.from >= piece.part.to - 0.001 ? next : undefined;
};

/** Whether this place of the file is in the decoded piece and before the end of the file's sound. */
const holds = (decoded: Decoded, place: number): boolean =>
  place < decoded.length - 0.02 && Math.max(0, place - decoded.offset) < decoded.buffer.duration - 0.02;

/**
 * One decoded sound at the frame: heard from the frame's place in the file while the playhead is inside it and playing.
 * Nothing is started again while what is heard follows the frames; the piece after the one that plays is set to start
 * on the audio clock where that one ends, as soon as it is decoded.
 */
const playDecoded = (voice: DecodedVoice, a: ResolvedAudio, v: View, r: Resolved, stateOf: (piece: Piece) => BufferState | undefined, context: AudioContext): void => {
  voice.gain.gain.value = levelAt(a, v);
  const place = placeAt(a, v.frame, r.canvas.fps), now = context.currentTime;
  if (!(v.playing && !v.muted && insideAt(a, v.frame) && context.state === 'running')) { silence(voice); return; }
  const follows = voice.at !== undefined && place < voice.until && Math.abs(voice.at.place + (now - voice.at.clock) - place) <= DRIFT_SECONDS;
  if (!follows) {
    silence(voice);
    const piece = pieceFor(a, r, place), decoded = stateOf(piece);
    // A file shorter than its place has been heard to its end: it is not struck again.
    if (typeof decoded !== 'object' || !holds(decoded, place)) return;
    const end = piece.part ? piece.part.to : Infinity;
    strike(voice, context, decoded, now, place, end);
    voice.at = { clock: now, place }; voice.until = end;
  }
  if (!voice.at || !Number.isFinite(voice.until)) return;
  const next = pieceFor(a, r, voice.until + 0.001), decoded = stateOf(next);
  if (!next.part || next.part.from < voice.until - 0.001 || typeof decoded !== 'object' || !holds(decoded, voice.until)) return;
  strike(voice, context, decoded, voice.at.clock + (voice.until - voice.at.place), voice.until, next.part.to);
  voice.until = next.part.to;
};

/** One sound's element at the frame: its level, its place in its file, playing or not, as the render mixes it. */
const playElement = (voice: ElementVoice, a: ResolvedAudio, v: View, r: Resolved): void => {
  const audio = voice.audio;
  voice.gain.gain.value = levelAt(a, v);
  audio.playbackRate = v.speed * (a.speed ?? 1);
  // Not loaded yet: its length is unknown, so where it ends is too; loadedmetadata brings it back here.
  if (audio.readyState < HTMLMediaElement.HAVE_METADATA) return;
  const inside = insideAt(a, v.frame);
  const time = placeAt(a, v.frame, r.canvas.fps);
  // A file shorter than its place has been heard to its end: seeking there ends it, and play() on an ended sound starts it
  // again from its first sample, so a short effect was struck again and again for as long as its place lasted.
  const over = Number.isFinite(audio.duration) && time >= audio.duration - 0.02;
  const rested = !v.playing || audio.paused || performance.now() - voice.sought >= SEEK_REST_MS;
  const seek = (to: number): void => { audio.currentTime = to; voice.sought = performance.now(); };
  if (inside && !over && !audio.seeking && rested && Math.abs(audio.currentTime - time) > DRIFT_SECONDS) seek(time);
  // Before its place it waits on its first sample, so that it starts on time.
  else if (v.frame < a.start && !audio.seeking && Math.abs(audio.currentTime - fromSeconds(a)) > DRIFT_SECONDS) seek(fromSeconds(a));
  // Past its end it is left to finish by itself (a late start still plays its tail), never started again.
  if (v.playing && inside && !v.muted) { if (!over && audio.paused) void audio.play().catch(() => undefined); }
  else audio.pause();
};

/** The sounds that are fetched ahead at this frame, the farthest first: decoded ones that start within AHEAD_SECONDS. */
export const aheadOf = (audio: readonly ResolvedAudio[], frame: number, fps: number, previewSpeed: number, stateOf: (a: ResolvedAudio) => BufferState | undefined): ResolvedAudio[] =>
  audio.filter(a => a.start > frame && a.start <= frame + AHEAD_SECONDS * fps && decodedFits(a, previewSpeed, stateOf(a))).sort((a, b) => b.start - a.start);

export interface ProjectAudio {
  /**
   * Undefined when the sound under the playhead is ready, else a promise that settles when it is (or after HOLD_MS).
   * pressed: play was pressed, so sound may start from here on, and what was given up on is waited for again.
   */
  ready(pressed: boolean): Promise<void> | undefined;
  /** Whether a sound under the playhead has not arrived: the frames should wait. */
  behind(): boolean;
}

export const mountProjectAudio = (store: Store): ProjectAudio => {
  /** span: the seconds of its file the voice's sound uses, by which a changed sound is told. keys: the pieces it plays or is about to. */
  const voices = new Map<string, { voice: Voice; span: string; keys: Set<string> }>();
  /** The length of each file in seconds, learnt from an element or a decoded file and kept after it goes. */
  const lengths = new Map<string, number>();
  /** The files whose sound the frames waited HOLD_MS for in vain: not waited for again until play is pressed. */
  const gaveUp = new Set<string>();
  /** Counts the waits, so that one a newer wait has replaced ends without a say. */
  let waits = 0;
  let context: AudioContext | undefined;
  let resuming = false;
  const theContext = (): AudioContext => (context ??= new AudioContext());
  const buffers = createBuffers(theContext, (key) => [...voices.values()].some((held) => held.keys.has(key)), () => sync());
  const makeElement = (a: ResolvedAudio): ElementVoice => {
    const audio = new Audio(); audio.crossOrigin = 'anonymous'; audio.preload = 'auto';
    audio.addEventListener('loadedmetadata', () => { if (Number.isFinite(audio.duration)) lengths.set(a.src, audio.duration); sync(); });
    audio.src = fileUrl(a.src);
    const gain = theContext().createGain(), source = theContext().createMediaElementSource(audio);
    source.connect(gain).connect(theContext().destination);
    return { kind: 'element', audio, gain, source, sought: 0 };
  };
  const makeDecoded = (): DecodedVoice => {
    const gain = theContext().createGain();
    gain.connect(theContext().destination);
    return { kind: 'decoded', gain, nodes: [], until: 0 };
  };
  const spanKey = (a: ResolvedAudio, r: Resolved): string => { const { from, to } = spanOf(a, r); return a.src + '\n' + from.toFixed(3) + '\n' + to.toFixed(3); };
  /** The piece of a sound under the playhead (its first one while the playhead is before it). */
  const pieceAt = (a: ResolvedAudio, v: View, r: Resolved): Piece => pieceFor(a, r, placeAt(a, v.frame, r.canvas.fps));
  const sync = (): void => {
    const v = store.get(); const r = v.state?.resolved;
    const wanted = new Map((r?.audio ?? []).map(a => [keyOf(a), a] as const));
    const stateOf = (a: ResolvedAudio): BufferState | undefined => (r ? buffers.stateOf(pieceAt(a, v, r)) : undefined);
    buffers.keepOnly(new Set([...wanted.values()].map(a => a.src)));
    for (const [key, held] of voices) {
      const a = wanted.get(key);
      const kind = a && decodedFits(a, v.speed, stateOf(a)) ? 'decoded' : 'element';
      // A voice of the other kind (the preview speed changed, the file would not decode) is made again as the right one.
      if (!a || !r || held.span !== spanKey(a, r) || held.voice.kind !== kind || wantAt(a, r, v.frame, lengths.get(a.src), v.speed) === 'drop') { release(held.voice); voices.delete(key); }
    }
    if (!r) return;
    /** Every piece asked for in this look: the downloads of all others are stopped. */
    const near = new Set<string>();
    // The farthest first, so the nearest is the one asked for last and is the last to be dropped for room.
    for (const a of aheadOf(r.audio ?? [], v.frame, r.canvas.fps, v.speed, stateOf)) near.add(buffers.want(pieceFor(a, r), a.start - v.frame, true));
    for (const [key, a] of wanted) {
      if (voices.has(key) || wantAt(a, r, v.frame, lengths.get(a.src), v.speed) !== 'make') continue;
      voices.set(key, { span: spanKey(a, r), keys: new Set(), voice: decodedFits(a, v.speed, stateOf(a)) ? makeDecoded() : makeElement(a) });
    }
    // Decoded sound starts on the audio clock, so it waits for the context to run; sync comes back when it does.
    if (v.playing && context && context.state !== 'running' && !resuming) {
      resuming = true;
      void context.resume().then(() => { resuming = false; if (context?.state === 'running') sync(); }, () => { resuming = false; });
    }
    for (const [key, held] of voices) {
      const a = wanted.get(key), voice = held.voice;
      if (!a) continue;
      if (voice.kind === 'element') { playElement(voice, a, v, r); continue; }
      // The piece under the playhead now, and the one after it behind everything that is needed now.
      const piece = pieceAt(a, v, r), after = pieceAfter(a, r, piece);
      held.keys = new Set([buffers.want(piece), ...(after ? [buffers.want(after, 1)] : [])]);
      held.keys.forEach((k) => near.add(k));
      const state = buffers.stateOf(piece);
      if (typeof state === 'object') lengths.set(a.src, state.length);
      playDecoded(voice, a, v, r, buffers.stateOf, theContext());
    }
    buffers.focus(near);
  };
  store.subscribe((v, prev) => { if (v.state !== prev.state || v.frame !== prev.frame || v.playing !== prev.playing || v.muted !== prev.muted || v.speed !== prev.speed) sync(); });
  window.addEventListener('pagehide', () => { voices.forEach(({ voice }) => release(voice)); voices.clear(); buffers.clear(); void context?.close(); });
  /** The pieces under the playhead of decoded sounds that have not arrived. */
  const awaited = (): Piece[] => {
    const v = store.get(), r = v.state?.resolved;
    if (!r || v.muted) return [];
    return (r.audio ?? []).filter(a => insideAt(a, v.frame) && v.frame < heardEnd(a, r, lengths.get(a.src)))
      .map(a => ({ a, piece: pieceAt(a, v, r) }))
      .filter(({ a, piece }) => decodedFits(a, v.speed, buffers.stateOf(piece)) && typeof buffers.stateOf(piece) !== 'object' && !gaveUp.has(piece.file))
      .map(({ piece }) => piece);
  };
  return {
    behind: () => awaited().length > 0,
    ready: (pressed) => {
      if (pressed) {
        gaveUp.clear();
        // Inside the press itself: a browser lets sound start only from the user's own action.
        if (store.get().state?.resolved?.audio?.length) void theContext().resume().catch(() => undefined);
      }
      sync();
      if (!awaited().length) return undefined;
      return new Promise<void>((done) => {
        const until = performance.now() + HOLD_MS, mine = ++waits;
        const look = (): void => {
          // A newer wait (pause, then play) has taken over: this one ends, and what is given up on is that one's to say.
          if (mine !== waits) { done(); return; }
          const late = awaited();
          if (late.length && performance.now() < until) { setTimeout(look, 50); return; }
          late.forEach((piece) => gaveUp.add(piece.file));
          done();
        };
        look();
      });
    },
  };
};
