// Maintainer tool (not part of the CLI, not shipped in the npm package): draws every entry of the effects catalogue
// in the renderer, each as the scene of a later shot (so that it loads in a layer that is not displayed, as the scenes
// of a real video do), and writes which entries fail and why:
//   - a lint error, a script that throws, a file that does not load;
//   - the same picture at six moments of its length (nothing moves, or nothing is drawn): 0.1, 0.5, 0.8 and 1.2 s,
//     where most entries make their entrance, then 60% and 90% of it;
//   - a different picture when it loads hidden (as the scene of a later shot) than when it loads shown (as the first
//     shot of a project of its own), at the same moment: it depends on being shown while it loads; or a different
//     picture each time its page loads (a random number the scene does not seed, or the clock);
//   - a frame that is not the same picture when it is drawn again after later frames (it does not follow from its
//     time alone); a difference in the smoothing of an edge, under 0.4% of the pixels, does not count.
//
//   node_modules/.bin/vite-node skills/popost/tools/video/verify-examples.ts "" skills/popost/tools/video/hyperframes-unverified.json
//   node_modules/.bin/vite-node skills/popost/tools/video/verify-examples.ts badge-pop,glitch /tmp/out.json
//
// The second argument is where the failures go, as { "name": "reason" }. port-hyperframes.mjs reads
// hyperframes-unverified.json and leaves those items out of the catalogue with that reason: run the port, this
// check, and the port again. Run it under the machine's lock for heavy jobs; it takes about half an hour.
import { writeFile } from 'node:fs/promises';
import { createDiskRuntime } from '../../src/testing/disk';
import { DEFAULT_FONT_BASE_URL } from '../../src/fonts/source';
import { runFfmpegOk } from '../../src/video/media/ffmpeg';
import { openSession } from '../../src/video/render/session';
import { librariesOf, readCatalogue, readExample, setExample } from '../../src/video/scene/examples';
import { addFonts, fontRolesOf } from '../../src/video/scene/fonts';
import { addLibrary } from '../../src/video/scene/library';
import { lintScene } from '../../src/video/scene/lint';

// The font roles scenes link come from the download cache, or from the public font bucket into it: the only network
// this check uses.
const rt = await createDiskRuntime({
  env: Object.fromEntries(['HOME', 'POPOST_CACHE_DIR'].flatMap((k) => (process.env[k] ? [[k, process.env[k]]] : []))),
  fetchHandler: (request) => (request.url.startsWith(DEFAULT_FONT_BASE_URL + '/') ? fetch(request) : Promise.reject(new Error('only the font library is downloaded here'))),
});

/** The share of the pixels of two pictures of one size that differ by more than 32 levels. */
const differing = async (a: Buffer, b: Buffer): Promise<number> => {
  await rt.fs.writeFile(rt.path.join(rt.dir, 'a.png'), a);
  await rt.fs.writeFile(rt.path.join(rt.dir, 'b.png'), b);
  const raw = (await runFfmpegOk(rt, ['-loglevel', 'error', '-i', rt.path.join(rt.dir, 'a.png'), '-i', rt.path.join(rt.dir, 'b.png'), '-lavfi', 'blend=all_mode=difference,format=gray', '-f', 'rawvideo', '-'])).stdout;
  let n = 0;
  for (const v of raw) if (v > 32) n++;
  return n / Math.max(1, raw.length);
};
const cat = await readCatalogue(rt);
const only = process.argv[2] ? process.argv[2].split(',') : undefined;
const entries = cat.entries.filter((e) => !only || only.includes(e.name));
const BATCH = 8, FPS = 30;
/** A scene drawn after loading hidden that differs from itself loaded shown in more than this share of its pixels. */
const HIDDEN_SHARE = 0.02;
/** The local frames both drawings are compared at, and the later-shot pictures of them, by entry. */
const probes = new Map<string, { frames: number[]; pictures: Buffer[]; html: string; libs: string[] }>();
/** The font roles scenes link, installed into their project: downloaded once into the cache, so tried three times. */
const installFonts = async (dir: string, pages: readonly string[]): Promise<void> => {
  const roles = [...new Set(pages.flatMap(fontRolesOf))];
  for (let attempt = 1; roles.length; attempt++) {
    try { await addFonts(rt, dir, roles); return; } catch (e) { if (attempt >= 3) throw e; }
  }
};

const out: Record<string, { ok: boolean; why?: string }> = {};
for (let b = 0; b < entries.length; b += BATCH) {
  const batch = entries.slice(b, b + BATCH);
  const dir = rt.path.join(rt.dir, 'p' + b);
  await rt.fs.mkdir(rt.path.join(dir, 'scenes'));
  const libs = new Set<string>();
  const segs: { id: string; frames: number; base: { scene: string } | { color: string } }[] = [{ id: 'lead', frames: 6, base: { color: '#000000' } }];
  for (const e of batch) {
    const ex = await readExample(rt, e.name);
    const html = setExample(ex, [], [1280, 720]).html;
    const lint = lintScene(html, e.name).filter((p) => p.level === 'error');
    if (lint.length) { out[e.name] = { ok: false, why: 'lint: ' + lint[0]?.message.slice(0, 120) }; continue; }
    librariesOf(html).forEach((l) => libs.add(l));
    await rt.fs.writeFile(rt.path.join(dir, 'scenes', e.name + '.html'), html);
    segs.push({ id: e.name, frames: Math.max(30, Math.round(Math.min(8, e.seconds || 3) * FPS)), base: { scene: 'scenes/' + e.name + '.html' } });
  }
  for (const l of libs) await addLibrary(rt, dir, l);
  await installFonts(dir, await Promise.all(segs.flatMap((s) => ('scene' in s.base ? [rt.fs.readText(rt.path.join(dir, s.base.scene))] : []))));
  await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({ version: 1, canvas: { width: 1280, height: 720, fps: FPS }, materials: [], segments: segs, tracks: [] }));
  try {
    const session = await openSession(rt, dir, { reuse: false, scale: 0.5 });
    try {
      let start = 0;
      for (const s of segs) {
        if (s.id === 'lead') { start += s.frames; continue; }
        const before = session.errors().length;
        const frames = [...new Set([3, 15, 24, 36, Math.floor(s.frames * 0.6), Math.floor(s.frames * 0.9)].map((f) => start + Math.min(s.frames - 1, f)))];
        const first: Buffer[] = [];
        for (const f of frames) first.push(await session.frame(f));
        const again: Buffer[] = [];
        for (const f of [...frames].reverse()) again.unshift(await session.frame(f));
        const errs = [...new Set(session.errors().slice(before))];
        // Not byte for byte: Chrome keeps a layer drawn at the size it last had, so a scaled or turned element can
        // differ by the smoothing of its edge after another frame. A picture that really differs does so over an area.
        let same = true;
        for (const [i, x] of first.entries()) if (!x.equals(again[i] as Buffer) && (await differing(x, again[i] as Buffer)) > 0.004) same = false;
        const still = first.every((x) => x.equals(first[0] as Buffer));
        const source = await rt.fs.readText(rt.path.join(dir, 'scenes', s.id + '.html'));
        probes.set(s.id, { frames: frames.map((f) => f - start), pictures: first, html: source, libs: librariesOf(source) });
        out[s.id] = errs.length ? { ok: false, why: 'error: ' + errs[0]?.slice(0, 140) } : !same ? { ok: false, why: 'not the same picture when drawn again' } : still ? { ok: false, why: 'the same picture at three times' } : { ok: true };
        start += s.frames;
      }
    } finally { await session.close(); }
  } catch (e) {
    for (const s of segs) if (!out[s.id]) out[s.id] = { ok: false, why: 'batch: ' + String((e as Error).message).split('\n')[0]?.slice(0, 160) };
  }
  process.stderr.write(b + ' ');
}
/** The pictures of a project of its own at these frames, or undefined when it does not open. */
const drawnAt = async (dir: string, frames: readonly number[]): Promise<Buffer[] | undefined> => {
  try {
    const session = await openSession(rt, dir, { reuse: false, scale: 0.5 });
    try {
      const pictures: Buffer[] = [];
      for (const f of frames) pictures.push(await session.frame(f));
      return pictures;
    } finally { await session.close(); }
  } catch { return undefined; }
};
/** The largest share of differing pixels between pictures of the same moments. */
const mostDiffering = async (a: readonly Buffer[], b: readonly Buffer[]): Promise<number> => {
  let share = 0;
  for (const [i, x] of a.entries()) if (b[i] && !x.equals(b[i] as Buffer)) share = Math.max(share, await differing(x, b[i] as Buffer));
  return share;
};
/** A project of the entry alone (after a shot of colour, when later is given: then it loads hidden). */
const projectOf = async (name: string, p: { frames: number[]; html: string; libs: string[] }, later: boolean): Promise<string> => {
  const dir = rt.path.join(rt.dir, (later ? 'later-' : 'alone-') + name);
  await rt.fs.mkdir(rt.path.join(dir, 'scenes'));
  await rt.fs.writeFile(rt.path.join(dir, 'scenes', name + '.html'), p.html);
  for (const l of p.libs) await addLibrary(rt, dir, l);
  await installFonts(dir, [p.html]);
  const scene = { id: name, frames: Math.max(...p.frames) + 1, base: { scene: 'scenes/' + name + '.html' } };
  await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({ version: 1, canvas: { width: 1280, height: 720, fps: FPS }, materials: [], segments: later ? [{ id: 'first', frames: LEAD, base: { color: '#222222' } }, scene] : [scene], tracks: [] }));
  return dir;
};
/** The shot of colour before the entry in the project that loads it hidden. */
const LEAD = 30;
/**
 * Each entry that passed, drawn as the first shot of a project of its own, against its later-shot picture of the batch.
 * Where they differ, the batch is not the only cause it can have (eight scenes share one page there): the entry is drawn
 * again after one shot of colour, and only a difference that stays fails it.
 */
for (const [name, p] of probes) {
  if (!out[name]?.ok) continue;
  const shown = await drawnAt(await projectOf(name, p, false), p.frames);
  if (!shown || (await mostDiffering(shown, p.pictures)) <= HIDDEN_SHARE) continue;
  const hidden = await drawnAt(await projectOf(name, p, true), p.frames.map((f) => f + LEAD));
  const share = hidden ? await mostDiffering(shown, hidden) : 0;
  if (share <= HIDDEN_SHARE) continue;
  // The same project in a page of its own again: a picture that changes from page to page has another cause.
  const again = await drawnAt(await projectOf(name, p, false), p.frames);
  const drift = again ? await mostDiffering(shown, again) : 0;
  out[name] = drift > HIDDEN_SHARE
    ? { ok: false, why: 'not the same picture when its page loads again: ' + (drift * 100).toFixed(1) + '% of the pixels differ (a random number or a clock that is not its time)' }
    : { ok: false, why: 'the same picture only when it loads shown: ' + (share * 100).toFixed(1) + '% of the pixels differ when it loads hidden' };
}

const bad = Object.entries(out).filter(([, v]) => !v.ok);
if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(Object.fromEntries(bad.map(([k, v]) => [k, v.why ?? 'failed'])), null, 1) + '\n');
console.log(JSON.stringify({ total: Object.keys(out).length, ok: Object.keys(out).length - bad.length, bad: bad.length }));
await rt.cleanup();
