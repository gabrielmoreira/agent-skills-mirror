/**
 * The sound of a part of a WAV file, read without downloading the file. A music or voice track of a minute and a half
 * is 17 MB of plain samples, and the player needs the few seconds around the playhead. The file's first bytes say
 * where the samples are and how they are laid out; the bytes of the part are then one ranged request, and with a
 * header of their own they are a small WAV file that a browser decodes like any other.
 *
 * Answers undefined for what it does not read (compressed sound in a WAV wrapper, a file without a length), and the
 * caller then fetches the whole file.
 */
import type { PartSound, ReadRange, SoundIndex } from './mp4-sound';

/** The first read. A short effect lies within it whole, and is then not asked for again. */
const HEAD_BYTES = 64 * 1024;
/**
 * Read before and after the part: a decoder that changes the rate (a file at 44.1 kHz, heard at 48) smears the first
 * and last samples it has, and they must not be the ones heard where two parts join.
 */
const EDGE_SECONDS = 0.05;
/** Chunks looked at before the samples; a file with more before them is left to the caller. */
const CHUNKS = 32;

const u16 = (b: Uint8Array, at: number): number => b[at]! | (b[at + 1]! << 8);
const u32 = (b: Uint8Array, at: number): number => (b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16) | (b[at + 3]! << 24)) >>> 0;
const tag = (b: Uint8Array, at: number): string => String.fromCharCode(b[at]!, b[at + 1]!, b[at + 2]!, b[at + 3]!);

interface Layout { format: number; channels: number; rate: number; block: number; bits: number; data: number; frames: number }

/** A WAV file of these samples: the 44 bytes every decoder reads, then the samples. */
const wavFile = (layout: Layout, samples: Uint8Array): Uint8Array => {
  const file = new Uint8Array(44 + samples.length), view = new DataView(file.buffer);
  const text = (at: number, value: string): void => { for (let i = 0; i < 4; i++) file[at + i] = value.charCodeAt(i); };
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, layout.format, true); view.setUint16(22, layout.channels, true);
  view.setUint32(24, layout.rate, true); view.setUint32(28, layout.rate * layout.block, true);
  view.setUint16(32, layout.block, true); view.setUint16(34, layout.bits, true);
  text(36, 'data'); view.setUint32(40, samples.length, true);
  file.set(samples, 44);
  return file;
};

/** How the file is laid out, from its first bytes; `read` only where a chunk before the samples lies beyond them. */
const layoutOf = async (head: Uint8Array, read: ReadRange): Promise<Layout | undefined> => {
  if (head.length < 12 || tag(head, 0) !== 'RIFF' || tag(head, 8) !== 'WAVE') return undefined;
  const bytes = async (at: number, length: number): Promise<Uint8Array> => (at + length <= head.length ? head.subarray(at, at + length) : read(at, length));
  let fmt: Uint8Array | undefined;
  for (let at = 12, n = 0; n < CHUNKS; n++) {
    const top = await bytes(at, 8);
    if (top.length < 8) return undefined;
    const id = tag(top, 0), size = u32(top, 4);
    if (id === 'fmt ') fmt = await bytes(at + 8, Math.min(size, 40));
    if (id === 'data') {
      if (!fmt || fmt.length < 16) return undefined;
      // 0xFFFE: the format itself is in the extension, after 24 bytes.
      const format = u16(fmt, 0) === 0xfffe && fmt.length >= 26 ? u16(fmt, 24) : u16(fmt, 0);
      const channels = u16(fmt, 2), rate = u32(fmt, 4), block = u16(fmt, 12), bits = u16(fmt, 14);
      // Plain samples only: whole numbers (1) or floating point (3). A length of 0 or all ones: written as a stream, unknown.
      if ((format !== 1 && format !== 3) || !channels || !rate || !block || size === 0 || size === 0xffffffff) return undefined;
      return { format, channels, rate, block, bits, data: at + 8, frames: Math.floor(size / block) };
    }
    at += 8 + size + (size & 1);
  }
  return undefined;
};

/** The index of a WAV file: its length, and its sound between two places of it. */
export const wavIndex = async (read: ReadRange): Promise<SoundIndex | undefined> => {
  const head = await read(0, HEAD_BYTES);
  const layout = await layoutOf(head, read);
  if (!layout) return undefined;
  const length = layout.frames / layout.rate;
  return {
    length,
    part: async (partRead, from, to): Promise<PartSound | undefined> => {
      if (from >= length || to <= from) return { bytes: new Uint8Array(0), start: from, length };
      const first = Math.max(0, Math.floor((from - EDGE_SECONDS) * layout.rate)), last = Math.min(layout.frames, Math.ceil((to + EDGE_SECONDS) * layout.rate));
      const offset = layout.data + first * layout.block, size = (last - first) * layout.block;
      const got = offset + size <= head.length ? head.subarray(offset, offset + size) : await partRead(offset, size);
      const samples = got.subarray(0, got.length - (got.length % layout.block));
      if (samples.length === 0) return undefined;
      return { bytes: wavFile(layout, samples), start: first / layout.rate, length };
    },
  };
};
