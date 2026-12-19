import type { Resolved, ResolvedPlay } from '../../types';
import { sourceFrame } from '../../timeline/footage';

interface Clip { img: HTMLImageElement; play: ResolvedPlay; video?: HTMLVideoElement; active: boolean; time?: number; playing?: boolean }

/** Native decoding belongs to the interactive preview; export still uses deterministic extracted frames. */
/** onFailed(file): a native-only source (no frame pictures to fall back on) could not be loaded or decoded. */
export const nativeFootage = (doc: Document, r: Resolved, onFailed: (file: string) => void = () => undefined) => {
  const clips: Clip[] = [];
  const add = (selector: string, play: ResolvedPlay): void => {
    const img = doc.querySelector<HTMLImageElement>(selector + ' > img');
    if (img) clips.push({ img, play, active: false });
  };
  r.segments.forEach(s => { if (s.base.kind === 'video') add('[data-segment="' + CSS.escape(s.id) + '"]', s.base.play); });
  r.items.forEach(it => { if (it.play) add('[data-item="' + CSS.escape(it.id) + '"]', it.play); });
  const prepare = (clip: Clip, frame: number): void => {
    if (clip.video) return;
    const source = r.footage?.[clip.play.material], parent = clip.img.parentElement;
    if (!source || !parent) return;
    const video = doc.createElement('video');
    video.muted = true; video.playsInline = true; video.preload = 'auto'; video.hidden = true;
    video.style.display = 'none'; video.dataset.previewVideo = clip.play.material;
    const time = sourceFrame(clip.play, source, r.canvas.fps, Math.max(frame, clip.play.start)) / source.fps;
    clip.time = time;
    video.addEventListener('loadedmetadata', () => {
      if (video.paused && video.isConnected) video.currentTime = clip.time ?? time;
    }, { once: true });
    video.src = source.src.startsWith('project/') ? '/' + source.src : '/project/' + source.src.split('/').map(encodeURIComponent).join('/');
    const reveal = (): void => {
      if (!clip.active || !video.isConnected || parent.style.display === 'none') return;
      video.style.cssText = clip.img.style.cssText + ';position:absolute;inset:0;pointer-events:none;';
      video.hidden = false; video.style.visibility = ''; clip.img.style.visibility = 'hidden';
    };
    video.addEventListener('loadeddata', reveal);
    // Without frame pictures this element is the layer's only picture: a failure must be said, not shown as black.
    video.addEventListener('error', () => { if (source.dir === undefined && video.isConnected) onFailed(source.src.replace(/^project\//, '').split('/').map(decodeURIComponent).join('/')); });
    video.addEventListener('seeked', () => {
      if (!clip.playing && clip.active && clip.time !== undefined && Math.abs(video.currentTime - clip.time) > .5 / source.fps) {
        video.currentTime = clip.time;
        return;
      }
      reveal();
    });
    // Right after its picture, so an overlay of the segment (a frame after the picture) stays above the clip.
    clip.img.after(video); clip.video = video;
  };
  const release = (clip: Clip): void => {
    clip.video?.pause(); clip.video?.removeAttribute('src'); clip.video?.load(); clip.video?.remove();
    clip.video = undefined; clip.active = false; clip.img.style.visibility = '';
  };
  const sync = (frame: number, playing: boolean, speed: number): void => {
    // Bound decoder and network use: visible layers plus the next two clips, including their in-point seeks.
    const next = clips.filter(c => c.play.start > frame).sort((a, b) => a.play.start - b.play.start).slice(0, 2);
    for (const clip of clips) {
      if (next.includes(clip) || clip.img.parentElement?.style.display !== 'none') prepare(clip, frame);
      else if (clip.video) release(clip);
    }
    for (const clip of clips) {
      const source = r.footage?.[clip.play.material];
      const parent = clip.img.parentElement;
      const active = (playing || source?.dir === undefined) && !!source && !!parent && parent.style.display !== 'none';
      if (!active) {
        clip.video?.pause();
        if (clip.video) { clip.video.hidden = true; clip.video.style.display = 'none'; }
        clip.img.style.visibility = ''; clip.active = false;
        continue;
      }
      if (!source || !parent) continue;
      const video = clip.video!;
      video.hidden = false;
      video.style.cssText = clip.img.style.cssText + ';position:absolute;inset:0;pointer-events:none;';
      clip.img.style.visibility = video.readyState >= 2 ? 'hidden' : '';
      video.style.visibility = video.readyState >= 2 ? '' : 'hidden';
      const time = sourceFrame(clip.play, source, r.canvas.fps, frame) / source.fps;
      clip.time = time; clip.playing = playing;
      const rate = speed * clip.play.speed;
      video.playbackRate = Math.max(.0625, Math.min(16, rate));
      const tolerance = playing && clip.active ? .25 : .5 / source.fps;
      if (!video.seeking && Math.abs(video.currentTime - time) > tolerance) video.currentTime = time;
      const held = frame < clip.play.start || time >= (source.frames - 1) / source.fps;
      if (held || !playing) video.pause();
      else if (video.paused) void video.play().catch(() => undefined);
      clip.active = true;
    }
  };
  return { sync, needsPictures: (): boolean => clips.some(c => Boolean(c.video?.error && r.footage?.[c.play.material]?.dir && c.img.parentElement?.style.display !== 'none')), dispose: (): void => { clips.forEach(release); } };
};
