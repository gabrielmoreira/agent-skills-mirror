/**
 * The seconds a speaking clip is ordered for follow its lines (generate/speech-budget.ts): a rate per language that a
 * project's own measured clips replace (generate/speech-pace.ts), the seconds the lines need, and the refusal of a
 * clip ordered for more, before anything is paid for.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import type { BeatTimes, DialogueSpeech } from '../../src/video/generate/dialogue';
import { checkRequests, speechBudgets, type MaterialRequest } from '../../src/video/generate/index';
import { speechBudget, speechBudgetProblems, speechRate } from '../../src/video/generate/speech-budget';
import { measuredPaces } from '../../src/video/generate/speech-pace';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });

const zh = (text: string, o: Partial<DialogueSpeech> = {}): DialogueSpeech => ({ mode: 'native', language: 'zh-CN', lines: [{ speaker: 'host', text }], ...o });
/** 12 Han characters: 2.4 s at the ordinary 5 a second. */
const TWELVE = '今天教你复刻任何社媒爆款';

const project = async (name: string): Promise<string> => {
  const dir = path.join(rt.dir, name);
  await mkdir(path.join(dir, 'assets'), { recursive: true });
  await writeFile(path.join(dir, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional man in a black T-shirt' }] }));
  return dir;
};

/** A speaking clip's receipt as speech-check leaves it: the words heard, and the stretches they were said in. */
const heard = async (dir: string, file: string, words: string, spans: [number, number][], observed?: [number, number][]): Promise<void> => {
  await writeFile(path.join(dir, file), 'clip');
  await writeFile(path.join(dir, file + '.speech.json'), JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text: words, language: 'zh-CN', lines: [{ speaker: 'host', text: words, at: 0.3, to: 3 }],
    measured: { videoSha256: 'x', language: 'zh', words: Array.from(words).map((text, i) => ({ text, start: i * 0.2, end: i * 0.2 + 0.2 })), spans } }));
  if (observed) await writeFile(path.join(dir, file + '.speech-observed.json'), JSON.stringify({ spansSeconds: observed }));
};

describe('the speaking rate', () => {
  it('is an ordinary pace for the language until something better is known', () => {
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['host'] })).toEqual({ charactersPerSecond: 5, from: 'default' });
    expect(speechRate({ text: 'こんにちは、みなさん', language: 'ja', speakers: ['host'] }).charactersPerSecond).toBe(7.5);
    expect(speechRate({ text: 'I use it every single day.', language: 'en-US', speakers: ['host'] })).toEqual({ charactersPerSecond: 15, from: 'default' });
    // The first form of speech names no language: the script of its text decides.
    expect(speechRate({ text: TWELVE, speakers: ['host'] }).charactersPerSecond).toBe(5);
  });

  it('is the reference speaker\'s in a video made from a template, and this project\'s own speaker\'s once clips were heard', () => {
    const reference = { charactersPerSecond: 7.7, language: 'zh' };
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['host'], reference })).toEqual({ charactersPerSecond: 7.7, from: 'reference' });
    const measured = [{ speaker: 'host', wide: true, charactersPerSecond: 6.8, clips: 3 }, { speaker: 'guest', wide: true, charactersPerSecond: 4, clips: 1 }];
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['host'], reference, measured })).toEqual({ charactersPerSecond: 6.8, from: 'measured', clips: 3 });
    // Another speaker's pace, or a pace counted in another script, is not this line's.
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['coach'], measured }).from).toBe('default');
    expect(speechRate({ text: 'I use it every day.', language: 'en-US', speakers: ['host'], reference, measured }).from).toBe('default');
    // Two speakers in one clip: the slower one sizes it.
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['host', 'guest'], measured }).charactersPerSecond).toBe(4);
  });

  it('is what the user asked for when they did: slow, or a number', () => {
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['host'], pace: 'slow' })).toEqual({ charactersPerSecond: 3.8, from: 'asked' });
    expect(speechRate({ text: TWELVE, language: 'zh-CN', speakers: ['host'], pace: 3 })).toEqual({ charactersPerSecond: 3, from: 'asked' });
  });
});

describe('what the lines need', () => {
  it('is a short lead, the lines at the rate, a gap between two and a short tail, in whole seconds', () => {
    // 0.3 + 12 / 5 + 0.5 = 3.2 s: 4 s, and one more passes (5 s, which is also the shortest order never refused).
    expect(speechBudget(zh(TWELVE))).toMatchObject({ needs: 4, most: 5, characters: 12 });
    // Two lines: 0.3 + 24 / 5 + 0.35 + 0.5 = 5.95 s.
    expect(speechBudget({ mode: 'native', language: 'zh-CN', lines: [{ speaker: 'host', text: TWELVE }, { speaker: 'host', text: TWELVE }] })?.needs).toBe(6);
    // The first form of speech is sized the same way; a lip-synced clip and a silent one are not looked at.
    expect(speechBudget({ mode: 'native', speaker: 'host', text: TWELVE })?.needs).toBe(4);
    expect(speechBudget({ mode: 'lip-sync', speaker: 'host', text: TWELVE, audio: 'a.wav' })).toBeUndefined();
    expect(speechBudget(undefined)).toBeUndefined();
    // A long clip gets a share, not one second: 100 characters need 21 s, and 24 pass.
    expect(speechBudget(zh(TWELVE.repeat(9).slice(0, 100)))).toMatchObject({ needs: 21, most: 24 });
  });

  it('reaches to the end of the last beat in a video made from a template', () => {
    // Shot 2 starts at 4 s; the beat runs from 4.5 to 6.8 s: 2.8 s into the clip, and half a second of tail.
    const times: BeatTimes = { fps: 30, shots: [0, 120, 270], kinds: false, beats: [{ start: 135, end: 204 }] };
    expect(speechBudget(zh('好的', { lines: [{ speaker: 'host', text: '好的', beat: 0 }] }), { times })).toMatchObject({ needs: 4, slotsEnd: 2.8 });
  });

  it('may last as long as the reference\'s own shot does after the words', () => {
    // The beat ends 2.8 s into shot 2, which the reference holds for 5 s (4 to 9 s): 4 s are needed, and up to 5 pass,
    // as they would anyway; in a 9 s shot the clip may be 9 s, and no longer.
    const long: BeatTimes = { fps: 30, shots: [0, 120, 390], kinds: false, beats: [{ start: 135, end: 204 }] };
    const said = zh('好的', { lines: [{ speaker: 'host', text: '好的', beat: 0 }] });
    expect(speechBudget(said, { times: long })).toMatchObject({ needs: 4, most: 9, shotsEnd: 9 });
    expect(speechBudgetProblems({ speech: said, seconds: 9 }, { at: '[0]', times: long })).toEqual([]);
    expect(speechBudgetProblems({ speech: said, seconds: 10 }, { at: '[0]', times: long })[0]?.message).toContain('its last line ends 2.80 s into the clip');
    // A beat that runs on over the cut earns nothing of the long shot after it.
    const over: BeatTimes = { fps: 30, shots: [0, 120, 180, 900], kinds: false, beats: [{ start: 135, end: 204 }] };
    expect(speechBudget(said, { times: over })).toMatchObject({ needs: 4, most: 5, shotsEnd: 2 });
  });

  it('is not asked of footage under a narrator: lines said off camera only', () => {
    const narrated: DialogueSpeech = { mode: 'native', language: 'zh-CN', lines: [{ speaker: 'host', text: '看这里', offscreen: true }] };
    expect(speechBudget(narrated)).toBeUndefined();
    expect(speechBudgetProblems({ speech: narrated, seconds: 12 }, { at: '[0]' })).toEqual([]);
    // One visible line among them makes it a speaking performance again.
    expect(speechBudget({ ...narrated, lines: [...narrated.lines, { speaker: 'host', text: TWELVE }] })?.needs).toBe(5);
  });
});

describe('a clip ordered for more than its lines need', () => {
  it('is refused with the seconds to write, and passes within the tolerance', () => {
    expect(speechBudgetProblems({ speech: zh(TWELVE), seconds: 5 }, { at: '[0]' })).toEqual([]);
    const [p] = speechBudgetProblems({ speech: zh(TWELVE), seconds: 8 }, { at: '[0]' });
    expect(p).toMatchObject({ level: 'error', at: '[0].seconds' });
    expect(p?.message).toContain('ordered for 8 s; its line needs 4 s');
    expect(p?.message).toContain('about 5 characters a second (an ordinary pace for the language)');
    expect(p?.fix).toContain('Write "seconds": 4 (up to 5 passes).');
    expect(p?.fix).toContain('"paceAsked"');
    // A clip that is made already costs nothing more: a warning for the timeline.
    expect(speechBudgetProblems({ speech: zh(TWELVE), seconds: 8 }, { at: '[0]', made: true })[0]).toMatchObject({ level: 'warning' });
    // Nobody speaks: any length.
    expect(speechBudgetProblems({ seconds: 12 }, { at: '[0]' })).toEqual([]);
  });

  it('follows a pace measured in the project: the same clip is too long once the speaker is known to be faster', () => {
    const measured = [{ speaker: 'host', wide: true, charactersPerSecond: 8, clips: 4 }];
    // 0.3 + 12 / 8 + 0.5 = 2.3 s: 3 s; 5 s is the shortest order and passes, 6 does not.
    expect(speechBudgetProblems({ speech: zh(TWELVE), seconds: 5 }, { at: '[2]', measured })).toEqual([]);
    const [p] = speechBudgetProblems({ speech: zh(TWELVE), seconds: 6 }, { at: '[2]', measured });
    expect(p?.message).toContain('its line needs 3 s');
    expect(p?.message).toContain('what this speaker was heard to say in 4 clips of this project');
  });

  it('gives way to a slow delivery only with the user\'s words', () => {
    // Slow: 0.3 + 12 / 3.8 + 0.5 = 3.96 s: 4 s; at 2 characters a second 6.8 s: 7 s, 8 pass.
    expect(speechBudgetProblems({ speech: zh(TWELVE, { pace: 2, paceAsked: 'speak very slowly, like to a child' }), seconds: 8 }, { at: '[0]' })).toEqual([]);
    expect(speechBudgetProblems({ speech: zh(TWELVE, { pace: 2 }), seconds: 8 }, { at: '[0]' })[0]).toMatchObject({ level: 'error', at: '[0].speech.paceAsked' });
    expect(speechBudgetProblems({ speech: zh(TWELVE, { pace: 'slowly' as 'slow', paceAsked: 'x' }), seconds: 8 }, { at: '[0]' })[0]).toMatchObject({ at: '[0].speech.pace' });
  });
});

describe('in a list of requests', () => {
  const request = (o: Partial<MaterialRequest> = {}): MaterialRequest => ({ file: 'assets/host-01.mp4', prompt: 'A studio, medium shot.', seconds: 4, cast: ['host'], speech: zh(TWELVE), ...o });

  it('checkRequests refuses the clip still to make and leaves a made one and a silent one alone', async () => {
    const dir = await project('list');
    expect(await checkRequests(rt, [request()], dir)).toEqual([]);
    const long = await checkRequests(rt, [request({ seconds: 9 }), { file: 'assets/street.mp4', prompt: 'A rainy street at night.', seconds: 9, cast: [] }], dir);
    expect(long.map((p) => p.at)).toEqual(['[0].seconds']);
    await writeFile(path.join(dir, 'assets/host-01.mp4'), 'made');
    expect(await checkRequests(rt, [request({ seconds: 9 })], dir)).toEqual([]);
  });

  it('measures the pace from what speech-check kept, the observation\'s stretches first', async () => {
    const dir = await project('paced');
    // 16 characters heard in 2 s of speech (the receipt's own stretches join over the pauses: 4 s).
    await heard(dir, 'assets/host-01.mp4', TWELVE + '就这么做', [[0.2, 4.2]], [[0.2, 1.2], [3.2, 4.2]]);
    expect(await measuredPaces(rt, dir)).toEqual([{ speaker: 'host', wide: true, charactersPerSecond: 8, clips: 1 }]);
    // The next clip of the same speaker is sized by it: 24 characters in 7 s were fine at the ordinary pace (6 s) and are refused now (5 s).
    const next = request({ file: 'assets/host-02.mp4', seconds: 7, speech: zh(TWELVE + TWELVE) });
    expect(speechBudget(next.speech)?.most).toBe(7);
    expect((await checkRequests(rt, [next], dir)).map((p) => p.message.includes('needs 4 s'))).toEqual([true]);
    expect(await speechBudgets(rt, [next], dir)).toEqual([{ file: 'assets/host-02.mp4', seconds: 7, needs: 4, most: 5, charactersPerSecond: 8, from: 'measured', over: true }]);
    // Without an observation the receipt's stretches are used: 16 characters in 4 s.
    const other = await project('paced-receipt');
    await heard(other, 'assets/host-01.mp4', TWELVE + '就这么做', [[0.2, 4.2]]);
    expect((await measuredPaces(rt, other))[0]?.charactersPerSecond).toBe(4);
    expect(await measuredPaces(rt, await project('unheard'))).toEqual([]);
  });
});
