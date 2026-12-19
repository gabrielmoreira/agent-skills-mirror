/**
 * The waveforms in the sound bars of the timeline. The page used to fetch every sound file whole and decode it as soon
 * as the timeline was drawn, all at once; a clip's own sound is its video file, so opening a project of a few 1080p
 * clips downloaded and decoded all of them and froze the tab. Now a waveform is made only for a bar scrolled into
 * view, two at a time, and comes from the server (GET /api/peaks: a few hundred numbers measured by ffmpeg, preview/
 * peaks.ts). Where the server has no such route (a host that serves the Studio without it), the page decodes a sound
 * itself only when it is a small sound file; a video's sound is then drawn without a waveform.
 */
import { capped } from './audio-buffers';
import { fileUrl } from './ui';

/** Waveforms made at once. */
const AT_ONCE = 2;
/** The largest sound file the page fetches and decodes itself: effects and songs, never a clip. */
export const PAGE_DECODE_BYTES = 3 * 1024 * 1024;
const VIDEO_FILE = /\.(mp4|m4v|mov|webm|mkv|avi)$/i;
const PEAKS = 500;

/** Each file's waveform, made once for the page's life (null: none to draw). */
const made = new Map<string, Promise<number[] | null>>();
const drawn = new Map<string, number[] | null>();

const fromServer = async (file: string): Promise<number[] | undefined> => {
  const response = await fetch('/api/peaks?file=' + encodeURIComponent(file), { cache: 'no-store' }).catch(() => undefined);
  if (!response?.ok) return undefined;
  const body = await response.json().catch(() => undefined) as { peaks?: unknown } | undefined;
  return Array.isArray(body?.peaks) ? body.peaks.map(Number) : undefined;
};

/** The peaks of the first channel, as the server measures them: the largest |sample| of each 1/500 of the file. */
const peaksOf = (channel: Float32Array): number[] => Array.from({ length: PEAKS }, (_, i) => {
  const a = Math.floor((i * channel.length) / PEAKS), b = Math.max(a + 1, Math.floor(((i + 1) * channel.length) / PEAKS));
  let peak = 0;
  for (let j = a; j < b && j < channel.length; j++) peak = Math.max(peak, Math.abs(channel[j] ?? 0));
  return peak;
});

/** Without the server: a small sound file, fetched through fileUrl now (a host's link may last minutes) and decoded. */
const inPage = async (file: string): Promise<number[] | null> => {
  const stop = new AbortController();
  const response = await fetch(fileUrl(file), { signal: stop.signal });
  const bytes = response.ok ? await capped(response, stop, PAGE_DECODE_BYTES) : undefined;
  if (!bytes) return null;
  // Decoded at a low rate into a context that never plays: a peak a pixel wide needs no more.
  const data = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(bytes);
  return peaksOf(data.getChannelData(0));
};

/** video: the file is a clip of the project, whatever its name, so the page never downloads it for a waveform. */
export const waveform = (file: string, video: boolean): Promise<number[] | null> => {
  const known = made.get(file);
  if (known) return known;
  const value = (async () => (await fromServer(file)) ?? (video || VIDEO_FILE.test(file) ? null : inPage(file)))()
    .catch(() => null).then((peaks) => { drawn.set(file, peaks && peaks.length ? peaks : null); return drawn.get(file) ?? null; });
  made.set(file, value);
  return value;
};

const draw = (bar: HTMLElement, values: readonly number[]): void => {
  if (bar.classList.contains('wave-ready')) return;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 500 28'); svg.setAttribute('preserveAspectRatio', 'none');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', values.map((value, i) => 'M' + i + ' ' + (14 - Math.max(1, value * 13)) + 'v' + Math.max(2, value * 26)).join(''));
  path.setAttribute('stroke', '#69967c'); path.setAttribute('stroke-width', '0.8'); svg.append(path); bar.append(svg); bar.classList.add('wave-ready');
};

/**
 * Watches the sound bars of the lanes (elements with data-wave, the file of the sound) and draws each one's waveform
 * once it is in view. watch() is called after every rebuild of the lanes; footage: the files of the project's clips.
 */
export const mountWaves = (lanes: HTMLElement) => {
  const visible = new Set<HTMLElement>(), waiting: HTMLElement[] = [];
  let running = 0, clips = new Set<string>();
  const drawAll = (file: string): void => {
    const values = drawn.get(file);
    if (values) lanes.querySelectorAll<HTMLElement>('[data-wave]').forEach((bar) => { if (bar.dataset.wave === file) draw(bar, values); });
  };
  const pump = (): void => {
    while (running < AT_ONCE && waiting.length) {
      const bar = waiting.shift()!, file = bar.dataset.wave ?? '';
      if (!bar.isConnected || !visible.has(bar) || made.has(file)) continue;
      running++;
      void waveform(file, clips.has(file)).then(() => drawAll(file)).finally(() => { running--; pump(); });
    }
  };
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const bar = entry.target as HTMLElement, file = bar.dataset.wave ?? '';
      if (!entry.isIntersecting) { visible.delete(bar); continue; }
      visible.add(bar);
      if (drawn.has(file)) drawAll(file);
      else if (!made.has(file) && !waiting.includes(bar)) waiting.push(bar);
    }
    pump();
  });
  return {
    watch: (footage: ReadonlySet<string>): void => {
      clips = new Set(footage);
      seen.disconnect(); visible.clear(); waiting.length = 0;
      lanes.querySelectorAll<HTMLElement>('[data-wave]').forEach((bar) => {
        const values = drawn.get(bar.dataset.wave ?? '');
        if (values) draw(bar, values);
        else if (values === undefined) seen.observe(bar);
      });
    },
  };
};
