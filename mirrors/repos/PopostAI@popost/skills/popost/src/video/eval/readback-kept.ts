/**
 * The text reader's lines of the last readback, by the bytes of the frame they were read from: readback.text.json in
 * the project, beside readback.json. A render after a local fix draws the other frames as before and the encoder writes
 * them the same (a title changed in the first 2 s of an 11 s video left 270 of its 330 frames the same, bit for bit; a
 * change near the end, the 272 before it), so readback reads only the frames that changed. The lines kept are the
 * reader's own for those very bytes: another reader (POPOST_OCR_CMD) reads every frame again. POPOST_VIDEO_CACHE=off
 * reads every frame and keeps nothing. describe keeps a reference's lines the same way, in a file of its own
 * (describe/parts.ts), so a second describe of the same video reads none of its frames again.
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { textReaderCommand } from '../text/reader-command';
import type { TextLine, TextReader, TextSample } from '../text/types';

/** Where the lines of the last readback are kept, in the project. */
export const TEXT_CACHE = 'readback.text.json';
const FORMAT = 'popost-video-readback-text';

interface KeptText { format: string; version: number; reader: string; frames: Record<string, TextLine[]> }

/** Whose lines they are: the reader's command, or the reader a caller gave (a test, a server task). */
const readerOf = (rt: Runtime): string => textReaderCommand(rt) ?? 'given';

/** The kept lines by the frame's SHA-256, or none when the file is missing, another format or another reader's. */
const keptLines = async (rt: Runtime, file: string, reader: string): Promise<Record<string, TextLine[]>> => {
  const kept = await rt.fs.readText(file).then((t) => JSON.parse(t) as Partial<KeptText>).catch(() => undefined);
  const ok = kept?.format === FORMAT && kept.version === 1 && kept.reader === reader && typeof kept.frames === 'object' && kept.frames !== null;
  return ok ? (kept.frames as Record<string, TextLine[]>) : {};
};

/**
 * The lines written whole or not at all (two commands may keep the same file at once); a file that cannot be written
 * only loses the time it would have saved, and the reading stands.
 */
const keepLines = async (rt: Runtime, file: string, kept: KeptText): Promise<void> => {
  const temporary = file + '.' + rt.randomUUID() + '.tmp';
  try {
    await rt.fs.writeFile(temporary, JSON.stringify(kept) + '\n');
    await rt.fs.rename(temporary, file);
  } catch {
    await rt.fs.rm(temporary).catch(() => undefined);
  }
};

/**
 * A reader that takes the lines of every frame whose bytes the last reading read (file) and reads the others with
 * reader, then keeps the lines of this reading's frames, and only those, in file. onKept is told how many frames'
 * lines it took, before the reader starts. Each call is one reading: of a reading done in several calls, file keeps
 * the last call's frames.
 */
export const keptReader = (rt: Runtime, file: string, reader: TextReader, onKept?: (kept: number, of: number) => void): TextReader => ({
  read: async (frames) => {
    if (rt.env.POPOST_VIDEO_CACHE === 'off') return reader.read(frames);
    const who = readerOf(rt);
    const [hashes, kept] = await Promise.all([Promise.all(frames.map(async (f) => sha256(await rt.fs.readFile(f.file)))), keptLines(rt, file, who)]);
    const old = hashes.map((h) => (Array.isArray(kept[h]) ? kept[h] : undefined));
    const missing = frames.filter((_f, i) => old[i] === undefined);
    onKept?.(frames.length - missing.length, frames.length);
    const read = new Map((missing.length ? await reader.read(missing) : []).map((s) => [s.frame, s.lines] as const));
    const found = frames.flatMap((f, i) => {
      const lines = old[i] ?? read.get(f.frame);
      return lines ? [{ hash: hashes[i] as string, sample: { frame: f.frame, lines } }] : [];
    });
    await keepLines(rt, file, { format: FORMAT, version: 1, reader: who, frames: Object.fromEntries(found.map((x) => [x.hash, x.sample.lines])) });
    return found.map((x): TextSample => x.sample).sort((a, b) => a.frame - b.frame);
  },
});
