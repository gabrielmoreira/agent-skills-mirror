/** The stream of screenshots a render pipes into ffmpeg (render/index.ts, render/chunked.ts). */
import type { ImageFormat, Session } from './session';

export const JPEG_QUALITY = 92;

/**
 * The screenshots of frames from .. to-1, in order. Frame n is drawn by page (n - from) modulo the page count, and
 * every page is asked a few frames ahead, so the pages draw side by side while the frames leave in order. A failure
 * ends the stream (so ffmpeg sees its input end) and is kept in box.
 */
export async function* screenshots(sessions: Session[], from: number, to: number, image: ImageFormat, box: { error?: unknown }, onProgress?: (f: number, t: number) => void): AsyncGenerator<Buffer> {
  const ahead = sessions.length * 2;
  const waiting: Promise<Buffer>[] = [];
  let asked = from;
  const ask = (upTo: number): void => {
    for (; asked < Math.min(to, upTo); asked++) {
      const shot = (sessions[(asked - from) % sessions.length] as Session).frame(asked, image, JPEG_QUALITY);
      shot.catch(() => undefined);
      waiting.push(shot);
    }
  };
  try {
    for (let n = from; n < to; n++) {
      ask(n + 1 + ahead);
      yield await (waiting.shift() as Promise<Buffer>);
      onProgress?.(n - from + 1, to - from);
    }
  } catch (e) {
    box.error = e;
  }
}
