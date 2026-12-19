/**
 * The voice-over in takes (retarget/takes.ts): the narration's consecutive lines are spoken in one call, the lines are
 * found in it by the speaker's word times, and the picture follows the voice. A take is cut only between two lines
 * when a reference hold is requested, or --keep-length keeps a beat, and then in a pause the speaker really left. A
 * fake speaker that times its words writes tones of known lengths, silent at its commas; the parts that cut and mix
 * audio need ffmpeg.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import { createTestRuntime } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { reflow, type RetargetPlan } from '../../src/video/retarget/index';
import { speakRetarget, spokenPrice } from '../../src/video/retarget/speak';
import { quietRuns } from '../../src/video/retarget/pauses';
import { flowOf, lengthCap, lineSpans, pauseBetween, piecesOf, punctuates, sentencesOf, takesOf, takeText, TAKE_MAX } from '../../src/video/retarget/takes';
import { decodeMono } from '../../src/video/sound/pcm';
import type { TextTrack } from '../../src/video/text/types';
import type { Measure } from '../../src/video/types';
import type { Speaker } from '../../src/video/voice/index';
import { ENV, fakePlatform } from './hosted-fake';

describe('takes of a narration', () => {
  it('joins lines with a light pause where a line has no punctuation of its own', () => {
    expect(takeText(['先说结论', '再说原因'])).toBe('先说结论，再说原因');
    expect(takeText(['好！', '走'])).toBe('好！走');
    expect(takeText(['Hello', 'world.'])).toBe('Hello, world.');
  });

  it('reads on over a caption broken inside a phrase when the narration punctuates its lines', () => {
    expect(punctuates(['比如把面霜换成牙膏，', '沙虫换成', '巨龙。'])).toBe(true);
    expect(punctuates(['先说结论', '再说原因'])).toBe(false);
    expect(punctuates(['先说结论', '再说原因', '最后总结。'])).toBe(false);
    expect(takeText(['打开一个', '新对话。'], true)).toBe('打开一个新对话。');
    expect(takeText(['open a', 'new chat.'], true)).toBe('open a new chat.');
    expect(takesOf(['比如把面霜换成牙膏，', '沙虫换成', '巨龙。']).map((t) => t.text)).toEqual(['比如把面霜换成牙膏，沙虫换成巨龙。']);
  });

  it('reads the sentences of a narration, whatever the captions that draw them', () => {
    const lines = ['先给你的', 'Codex 装上', 'Popost', '', '打开一个', '新对话'];
    const s = sentencesOf(lines, ['先给你的 Codex 装上 Popost。', '打开一个新对话。']);
    if ('problem' in s) throw new Error(s.problem);
    expect([s.first, s.last, s.ends]).toEqual([[0, 0, 0, -1, 1, 1], [0, 0, 0, -1, 1, 1], [false, false, true, true, false, true]]);
    expect(takesOf(lines, s).map((t) => [t.lines, t.text])).toEqual([[[0, 1, 2], '先给你的 Codex 装上 Popost。'], [[4, 5], '打开一个新对话。']]);
    // Other words, words left over, and a beat the voice skips inside a sentence are refused, with the place.
    expect(sentencesOf(['打开一个', '新对话'], ['打开一个新窗口。'])).toEqual({ problem: expect.stringContaining('captions[1] has "对" where narration[0] has "窗"') });
    expect(sentencesOf(['打开一个'], ['打开一个新对话。'])).toEqual({ problem: expect.stringContaining('narration[0] goes on with "新" after the last line') });
    expect(sentencesOf(['打开一个', '', '新对话'], ['打开一个新对话。'])).toEqual({ problem: expect.stringContaining('captions[1] is not said by the voice, in the middle of a sentence') });
  });

  it('never speeds a reading up more than --fit-tempo allows, also below the default', () => {
    expect([lengthCap(), lengthCap(1.12), lengthCap(1.5), lengthCap(1)]).toEqual([1.25, 1.12, 1.5, 1]);
  });

  it('finds the pauses of a sound, and the one between two lines', () => {
    const rate = 16000, pcm = new Float32Array(rate * 2);
    const tone = (from: number, to: number): void => { for (let i = Math.round(from * rate); i < Math.round(to * rate); i++) pcm[i] = 0.3 * Math.sin((2 * Math.PI * 330 * i) / rate); };
    tone(0, 0.5); tone(0.7, 1.2); tone(1.23, 2);
    // 0.5..0.7 is a pause; 1.20..1.23 is too short to be one.
    expect(quietRuns(pcm, rate)).toEqual([{ start: 0.5, end: 0.7 }]);
    // A long take at a rate whose frames are not whole hundredths of a second: a pause a minute in is where it is.
    const long = new Float32Array(22050 * 62).fill(0.3);
    long.fill(0, 22050 * 60, Math.round(22050 * 60.3));
    const [late] = quietRuns(long, 22050);
    expect(Math.abs((late?.start ?? 0) - 60)).toBeLessThan(0.015);
    expect(Math.abs((late?.end ?? 0) - 60.3)).toBeLessThan(0.015);
    // Word times that run 0.1 s late: the pause is still the one found, and the cut is its middle.
    expect(pauseBetween([{ start: 0.5, end: 0.7 }], { start: 0.1, end: 0.8 }, { start: 0.8, end: 1.3 })).toBe(0.6);
    expect(pauseBetween([{ start: 0.5, end: 0.7 }], { start: 1.3, end: 1.9 }, { start: 1.9, end: 2.4 })).toBeUndefined();
    // Word times that run 0.25 s early: the pause after the clause (1.05..1.4) is found, not the short gap before it.
    expect(pauseBetween([{ start: 0.6, end: 0.66 }, { start: 1.05, end: 1.4 }], { start: 0, end: 0.8 }, { start: 0.82, end: 1.6 })).toBe(1.225);
    // A pause inside a short next line is not the one between the lines.
    expect(pauseBetween([{ start: 1.12, end: 1.5 }], { start: 0, end: 0.8 }, { start: 0.8, end: 1.0 })).toBeUndefined();
  });

  it('cuts a held beat in the pause that is heard, and not where the voice reads on', () => {
    const take = { lines: [0, 1, 2], text: '' };
    // The speaker's word times hide the pause after line 0 (0.5..0.7 in the sound) and there is none after line 1.
    const spans = [{ start: 0, end: 0.8 }, { start: 0.8, end: 1.3 }, { start: 1.3, end: 1.8 }];
    const ref = { starts: [0, 60, 150], slots: [60, 90, 60] };
    const pauses = [{ start: 0.5, end: 0.7 }];
    expect(piecesOf(take, spans, ref, 30, true, false, { pauses }).map((p) => [p.lines, p.from])).toEqual([[[0], 0], [[1, 2], 0.6]]);
    // Where the speaker left no pause nothing is cut, also for a hold of the reference: no cut by word times alone.
    expect(piecesOf(take, spans, { starts: [0, 60, 250], slots: [60, 90, 60] }, 30, false, true, { pauses }).map((p) => p.lines)).toEqual([[0, 1, 2]]);
    // A line that runs on into the next is not cut off it, pause or not.
    expect(piecesOf(take, spans, ref, 30, true, false, { pauses, runsOn: (i) => i === 0 })).toEqual([{ lines: [0, 1, 2], from: 0 }]);
  });

  it('ends a take where the voice says nothing, and before it grows past its length', () => {
    expect(takesOf(['甲', '', '乙', '丙']).map((t) => [t.lines, t.text])).toEqual([[[0], '甲'], [[2, 3], '乙，丙']]);
    const long = '字'.repeat(Math.ceil(TAKE_MAX / 2));
    expect(takesOf([long, long, long]).map((t) => t.lines)).toEqual([[0], [1], [2]]);
  });

  it('finds each line in the take by the words said, also a word said otherwise', () => {
    const words = [{ text: '甲', start: 0, end: 0.2 }, { text: '乙', start: 0.2, end: 0.4 }, { text: '冰', start: 0.7, end: 0.9 }, { text: '丁', start: 0.9, end: 1.1 }];
    expect(lineSpans(['甲乙', '丙丁'], words)).toEqual({ spans: [{ start: 0, end: 0.4 }, { start: 0.7, end: 1.1 }], matched: 0.75 });
  });

  it('cuts a take only where the reference holds the picture, or a held beat needs more time than the voice', () => {
    const take = { lines: [0, 1, 2], text: '' };
    const spans = [{ start: 0, end: 0.5 }, { start: 0.8, end: 1.3 }, { start: 1.6, end: 2.1 }];
    // Beats 0 and 1 touch; 45 frames (1.5 s) lie between beats 1 and 2.
    const ref = { starts: [0, 60, 195], slots: [60, 90, 60] };
    expect(piecesOf(take, spans, ref, 30, false, true)).toEqual([{ lines: [0, 1], from: 0, to: 1.45, why: 'the reference holds the picture 1.5 s before the next line' }, { lines: [2], from: 1.45 }]);
    expect(piecesOf(take, spans, ref, 30, true).map((p) => p.lines)).toEqual([[0], [1], [2]]);
    expect(piecesOf(take, spans, ref, 30, false)).toEqual([{ lines: [0, 1, 2], from: 0 }]);
    const flow = flowOf(piecesOf(take, spans, ref, 30, false, true), (i) => spans[i] as { start: number; end: number }, 30, 3);
    expect(flow).toEqual({ frames: [15, 15, 15], next: [24, undefined, undefined] });
  });

  it('re-flows a beat tied to the next line of its take to that line\'s start, the reference pause given way', () => {
    const r = reflow([{ start: 0, end: 30 }, { start: 40, end: 70 }, { start: 100, end: 130 }], [20, 20, 20], 150, false, [25, undefined, undefined]);
    expect([r.starts, r.total]).toEqual([[0, 25, 79], 123]);
  });

  it('is priced a take at a time', async () => {
    const platform = fakePlatform();
    const rt = createTestRuntime({ env: { ...ENV, POPOST_VIDEO_CACHE: 'off' }, fetchHandler: platform.handler });
    const items = await spokenPrice(rt, { shots: [], captions: ['甲乙', '丙丁', '', '庚辛'] }, []);
    expect(items.map((i) => i.what.split('"')[1])).toEqual(['甲乙，丙丁', '庚辛']);
  });
});

const rt = await createDiskRuntime();
const ffmpeg = await hasFfmpeg(rt);
afterAll(() => rt.cleanup());

const still = { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 };
const shot = (index: number, start: number, end: number) => ({ index, start, end, camera: still, background: '#203040', palette: [{ hex: '#203040', share: 0.5 }], events: [] });
const measure: Measure = {
  version: 1,
  source: { width: 720, height: 1280, fps: 30, frames: 300, duration: 10, hasAudio: true },
  boundaries: [{ frame: 150, kind: 'cut', start: 149, end: 150, confidence: 1 }],
  shots: [shot(0, 0, 150), shot(1, 150, 300)],
  rhythm: { step: 3, change: Array.from({ length: 99 }, () => 0.01) },
  signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
};
const cue = (text: string, start: number, end: number) =>
  ({ text, start, end, box: [0.25, 0.825, 0.5, 0.05] as [number, number, number, number], role: 'caption' as const, size: 0.05, samples: 5, confidence: 0.95 });
const text: TextTrack = { step: 6, sampled: 50, cues: [cue('先说结论再说原因', 0, 60), cue('这个方法真的很有用', 60, 150), cue('第三句话也很重要', 150, 210), cue('第四句话', 215, 270), cue('关注我', 270, 300)] };
const plan: RetargetPlan = { shots: [{ color: '#1d3557' }, { color: '#f4a261' }], captions: ['甲乙', '丙丁', '戊己', '', '庚辛'] };

/**
 * A speaker that times its words: each character `each` seconds of tone, a pause of 0.3 s of silence at a comma or a
 * full stop inside the line. late: its word times after a pause run that many seconds late and hide the pause (the
 * word before ends where the next begins), the way a hosted voice times its words.
 */
const timedSpeaker = (each: number, said: string[], late = 0): Speaker => ({
  timed: () => true,
  speak: async (line, out) => {
    said.push(line);
    const words: { text: string; start: number; end: number }[] = [];
    const tones: [number, number][] = [];
    let t = 0, shift = 0;
    for (const ch of line.replace(/。$/, '')) {
      if (ch === '，' || ch === '。') {
        t += 0.3; shift = late;
        const before = words[words.length - 1];
        if (late && before) before.end = t + late;
        continue;
      }
      words.push({ text: ch, start: t + shift, end: t + each });
      const run = tones[tones.length - 1];
      if (run && Math.abs(run[1] - t) < 1e-9) run[1] = t + each;
      else tones.push([t, t + each]);
      t += each; shift = 0;
    }
    const gate = tones.map(([a, b]) => 'between(t\\,' + a.toFixed(3) + '\\,' + b.toFixed(3) + ')').join('+');
    await runFfmpegOk(rt, ['-y', '-f', 'lavfi', '-i', 'aevalsrc=exprs=0.5*sin(2*PI*330*t)*(' + gate + '):d=' + t.toFixed(3) + ':s=48000', '-ac', '1', out]);
    await writeFile(out + '.words.json', JSON.stringify({ words }));
  },
});

describe.skipIf(!ffmpeg)('a narration spoken in takes (ffmpeg)', () => {
  const run = async (name: string, o: { each?: number; hold?: boolean; fitTempo?: number; late?: number; plan?: RetargetPlan } = {}) => {
    const said: string[] = [];
    const r = await speakRetarget(rt, { input: { measure, text, plan: o.plan ?? plan }, outDir: path.join(rt.dir, name), speaker: timedSpeaker(o.each ?? 0.25, said, o.late), ...(o.hold ? { hold: true } : {}), ...(o.fitTempo ? { fitTempo: o.fitTempo } : {}) });
    return { r, said };
  };

  it('speaks each run of lines once and lets the beats follow the voice', async () => {
    const { r, said } = await run('takes');
    expect(said).toEqual(['甲乙，丙丁，戊己', '庚辛']);
    const starts = r.result.timing?.starts ?? [];
    // Line 1 starts 0.8 s into the take, line 2 1.6 s: the beats start there.
    expect([(starts[1] ?? 0) - (starts[0] ?? 0), (starts[2] ?? 0) - (starts[1] ?? 0)]).toEqual([24, 24]);
    expect(r.lines.map((l) => l.frames)).toEqual([15, 15, 15, 0, 15]);
    expect(r.lines.filter((l) => l.file).map((l) => path.basename(l.file ?? ''))).toEqual(['take-01.wav', 'take-01.wav', 'take-01.wav', 'take-02.wav']);
    expect(r.notes[0]).toMatch(/^4 line\(s\) spoken in 2 take\(s\), one call each; the picture follows the voice/);
    const words = JSON.parse(await readFile(path.join(rt.dir, 'takes', 'assets', 'voice.words.json'), 'utf8')) as { tokens: { text: string; start: number }[] };
    expect(words.tokens.slice(0, 4).map((t) => [t.text, t.start - (starts[0] ?? 0)])).toEqual([['甲', 0], ['乙', 8], ['丙', 24], ['丁', 32]]);
    expect(r.notes.some((n) => / off its beats/.test(n))).toBe(false);
  });

  it('with --keep-length cuts the take where a beat is longer than the voice, and keeps the reference clock', async () => {
    const { r, said } = await run('hold', { hold: true });
    expect(said).toEqual(['甲乙，丙丁，戊己', '庚辛']);
    expect(r.result.timing?.starts.slice(0, 3)).toEqual([0, 60, 150]);
    expect(r.notes[0]).toContain('A take is cut after captions[0] (the beat keeps its reference length (--keep-length)); after captions[1]');
    const words = JSON.parse(await readFile(path.join(rt.dir, 'hold', 'assets', 'voice.words.json'), 'utf8')) as { tokens: { text: string; start: number }[] };
    expect(words.tokens.filter((t) => t.text === '丙' || t.text === '戊').map((t) => t.start)).toEqual([60, 150]);
  });

  /** The lengths (seconds) of the stretches of sound in a project's mixed voice. */
  const bursts = async (name: string): Promise<number[]> => {
    const rate = 16000, pcm = await decodeMono(rt, path.join(rt.dir, name, 'assets', 'voice.m4a'), rate);
    const out: number[] = [];
    let from = -1;
    for (let k = 0; k * 160 < pcm.length; k++) {
      const loud = pcm.slice(k * 160, (k + 1) * 160).some((x) => Math.abs(x) > 0.05);
      if (loud && from < 0) from = k;
      if (!loud && from >= 0) { out.push((k - from) / 100); from = -1; }
    }
    return from >= 0 ? [...out, (pcm.length / 160 - from) / 100] : out;
  };

  it('cuts in the pause that is heard when the word times run late: no word is heard in two parts', async () => {
    const { r } = await run('late', { hold: true, late: 0.1 });
    expect(r.notes[0]).toContain('A take is cut after captions[0]');
    // Three lines of 0.5 s and the last take: each heard whole, none begun before its cut and said again after it.
    const heard = await bursts('late');
    expect(heard.length).toBe(4);
    expect(Math.min(...heard)).toBeGreaterThan(0.4);
  });

  it('with --keep-length does not hold a beat inside a phrase: the voice reads on to the end of the clause', async () => {
    const phrase: RetargetPlan = { ...plan, captions: ['甲乙', '丙丁。', '戊己。', '', '庚辛。'] };
    const { r, said } = await run('phrase', { hold: true, plan: phrase });
    expect(said).toEqual(['甲乙丙丁。戊己。', '庚辛。']);
    expect(r.notes[0]).not.toContain('after captions[0]');
    expect(r.notes[0]).toContain('after captions[1]');
    // Line 1 follows line 0 at once (0.5 s, 15 frames), not at its reference beat (frame 60).
    const starts = r.result.timing?.starts ?? [];
    expect((starts[1] ?? 0) - (starts[0] ?? 0)).toBe(15);
  });

  it('reads a narration by its sentences: the captions break the picture, not the voice', async () => {
    const drawn: RetargetPlan = { ...plan, captions: ['甲乙', '丙丁', '戊己', '', '庚辛'], narration: ['甲乙丙丁。', '戊己。', '庚辛。'] };
    const { r, said } = await run('narration', { hold: true, plan: drawn });
    expect(said).toEqual(['甲乙丙丁。戊己。', '庚辛。']);
    // No cut inside the first sentence, one where it ends.
    expect(r.notes[0]).not.toContain('after captions[0]');
    expect(r.notes[0]).toContain('after captions[1]');
    const starts = r.result.timing?.starts ?? [];
    expect((starts[1] ?? 0) - (starts[0] ?? 0)).toBe(15);
    await expect(run('narration-off', { plan: { ...drawn, narration: ['甲乙丙。'] } })).rejects.toThrow(/"narration" must read the same words/);
  });

  it('keeps the reference\'s length: a narration a little too long is sped up as a whole, just enough', async () => {
    const { r, said } = await run('fit', { each: 1 });
    expect(said).toEqual(['甲乙，丙丁，戊己', '庚辛']);
    const note = r.notes.find((n) => n.startsWith('The narration gave')) ?? '';
    expect(note).toMatch(/^The narration gave 10\.9 s against the reference's 10\.0 s: every take sped up 1\.1\d\d? \(pitch kept\), so the video is (9\.\d|10\.0) s\.$/);
    const total = r.result.timing?.total ?? 0;
    expect(total).toBeLessThanOrEqual(300);
    expect(total).toBeGreaterThanOrEqual(294);
    // The words move with the voice: the second line still starts where its beat does.
    const words = JSON.parse(await readFile(path.join(rt.dir, 'fit', 'assets', 'voice.words.json'), 'utf8')) as { tokens: { text: string; start: number }[] };
    expect(words.tokens.find((t) => t.text === '丙')?.start).toBe(r.result.timing?.starts[1]);
  });

  it('speeds up at most 1.25 times (or as --fit-tempo allows), says how much is still over, and never with --fit-tempo 1', async () => {
    const long = await run('long', { each: 1.5 });
    expect(long.r.notes.find((n) => n.startsWith('The narration gave'))).toMatch(/every take sped up 1\.25 \(pitch kept\), so the video is [\d.]+ s\. That is the most \(1\.25\); it is still [\d.]+ s longer: shorten the lines by about \d+% of their words/);
    expect(long.r.lines[0]?.frames).toBe(Math.round((3 / 1.25) * 30));
    const more = await run('more', { each: 1.5, fitTempo: 1.5 });
    expect(more.r.notes.find((n) => n.startsWith('The narration gave'))).toContain('sped up 1.5');
    const less = await run('less', { each: 1.5, fitTempo: 1.12 });
    expect(less.r.notes.find((n) => n.startsWith('The narration gave'))).toContain('sped up 1.12 (pitch kept)');
    const never = await run('never', { each: 1, fitTempo: 1 });
    expect(never.r.notes.some((n) => n.startsWith('The narration gave'))).toBe(false);
    expect(never.r.result.timing?.total).toBeGreaterThan(300);
    const short = await run('short');
    expect(short.r.notes.find((n) => n.startsWith('The narration gives'))).toMatch(/: the video is that much shorter \(the picture follows the voice\)\.$/);
  });
});
