/**
 * The decoded sounds of the Studio's player (audio.ts). A sound at its own speed is played from memory, on the audio
 * clock: it is fetched and decoded once, and a start at any place in it is exact and immediate. An audio element
 * kept on the frame clock by setting its position cannot do that where a seek takes long: the seek itself puts the
 * element behind the clock again, it is sought again, and the sound comes out in repeated, broken pieces (Safari, with
 * a clip's own sound, which is its whole video file).
 *
 * - A piece is what the player asks for at one time: some seconds of a file (a part), or a whole file. A clip's file
 *   is megabytes of picture and a music track in WAV megabytes of samples; downloading all of either kept the picture
 *   playing silent for as long as that took. So only the sound of the seconds asked for is read (mp4-sound.ts,
 *   wav-sound.ts: ranged requests, the file's index read once). A file those readers do not apply to, one whose part
 *   the browser will not decode and a server that does not answer ranges get the whole file fetched instead, once,
 *   for every part of it.
 * - want(piece, near) asks for a piece; stateOf(piece) says where it is. The one nearest the playhead downloads first
 *   (near: how far its sound is, 0 for one needed now): at most LOADS_AT_ONCE needed now at a time, and AHEAD_AT_ONCE
 *   of the later ones, which wait while one needed now is on its way, so that it has the whole connection.
 *   focus(keys) stops the downloads the playhead has left behind (a jump), for the same reason. A file larger than
 *   FILE_BYTES, one the browser cannot decode and one that cannot be fetched are 'failed': the player uses an element
 *   for them.
 * - Decoded sound is large (stereo at 48 kHz: 23 MB a minute), so at most KEEP_BYTES of it stay; the ones the player
 *   asked for longest ago go first, never one it holds (held(key)). A piece asked for ahead of its sound (ahead: true)
 *   is not fetched when its decoded size, known from an earlier load, no longer fits: it would be dropped at once and
 *   fetched again on every look.
 * - The URL is asked of fileUrl at the download, never kept: a host may hand out links that last minutes.
 */
import { fileUrl } from './ui';
import { mp4Index, type ReadRange, type SoundIndex } from './mp4-sound';
import { wavIndex } from './wav-sound';

/** The largest file fetched whole for decoding: sound files, and clips the ranged readers do not apply to. */
export const FILE_BYTES = 48 * 1024 * 1024;
/** Decoded sound kept at once. */
export const KEEP_BYTES = 192 * 1024 * 1024;
/** Pieces downloading at once: those needed now (near 0). */
export const LOADS_AT_ONCE = 3;
/** Pieces downloading at once ahead of their sound, and none while one needed now is on its way: they would share its connection. */
export const AHEAD_AT_ONCE = 2;
/** A part whose reads failed is asked for again this long after; after TRIES failures of a file it is fetched whole. */
const RETRY_MS = 400;
const TRIES = 2;

/** Settles like the promise, or rejects as soon as the signal stops: a load that was stopped must not go on waiting for what it shares with others. */
const unlessStopped = <T>(promise: Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise<T>((done, fail) => {
    if (signal.aborted) { fail(new Error('stopped')); return; }
    signal.addEventListener('abort', () => fail(new Error('stopped')), { once: true });
    promise.then(done, fail);
  });

/** What the player asks of a file. part: the seconds of it whose sound is read by itself. */
export interface Piece { key: string; file: string; part?: { from: number; to: number } }

/** A decoded piece. offset: where the buffer starts in the file's sound; length: the length of the file's whole sound (seconds). */
export interface Decoded { buffer: AudioBuffer; offset: number; length: number }

export type BufferState = Decoded | 'loading' | 'failed';

interface Entry { state: BufferState; used: number; near: number; started: boolean; stop?: AbortController }

const bytesOf = (decoded: Decoded): number => decoded.buffer.length * decoded.buffer.numberOfChannels * 4;

/** Files whose sound can be read in parts: by its index (MP4 family, AAC sound), or where its samples lie (WAV). */
const MP4 = /\.(mp4|m4v|mov|m4a)$/i, WAV = /\.wav$/i;

/** The piece for some seconds of a file: a part of a file that can be read in parts, else the whole file. */
export const pieceOf = (file: string, from: number, to: number): Piece =>
  (MP4.test(file) || WAV.test(file)) && to > from ? { key: file + '\n' + from.toFixed(2) + '\n' + to.toFixed(2), file, part: { from, to } } : { key: file, file };

/**
 * Reads spans of a file with ranged requests; an answer that is not the span asked for (a server without ranges) is an
 * error. A host may answer the file's address with a redirect to a link it has just made for the storage that holds
 * the file. The many small reads of one file would each wait for such a link, so the address the first read ended at
 * is kept (links) and used for the following ones, and asked for again only when it stops answering (such a link
 * lasts minutes). The reads stay out of the browser's cache: it lets one request at a time through for an address, and
 * the reads of a clip, all to one address, would go one after another.
 */
export const rangeReader = (file: string, links: Map<string, string>, signal?: AbortSignal): ReadRange => {
  const ask = (url: string, offset: number, length: number): Promise<Response> =>
    fetch(url, { ...(signal ? { signal } : {}), cache: 'no-store', headers: { Range: 'bytes=' + offset + '-' + (offset + length - 1) } });
  return async (offset, length) => {
    const direct = links.get(file);
    let response = direct ? await ask(direct, offset, length).catch(() => undefined) : undefined;
    if (response?.status !== 206) {
      response = await ask(fileUrl(file), offset, length);
      if (response.redirected && response.status === 206) links.set(file, response.url); else links.delete(file);
    }
    if (response.status !== 206) throw new Error('No ranges: ' + response.status);
    return new Uint8Array(await response.arrayBuffer());
  };
};

/** The bytes of a response, or undefined (and the download stopped) once they pass the limit. */
export const capped = async (response: Response, stop: AbortController, limit: number): Promise<ArrayBuffer | undefined> => {
  if (Number(response.headers.get('content-length') ?? 0) > limit || !response.body) { stop.abort(); return undefined; }
  const reader = response.body.getReader(), parts: Uint8Array[] = [];
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > limit) { stop.abort(); return undefined; }
    parts.push(next.value);
  }
  const bytes = new Uint8Array(size);
  parts.reduce((at, part) => { bytes.set(part, at); return at + part.length; }, 0);
  return bytes.buffer;
};

/**
 * context: the player's AudioContext (made on first use). held: whether the player has a voice on this piece now.
 * changed: called when a piece has finished loading or failed, so the player looks again.
 */
export const createBuffers = (context: () => AudioContext, held: (key: string) => boolean, changed: () => void) => {
  const entries = new Map<string, Entry>();
  const pieces = new Map<string, Piece>();
  /** The decoded size of each piece that was loaded once, kept after it is dropped. */
  const sizes = new Map<string, number>();
  /** What was read once of each file that is read in parts, the address its reads go to, and how often they failed. */
  const indexes = new Map<string, Promise<SoundIndex | undefined>>();
  const links = new Map<string, string>(), fails = new Map<string, { count: number; at: number }>();
  /** The files that are fetched whole after all: every part of one is its whole file. */
  const whole = new Set<string>();
  let clock = 0, running = 0, pumping = false;

  const real = (piece: Piece): Piece => (piece.part && whole.has(piece.file) ? { key: piece.file, file: piece.file } : piece);
  const kept = (e: Entry): number => (typeof e.state === 'object' ? bytesOf(e.state) : 0);
  const decodedBytes = (): number => [...entries.values()].reduce((sum, e) => sum + kept(e), 0);
  const forget = (key: string): void => { entries.get(key)?.stop?.abort(); entries.delete(key); pieces.delete(key); };

  const trim = (): void => {
    const decoded = [...entries].filter(([, e]) => typeof e.state === 'object');
    let total = decoded.reduce((sum, [, e]) => sum + kept(e), 0);
    for (const [key, e] of decoded.sort((a, b) => a[1].used - b[1].used)) {
      if (total <= KEEP_BYTES) return;
      if (held(key)) continue;
      total -= kept(e); forget(key);
    }
  };

  /** Read once for a file, whichever part asks first; a read that failed is not kept, so the next part asks again. */
  const indexOf = (file: string): Promise<SoundIndex | undefined> => {
    const known = indexes.get(file);
    if (known) return known;
    const index = (WAV.test(file) ? wavIndex : mp4Index)(rangeReader(file, links));
    indexes.set(file, index);
    index.catch(() => { if (indexes.get(file) === index) indexes.delete(file); });
    return index;
  };

  /** The sound of a part of a file; 'whole' where the file has to be fetched whole. Rejects when a read failed. */
  const loadPart = async (piece: Piece, part: { from: number; to: number }, signal: AbortSignal): Promise<Decoded | 'whole'> => {
    const index = await unlessStopped(indexOf(piece.file), signal);
    const sound = index && (await index.part(rangeReader(piece.file, links, signal), part.from, part.to));
    if (!sound) return 'whole';
    // No sound there (past the end of the file's sound): a piece of nothing, so that nothing waits for it.
    if (sound.bytes.length === 0) return { buffer: context().createBuffer(1, 1, context().sampleRate), offset: sound.start, length: sound.length };
    try {
      const buffer = await context().decodeAudioData(sound.bytes.slice().buffer);
      return buffer.length > 0 ? { buffer, offset: sound.start, length: sound.length } : 'whole';
    } catch { return 'whole'; }
  };

  const loadWhole = async (file: string, stop: AbortController): Promise<Decoded | 'failed'> => {
    try {
      const response = await fetch(fileUrl(file), { signal: stop.signal });
      const bytes = response.ok ? await capped(response, stop, FILE_BYTES) : undefined;
      const buffer = bytes ? await context().decodeAudioData(bytes) : undefined;
      return buffer && buffer.length > 0 ? { buffer, offset: 0, length: buffer.duration } : 'failed';
    } catch { return 'failed'; }
  };

  /** What a load ended with, for an entry that is still asked for. */
  const settle = (key: string, entry: Entry, piece: Piece, got: Decoded | 'whole' | 'failed' | 'error'): void => {
    if (got === 'error') {
      // A read failed (the connection, a link that ran out): asked for again shortly, and the whole file after that.
      // Pieces that failed together (one read they shared, the same moment) are one failure.
      const before = fails.get(piece.file), now = performance.now();
      const count = before && now - before.at < RETRY_MS / 2 ? before.count : (before?.count ?? 0) + 1;
      fails.set(piece.file, { count, at: now });
      if (count >= TRIES) whole.add(piece.file);
      forget(key); setTimeout(changed, RETRY_MS);
      return;
    }
    if (got === 'whole') { whole.add(piece.file); forget(key); changed(); return; }
    entry.state = got; entry.stop = undefined;
    if (typeof got === 'object') { sizes.set(key, bytesOf(got)); fails.delete(piece.file); }
    trim(); changed();
  };

  /** Starts the waiting pieces, the nearest first: the ones needed now, then the later ones once those have arrived. */
  const pump = (): void => {
    for (;;) {
      const next = [...entries].filter(([, e]) => !e.started).sort((a, b) => a[1].near - b[1].near)[0];
      if (!next) return;
      const [key, entry] = next, piece = pieces.get(key);
      // A part of a file that is fetched whole after all: the player asks for the whole file at its next look.
      if (piece?.part && whole.has(piece.file)) { forget(key); continue; }
      // What is needed now has the connection to itself. A piece that follows one that plays (near 1) waits only for
      // parts needed now, which are short: a whole file needed now takes long, and every other sound would run out
      // of pieces meanwhile.
      const now = [...entries].filter(([, e]) => e.started && e.state === 'loading' && e.near === 0).map(([k]) => pieces.get(k));
      const limit = entry.near === 0 ? LOADS_AT_ONCE : entry.near <= 1 ? (now.some((p) => p?.part) ? 0 : LOADS_AT_ONCE) : now.length ? 0 : AHEAD_AT_ONCE;
      if (!piece || running >= limit) return;
      const stop = new AbortController();
      entry.started = true; entry.stop = stop; running++;
      const load: Promise<Decoded | 'whole' | 'failed' | 'error'> = piece.part ? loadPart(piece, piece.part, stop.signal).catch(() => 'error' as const) : loadWhole(piece.file, stop);
      void load.then((got) => {
        running--;
        // Dropped while it loaded (the project changed, the playhead left): nothing to keep.
        if (entries.get(key) === entry) settle(key, entry, piece, got);
        pump();
      });
    }
  };

  /** Asks for a piece and answers the key it is kept by. */
  const want = (asked: Piece, near = 0, ahead = false): string => {
    const piece = real(asked), known = entries.get(piece.key);
    if (known) { known.used = ++clock; known.near = near; return piece.key; }
    if (ahead && decodedBytes() + (sizes.get(piece.key) ?? 0) > KEEP_BYTES) return piece.key;
    pieces.set(piece.key, piece);
    entries.set(piece.key, { state: 'loading', used: ++clock, near, started: false });
    // After the caller's look is over: it asks for several pieces in one go, and the nearest of them all starts first.
    if (!pumping) { pumping = true; queueMicrotask(() => { pumping = false; pump(); }); }
    return piece.key;
  };

  return {
    want,
    stateOf: (piece: Piece): BufferState | undefined => entries.get(real(piece).key)?.state,
    /** Stops and forgets the downloads that are not among these keys: the playhead has left them, and they would share the connection of what it needs now. */
    focus: (keys: ReadonlySet<string>): void => { for (const [key, e] of [...entries]) if (e.state === 'loading' && !keys.has(key)) forget(key); },
    /** Forgets everything of the files that are not among these (a failed one is tried again if it comes back). */
    keepOnly: (files: ReadonlySet<string>): void => {
      for (const [key, piece] of [...pieces]) if (!files.has(piece.file)) forget(key);
      for (const known of [indexes, links, fails]) for (const file of [...known.keys()]) if (!files.has(file)) known.delete(file);
      for (const file of [...whole]) if (!files.has(file)) whole.delete(file);
    },
    clear: (): void => { for (const key of [...entries.keys()]) forget(key); indexes.clear(); links.clear(); fails.clear(); whole.clear(); },
  };
};
