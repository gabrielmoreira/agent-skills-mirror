/**
 * The sound of a part of an MP4 or MOV file, read without downloading the file. A clip with its own sound is one video
 * file of many megabytes of which the sound is a small share, and the player needs only the seconds the timeline uses.
 * The file's index (moov) says where every piece of sound lies; those bytes are read with ranged requests and put
 * together as an AAC stream (ADTS) that a browser decodes like any sound file.
 *
 * Answers undefined for what it does not read, and the caller then fetches the whole file as before: sound that is not
 * AAC, a fragmented file, an index it cannot follow, sound in more pieces than is worth asking for one by one.
 *
 * The index is read once for a file (mp4Index) and serves every part of it: a long sound is read in parts as the
 * playhead moves (audio.ts), and each of them asks for its own frames only.
 */

/** Reads `length` bytes of the file from `offset`; fewer where the file ends. */
export type ReadRange = (offset: number, length: number) => Promise<Uint8Array>;

export interface PartSound {
  /** A sound file of the part, as a browser decodes it (here: its AAC frames, each with an ADTS header). Empty where the file has no sound there. */
  bytes: Uint8Array;
  /** Where its first sample is in the file's sound, in seconds. */
  start: number;
  /** The length of the file's whole sound, in seconds. */
  length: number;
}

/** What was read of a file once, by which any part of its sound is then found: the reads of a part are its sound only. */
export interface SoundIndex {
  /** The length of the file's whole sound, in seconds. */
  length: number;
  /** The sound between `from` and `to` (seconds of the file), or undefined where the file has to be fetched whole. */
  part(read: ReadRange, from: number, to: number): Promise<PartSound | undefined>;
}

/** The first read: the file's first boxes, enough to see where the index is. */
const HEAD_BYTES = 4096;
/** An index larger than this is not read (a very long recording). */
const INDEX_BYTES = 16 * 1024 * 1024;
/** The sound of one part is at most this much; more is left to the caller's whole-file path. */
const SOUND_BYTES = 24 * 1024 * 1024;
/**
 * A file keeps its sound in small pieces between its pictures, one after every frame or few. Two pieces closer than
 * this are read in one request, with the picture bytes between them: a request of its own costs about as much.
 */
const JOIN_BYTES = 32 * 1024;
/** More requests than this for one part is not worth it: the caller fetches the file whole. */
const READS = 600;
/** Requests under way at once. */
const READS_AT_ONCE = 24;
/** Sound read before the part's first second, so that the decoder is running when the part starts. */
const LEAD_SECONDS = 0.1;
/** And after its last: a decoder that changes the rate smears the last samples it has, and they must not be the ones heard at a join. */
const TAIL_SECONDS = 0.05;

interface Box { type: string; start: number; end: number }

const u32 = (b: Uint8Array, at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
const u64 = (b: Uint8Array, at: number): number => u32(b, at) * 2 ** 32 + u32(b, at + 4);
const typeAt = (b: Uint8Array, at: number): string => String.fromCharCode(b[at]!, b[at + 1]!, b[at + 2]!, b[at + 3]!);

/** The boxes directly inside b[from, to): type and the span of their contents. */
const boxes = (b: Uint8Array, from: number, to: number): Box[] => {
  const found: Box[] = [];
  for (let at = from; at + 8 <= to;) {
    const small = u32(b, at), head = small === 1 ? 16 : 8;
    const size = small === 1 ? u64(b, at + 8) : small === 0 ? to - at : small;
    if (size < head || at + size > to) break;
    found.push({ type: typeAt(b, at + 4), start: at + head, end: at + size });
    at += size;
  }
  return found;
};
const child = (b: Uint8Array, parent: Box, type: string): Box | undefined => boxes(b, parent.start, parent.end).find((x) => x.type === type);

/** The index of the file: its moov box, found by walking the boxes at the top of the file. */
const readIndex = async (read: ReadRange): Promise<Uint8Array | undefined> => {
  const head = await read(0, HEAD_BYTES);
  let at = 0;
  for (let n = 0; n < 16; n++) {
    const top = at + 16 <= head.length ? head.subarray(at, at + 16) : await read(at, 16);
    if (top.length < 8) return undefined;
    const small = u32(top, 0), type = typeAt(top, 4);
    const size = small === 1 && top.length >= 16 ? u64(top, 8) : small;
    if (type === 'moov') {
      if (size < 8 || size > INDEX_BYTES) return undefined;
      return at + size <= head.length ? head.subarray(at, at + size) : read(at, size);
    }
    // A box that runs to the end of the file with no index before it, or a fragment: not read here.
    if (size < 8 || type === 'moof') return undefined;
    at += size;
  }
  return undefined;
};

interface Config { profile: number; rate: number; channels: number }
/** shift: what the track's own time is ahead of the file's (seconds): the encoder's lead-in that the edit list cuts off, less a late start. */
interface Track { timescale: number; duration: number; config: Config; stbl: Box; shift: number }

/** The AAC settings of a sample entry: what an ADTS header repeats on every frame. */
const aacConfig = (b: Uint8Array, entry: Box): Config | undefined => {
  // Sample entry (8) + sound entry (20); the older QuickTime layouts carry 16 or 36 more.
  const version = (b[entry.start + 8]! << 8) | b[entry.start + 9]!;
  const inner = entry.start + 28 + (version === 1 ? 16 : version === 2 ? 36 : 0);
  const direct = boxes(b, inner, entry.end);
  const wave = direct.find((x) => x.type === 'wave');
  const esds = direct.find((x) => x.type === 'esds') ?? (wave && child(b, wave, 'esds'));
  if (!esds) return undefined;
  // Descriptors: a tag, a length of up to four bytes, the contents. 3 > 4 (the codec) > 5 (its settings).
  let at = esds.start + 4;
  const descriptor = (): { tag: number; end: number } => {
    const tag = b[at++]!;
    let size = 0;
    for (let n = 0; n < 4; n++) { const byte = b[at++]!; size = (size << 7) | (byte & 0x7f); if (!(byte & 0x80)) break; }
    return { tag, end: at + size };
  };
  const es = descriptor();
  if (es.tag !== 3) return undefined;
  const flags = b[at + 2]!;
  at += 3 + (flags & 0x80 ? 2 : 0) + (flags & 0x40 ? 1 + b[at + 3]! : 0) + (flags & 0x20 ? 2 : 0);
  const decoder = descriptor();
  if (decoder.tag !== 4 || b[at] !== 0x40) return undefined;
  at += 13;
  const specific = descriptor();
  if (specific.tag !== 5 || specific.end - at < 2) return undefined;
  const bits = (b[at]! << 8) | b[at + 1]!;
  const object = bits >> 11, rate = (bits >> 7) & 15, channels = (bits >> 3) & 15;
  // Plain AAC (1 to 4), or its extensions 5 and 29, whose frames are plain AAC-LC with more in them.
  const profile = object === 5 || object === 29 ? 2 : object;
  if (profile < 1 || profile > 4 || rate > 12 || channels < 1 || channels > 7) return undefined;
  return { profile, rate, channels };
};

/**
 * How far the track's own time is ahead of the time of the file (seconds), from its edit list. An AAC track begins
 * with a lead-in of the encoder (a frame or two) that the list cuts off; without it every sound would be heard that
 * much late against the picture. A track that starts after the file does has an empty edit first.
 */
const shiftOf = (b: Uint8Array, trak: Box, timescale: number, movieScale: number): number => {
  const edts = child(b, trak, 'edts'), elst = edts && child(b, edts, 'elst');
  if (!elst || !movieScale) return 0;
  const long = b[elst.start] === 1, each = long ? 20 : 12;
  let late = 0;
  for (let n = 0, count = u32(b, elst.start + 4); n < count && elst.start + 8 + (n + 1) * each <= elst.end; n++) {
    const at = elst.start + 8 + n * each;
    const length = long ? u64(b, at) : u32(b, at);
    const empty = long ? u32(b, at + 8) === 0xffffffff && u32(b, at + 12) === 0xffffffff : u32(b, at + 4) === 0xffffffff;
    if (empty) { late += length / movieScale; continue; }
    return (long ? u64(b, at + 8) : u32(b, at + 4)) / timescale - late;
  }
  return -late;
};

/** The first sound track of the index that is AAC. */
const soundTrack = (b: Uint8Array): Track | undefined => {
  const moov: Box = { type: 'moov', start: u32(b, 0) === 1 ? 16 : 8, end: b.length };
  if (child(b, moov, 'mvex')) return undefined;
  const mvhd = child(b, moov, 'mvhd');
  const movieScale = mvhd ? u32(b, mvhd.start + (b[mvhd.start] === 1 ? 20 : 12)) : 0;
  for (const trak of boxes(b, moov.start, moov.end).filter((x) => x.type === 'trak')) {
    const mdia = child(b, trak, 'mdia'), hdlr = mdia && child(b, mdia, 'hdlr'), mdhd = mdia && child(b, mdia, 'mdhd');
    if (!mdia || !hdlr || !mdhd || typeAt(b, hdlr.start + 8) !== 'soun') continue;
    const minf = child(b, mdia, 'minf'), stbl = minf && child(b, minf, 'stbl'), stsd = stbl && child(b, stbl, 'stsd');
    if (!stbl || !stsd) continue;
    const entry = boxes(b, stsd.start + 8, stsd.end)[0];
    if (!entry || entry.type !== 'mp4a') continue;
    const config = aacConfig(b, entry);
    if (!config) continue;
    const long = b[mdhd.start] === 1;
    const timescale = u32(b, mdhd.start + (long ? 20 : 12)), duration = long ? u64(b, mdhd.start + 24) : u32(b, mdhd.start + 16);
    if (timescale > 0) return { timescale, duration, config, stbl, shift: shiftOf(b, trak, timescale, movieScale) };
  }
  return undefined;
};

interface Sample { offset: number; size: number; time: number }

/** The samples of the track whose time is within [from, to) (in the track's own units), in the file's order, with their place in it. */
const samplesIn = (b: Uint8Array, stbl: Box, from: number, to: number): Sample[] | undefined => {
  const stts = child(b, stbl, 'stts'), stsc = child(b, stbl, 'stsc'), stsz = child(b, stbl, 'stsz');
  const stco = child(b, stbl, 'stco'), co64 = child(b, stbl, 'co64'), chunks = stco ?? co64;
  if (!stts || !stsc || !stsz || !chunks) return undefined;
  const fixed = u32(b, stsz.start + 4), count = u32(b, stsz.start + 8);
  const sizeOf = (i: number): number => fixed || u32(b, stsz.start + 12 + 4 * i);
  // The time of every sample, from the runs of equal lengths.
  const times = new Float64Array(count);
  let i = 0, time = 0;
  for (let run = 0, runs = u32(b, stts.start + 4); run < runs && i < count; run++) {
    const many = u32(b, stts.start + 8 + 8 * run), delta = u32(b, stts.start + 12 + 8 * run);
    for (let n = 0; n < many && i < count; n++, i++) { times[i] = time; time += delta; }
  }
  for (; i < count; i++) times[i] = time;
  const chunkCount = u32(b, chunks.start + 4);
  const chunkAt = (c: number): number => (stco ? u32(b, stco.start + 8 + 4 * c) : u64(b, chunks.start + 8 + 8 * c));
  const found: Sample[] = [];
  let sample = 0;
  for (let run = 0, runs = u32(b, stsc.start + 4); run < runs && sample < count; run++) {
    const first = u32(b, stsc.start + 8 + 12 * run) - 1, each = u32(b, stsc.start + 12 + 12 * run);
    const next = run + 1 < runs ? u32(b, stsc.start + 8 + 12 * (run + 1)) - 1 : chunkCount;
    for (let c = first; c < next && c < chunkCount && sample < count; c++) {
      let offset = chunkAt(c);
      for (let n = 0; n < each && sample < count; n++, sample++) {
        const size = sizeOf(sample);
        if (times[sample]! >= to) return found;
        if (times[sample]! >= from) found.push({ offset, size, time: times[sample]! });
        offset += size;
      }
    }
  }
  return found;
};

interface Span { offset: number; end: number; samples: Sample[] }

/** The spans of the file to read for these samples: pieces that lie close together in one span. */
export const spansOf = (samples: readonly Sample[]): Span[] => {
  const spans: Span[] = [];
  for (const s of [...samples].sort((a, b) => a.offset - b.offset)) {
    const last = spans[spans.length - 1];
    if (last && s.offset - last.end <= JOIN_BYTES) { last.end = Math.max(last.end, s.offset + s.size); last.samples.push(s); }
    else spans.push({ offset: s.offset, end: s.offset + s.size, samples: [s] });
  }
  return spans;
};

const adtsHeader = (config: Config, size: number): Uint8Array => {
  const length = size + 7;
  return Uint8Array.of(0xff, 0xf1, ((config.profile - 1) << 6) | (config.rate << 2) | (config.channels >> 2),
    ((config.channels & 3) << 6) | (length >> 11), (length >> 3) & 0xff, ((length & 7) << 5) | 0x1f, 0xfc);
};

/** The part of a track between `from` and `to` (seconds of the file). */
const partOf = async (index: Uint8Array, track: Track, read: ReadRange, from: number, to: number): Promise<PartSound | undefined> => {
  // The file's time to the track's own and back: the track's is ahead by its shift.
  const length = track.duration / track.timescale - track.shift;
  const samples = samplesIn(index, track.stbl, Math.max(0, from + track.shift - LEAD_SECONDS) * track.timescale, Math.max(0, Math.max(from, to) + track.shift + TAIL_SECONDS) * track.timescale);
  if (!samples) return undefined;
  // Past the end of the file's sound: nothing to read, and nothing to fetch the file for.
  if (samples.length === 0) return { bytes: new Uint8Array(0), start: from, length };
  const spans = spansOf(samples);
  if (spans.length > READS || spans.reduce((sum, s) => sum + s.end - s.offset, 0) > SOUND_BYTES) return undefined;
  // Each sample's bytes, as its span arrives.
  const frames = new Map<Sample, Uint8Array>();
  let next = 0;
  const worker = async (): Promise<void> => {
    for (let k = next++; k < spans.length; k = next++) {
      const span = spans[k]!, bytes = await read(span.offset, span.end - span.offset);
      for (const s of span.samples) frames.set(s, bytes.subarray(s.offset - span.offset, s.offset - span.offset + s.size));
    }
  };
  await Promise.all(Array.from({ length: Math.min(READS_AT_ONCE, spans.length) }, worker));
  const adts = new Uint8Array(samples.reduce((sum, s) => sum + s.size + 7, 0));
  let at = 0;
  const ordered = [...samples].sort((a, b) => a.time - b.time);
  for (const s of ordered) {
    const frame = frames.get(s);
    if (!frame || frame.length !== s.size) return undefined;
    adts.set(adtsHeader(track.config, s.size), at);
    adts.set(frame, at + 7);
    at += s.size + 7;
  }
  return { bytes: adts, start: ordered[0]!.time / track.timescale - track.shift, length };
};

/** The index of an MP4 or MOV file with AAC sound, or undefined where this reader does not apply. */
export const mp4Index = async (read: ReadRange): Promise<SoundIndex | undefined> => {
  const index = await readIndex(read);
  const track = index && soundTrack(index);
  if (!index || !track) return undefined;
  return { length: track.duration / track.timescale - track.shift, part: (partRead, from, to) => partOf(index, track, partRead, from, to) };
};

/** The sound of the file between `from` and `to` (seconds of the file), or undefined where this reader does not apply. */
export const mp4Sound = async (read: ReadRange, from: number, to: number): Promise<PartSound | undefined> => (await mp4Index(read))?.part(read, from, to);
