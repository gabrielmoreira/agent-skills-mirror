/**
 * The voice's times in a scene (page/times.ts, assets/video/times.js): the lines and words spoken in a scene's segment,
 * in seconds of the scene, given in the address of its frame; popostTimes reads them, and the list and page examples
 * bring their items on at them. The second half needs Chrome.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { PACKAGE_ROOT } from '../../src/testing/memory';
import { sceneAddress, sceneFileOf, sceneRate, sceneSeconds, sceneTimes, TIMES_KEY } from '../../src/video/page/times';
import { parseProject } from '../../src/video/project/schema';
import { resolve } from '../../src/video/timeline/resolve';
import { openSession } from '../../src/video/render/session';
import { readExample, setExample } from '../../src/video/scene/examples';
import { addLibrary } from '../../src/video/scene/library';
import type { Resolved, ResolvedSegment } from '../../src/video/types';

const rt = await createDiskRuntime();
afterAll(() => rt.cleanup());

const segment = (start: number, end: number, offset?: number): ResolvedSegment =>
  ({ id: 's', index: 1, start, end, base: { kind: 'scene', src: 'scenes/a.html', ...(offset !== undefined ? { offset } : {}) } }) as ResolvedSegment;
const resolved = (over: Partial<Resolved>): Resolved =>
  ({ canvas: { width: 640, height: 360, fps: 30 }, frames: 300, segments: [], items: [], audio: [], ...over }) as Resolved;

describe('the times of a scene', () => {
  it('gives the voice lines and words that start in its segment, in seconds of the scene', () => {
    const r = resolved({
      speech: { voice: [[10, 40], [58, 90], [95, 130], [150, 170]], dialogue: [] },
      words: [{ track: 'voice', tokens: [{ text: 'Hello', start: 58, end: 70, confidence: 1 }, { text: 'price', start: 95, end: 110, confidence: 1 }, { text: 'late', start: 151, end: 160, confidence: 1 }] }],
    });
    // A line that starts four frames before the cut still belongs to the shot, at its start.
    expect(sceneTimes(r, segment(62, 150))).toEqual({
      seconds: 2.933,
      lines: [{ at: 0, end: 0.933 }, { at: 1.1, end: 2.267 }],
      words: [{ text: 'Hello', at: 0, end: 0.267 }, { text: 'price', at: 1.1, end: 1.6 }],
    });
    // A scene that starts later in its own clock (offset) counts from there.
    expect(sceneTimes(r, segment(62, 150, 2))?.lines[1]).toEqual({ at: 3.1, end: 4.267 });
    expect(sceneTimes(r, segment(180, 240))).toBeUndefined();
  });

  it('takes the caption lines of a video without a voice, and puts the times in the address', () => {
    const cue = (index: number, start: number, end: number) => ({ id: 'subs#' + index, type: 'text', start, end, cue: { track: 'subs', index } });
    const r = resolved({ items: [cue(0, 0, 20), cue(1, 30, 50), cue(1, 30, 55), cue(2, 60, 80)] as Resolved['items'] });
    expect(sceneTimes(r, segment(25, 90))?.lines).toEqual([{ at: 0.167, end: 1 }, { at: 1.167, end: 1.833 }]);
    const address = sceneAddress(r, segment(25, 90), 'scenes/a.html');
    expect(address.startsWith('scenes/a.html#' + TIMES_KEY)).toBe(true);
    expect(sceneFileOf(address)).toBe('scenes/a.html');
    expect(sceneAddress(r, segment(100, 120), 'scenes/a.html')).toBe('scenes/a.html');
  });

  it('runs a scene written for another length at its rate, and gives the lines clips say by their beats', () => {
    const r = resolved({
      speech: { voice: [[70, 100]], dialogue: [] },
      said: [{ play: 'win', line: 1, beat: 7, start: 64, end: 94 }, { play: 'win', line: 2, beat: 8, start: 100, end: 140 }, { play: 'win', line: 3, start: 141, end: 145 }, { play: 'other', line: 1, beat: 9, start: 160, end: 170 }],
    });
    const slow = { ...segment(60, 150), base: { kind: 'scene', src: 'scenes/a.html', rate: 0.5 } } as ResolvedSegment;
    // The scene was written for 1.5 s of a 3 s shot: its clock runs half as fast; a line without a beat is left out.
    expect(sceneTimes(r, slow)).toEqual({ seconds: 1.5, lines: [{ at: 0.167, end: 0.667 }], words: [], beats: [{ beat: 7, at: 0.067, end: 0.567 }, { beat: 8, at: 0.667, end: 1.333 }] });
    expect(sceneSeconds(slow, 90, 30)).toBe(0.5);
    expect(sceneSeconds(segment(60, 150, 2), 90, 30)).toBe(3);
    // Without lines clips say (a project not timed by speech) the times are as they were, with no "beats".
    expect(sceneTimes(resolved({ speech: { voice: [[70, 100]], dialogue: [] } }), segment(60, 150))).toEqual({ seconds: 3, lines: [{ at: 0.333, end: 1.333 }], words: [] });
  });

  it('resolves "planned" into the rate of the scene\'s clock, for a scene base and an overlay', () => {
    const p = parseProject({ version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'pic', kind: 'image', file: 'a.png' }], segments: [{ id: 'a', frames: 120, base: { scene: 'scenes/a.html', planned: 2 } }, { id: 'b', frames: 60, base: { material: 'pic', overlay: { scene: 'scenes/o.html', planned: 3 } } }, { id: 'c', frames: 30, base: { scene: 'scenes/c.html' } }] });
    expect(p.problems).toEqual([]);
    const r = resolve(p.project!, {});
    expect(r.segments.map((x) => sceneRate(x))).toEqual([0.5, 1.5, undefined]);
  });

  it('popost-times.js reads them: lines, ends, and a word said over several tokens, after a time', async () => {
    const code = await readFile(path.join(PACKAGE_ROOT, 'assets/video/times.js'), 'utf8');
    const run = (times: unknown) => {
      const sandbox: { window: Record<string, unknown>; location: { hash: string } } = { window: {}, location: { hash: times ? '#' + TIMES_KEY + encodeURIComponent(JSON.stringify(times)) : '' } };
      vm.runInNewContext(code, sandbox);
      return sandbox.window.popostTimes as { voiced: boolean; seconds: number | null; line: (n: number, o?: number) => number | undefined; lineEnd: (n: number, o?: number) => number | undefined; word: (t: string, o?: number, after?: number) => number | undefined };
    };
    const T = run({ seconds: 4, lines: [{ at: 0, end: 1.2 }, { at: 1.5, end: 3 }], words: [{ text: '我们', at: 0.1, end: 0.3 }, { text: '爆款', at: 0.4, end: 0.7 }, { text: '复刻,', at: 0.7, end: 1 }, { text: 'The', at: 1.5, end: 1.7 }, { text: 'Price!', at: 1.8, end: 2.1 }, { text: '爆款', at: 2.4, end: 2.6 }] });
    expect([T.voiced, T.seconds, T.line(2), T.line(3), T.line(3, 9), T.lineEnd(1)]).toEqual([true, 4, 1.5, undefined, 9, 1.2]);
    expect([T.word('爆款复刻'), T.word('price'), T.word('the price'), T.word('爆款', 0, 1.5), T.word('nothing', -1)]).toEqual([0.4, 1.8, 1.5, 2.4, -1]);
    const none = run(undefined);
    expect([none.voiced, none.seconds, none.line(1, 0.5), none.word('x', 2)]).toEqual([false, null, 0.5, 2]);
    // The lines clips say, by their beats; what the shot did not have is recorded while it had times.
    const B = run({ seconds: 4, lines: [{ at: 0, end: 1 }], words: [], beats: [{ beat: 7, at: 0.2, end: 1.4 }] }) as unknown as { beat: (n: number, o?: number) => number | undefined; beatEnd: (n: number, o?: number) => number | undefined; line: (n: number, o?: number) => number | undefined; word: (t: string, o?: number) => number | undefined; missed: string[] };
    expect([B.beat(7), B.beatEnd(7), B.beat(8, 3), B.line(2, 2), B.line(2, 2), B.word('x', 1)]).toEqual([0.2, 1.4, 3, 2, 2, 1]);
    expect(B.missed).toEqual(['beat 8', 'line 2']);
    expect((none as unknown as { missed: string[] }).missed).toEqual([]);
  });
});

describe.skipIf(!hasChrome())('the times in the renderer', () => {
  it('reach the scene as it loads, and the list brings each card on at its caption line', async () => {
    const dir = path.join(rt.dir, 'timed');
    await mkdir(path.join(dir, 'scenes'), { recursive: true });
    await addLibrary(rt, dir, 'times');
    await writeFile(path.join(dir, 'scenes', 'probe.html'), '<!doctype html><html><head><meta charset="utf-8"><style>html, body { margin: 0; width: 640px; height: 360px; } p { font-size: 40px; }</style></head><body>'
      + '<p id="t"></p><script src="../lib/popost-times.js"></script><script>document.getElementById("t").textContent = popostTimes.lines.map(function (l) { return l.at; }).join(",") + "|" + popostTimes.line(2, -1) + "|" + popostTimes.seconds;'
      + 'window.__popostScene = { render: function () {} };</script></body></html>');
    const list = setExample(await readExample(rt, 'list-cards'), ['title=Tools', 'items=Find ideas|Remake|Review', 'lead=0.15'], [640, 360]);
    expect(list.problems).toEqual([]);
    await writeFile(path.join(dir, 'scenes', 'list.html'), list.html);
    const cues = [
      { text: 'Our tools', during: { segment: 'list', from: 0, to: 20 } }, { text: 'Find ideas', during: { segment: 'list', from: 30, to: 50 } },
      { text: 'Remake', during: { segment: 'list', from: 60, to: 80 } }, { text: 'Review', during: { segment: 'list', from: 90, to: 110 } },
      { text: 'Probe one', during: { segment: 'probe', from: 15, to: 40 } },
    ];
    await writeFile(path.join(dir, 'video.json'), JSON.stringify({
      version: 1, canvas: { width: 640, height: 360, fps: 30 }, materials: [],
      segments: [{ id: 'lead', frames: 15, base: { color: '#000000' } }, { id: 'list', frames: 120, base: { scene: 'scenes/list.html' } }, { id: 'probe', frames: 60, base: { scene: 'scenes/probe.html' } }],
      tracks: [{ id: 'subs', type: 'caption', box: [0.05, 0.85, 0.9, 0.1], style: 'caption', cues }],
    }));
    const session = await openSession(rt, dir, { reuse: false });
    try {
      const shown = async (frame: number, segment: number): Promise<string[]> =>
        ((await session.scenes({ frame, segment }))[0]?.texts ?? []).filter((t) => t.visible).map((t) => t.text);
      // Line 2 of the list's shot starts at 1 s: the first card at 0.85 s; Remake at 1.85 s, Review at 2.85 s.
      expect(await shown(15 + 54, 1)).toEqual(expect.arrayContaining(['Tools', 'Find ideas']));
      expect(await shown(15 + 54, 1)).not.toContain('Remake');
      expect(await shown(15 + 72, 1)).toContain('Remake');
      expect(await shown(15 + 72, 1)).not.toContain('Review');
      expect(await shown(15 + 110, 1)).toContain('Review');
      const probe = await session.scenes({ frame: 15 + 120 + 30, segment: 2 });
      expect(probe[0]?.src).toBe('scenes/probe.html');
      expect(probe[0]?.texts.map((t) => t.text)).toEqual(['0.5|-1|2']);
      expect(session.errors()).toEqual([]);
    } finally { await session.close(); }
  }, 300_000);
});
