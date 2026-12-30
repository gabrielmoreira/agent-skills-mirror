/**
 * The seconds ordered for speaking clips against the reference's, before anything is paid for
 * (generate/reference-budget.ts), and the length the user asked for instead (project/length-asked.ts).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime } from '../../src/testing/disk';
import type { BeatTimes, DialogueSpeech } from '../../src/video/generate/dialogue';
import { checkRequests, lengthAdvice, type MaterialRequest } from '../../src/video/generate/index';
import { clipPlaces, referenceBudget } from '../../src/video/generate/reference-budget';
import { lengthAskedOf, readLengthAsked, recordLengthAsked, referenceSeconds } from '../../src/video/project/length-asked';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });

/**
 * A 12 s reference of one person talking, cut into three shots at 4 and 8 s wherever the editor liked: beat 1 is said
 * across the first cut (3.5 to 5.5 s), beat 3 across the second (7.6 to 9 s).
 */
const times: BeatTimes = {
  fps: 30, shots: [0, 120, 240], kinds: false, frames: 360,
  beats: [{ start: 6, end: 96 }, { start: 105, end: 165 }, { start: 171, end: 222 }, { start: 228, end: 270 }, { start: 276, end: 351 }],
};
const lines = (beats: number[], shot?: number): DialogueSpeech => ({ mode: 'native', language: 'en-US', ...(shot ? { shot } : {}), lines: beats.map((beat) => ({ speaker: 'host', text: 'A line of about thirty letters.', beat })) });
/** apart: the takes are told apart on purpose, so the list needs no sitting picture. */
const clip = (n: number, seconds: number, beats: number[], shot?: number): MaterialRequest => ({ file: 'assets/host-0' + n + '.mp4', prompt: 'A man at a desk, medium shot.', seconds, cast: ['host'], speech: lines(beats, shot), sitting: { apart: 'each take is another day and another room' } });

/** Each clip starts at its shot and says every beat that begins in it, sized to the end of its last line and a second more. */
const byShot = [clip(1, 7, [0, 1]), clip(2, 6, [2, 3]), clip(3, 5, [4])];
/** The same lines with a beat said across a cut given to the clip of the shot most of it is said in. */
const byLine = [clip(1, 4, [0]), clip(2, 5, [1, 2], 2), clip(3, 5, [3, 4], 3)];

describe('where a clip lies on the reference\'s clock', () => {
  it('starts at its shot and is given the time to the next speaking clip', () => {
    const made = (r: MaterialRequest[]) => r.map((c) => ({ file: c.file, seconds: c.seconds ?? 0, speech: c.speech as DialogueSpeech, made: false }));
    expect(clipPlaces(made(byShot), times)).toEqual([
      { file: 'assets/host-01.mp4', seconds: 7, shot: 1, start: 0, given: 4, over: 3, late: [1] },
      { file: 'assets/host-02.mp4', seconds: 6, shot: 2, start: 4, given: 4, over: 2, late: [3] },
      { file: 'assets/host-03.mp4', seconds: 5, shot: 3, start: 8, given: 4, over: 1, late: [] },
    ]);
    // A first line that begins a little before its shot starts the clip: 3.5 s, and 7.6 s.
    expect(clipPlaces(made(byLine), times).map((p) => [p.start, p.given, p.over, p.late])).toEqual([[0, 3.5, 0.5, []], [3.5, 4.1, 0.9, []], [7.6, 4.4, 0.6, []]]);
  });

  it('ends with the shot its last line ends in when no speaking clip follows at once', () => {
    // One clip for shot 1 only: the reference gives it shot 1, not the rest of the video.
    expect(clipPlaces([{ file: 'a.mp4', seconds: 4, speech: lines([0]), made: false }], times)[0]).toMatchObject({ given: 4, over: 0 });
  });
});

describe('the clips together against the reference', () => {
  it('refuses a list ordered for much more than the reference gives, naming the clips and the seconds to take off', () => {
    const b = referenceBudget(byShot, { times });
    expect([b.ordered, b.reference]).toEqual([18, 12]);
    expect(b.problems).toHaveLength(1);
    expect(b.problems[0]).toMatchObject({ level: 'error', at: 'seconds' });
    expect(b.problems[0]?.message).toContain('ordered for 18 s in all; the reference gives their lines 12 s: 50% more, above 10%');
    expect(b.problems[0]?.message).toContain('assets/host-01.mp4 (from shot 1): 7 s ordered, the reference gives it 4 s, 3 s too many (beat 1 is mostly said in the next clip\'s time)');
    expect(b.problems[0]?.fix).toContain('"in": "continue"');
    expect(b.problems[0]?.fix).toContain('--length-asked');
  });

  it('passes the same lines cut at the lines, within the tolerance', () => {
    // 14 s for 12: over by rounding and tails only (12 * 1.1 + 1 = 14.2).
    expect(referenceBudget(byLine, { times }).problems).toEqual([]);
  });

  it('only warns of one clip far over when the total holds', () => {
    // 9 s of one clip for a 4 s shot, the other two short.
    const b = referenceBudget([clip(1, 9, [0]), clip(2, 2, [2], 2), clip(3, 2, [4])], { times });
    expect(b.problems.map((p) => p.level)).toEqual(['warning']);
    expect(b.problems[0]?.message).toContain('assets/host-01.mp4 (from shot 1): 9 s ordered, the reference gives it 4 s, 5 s too many');
  });

  it('holds the list to the length the user asked for instead', () => {
    // 18 s of clips for an 18 s video the user asked for.
    expect(referenceBudget(byShot, { times, asked: { seconds: 18, asked: 'make it about 18 seconds' } }).problems).toEqual([]);
    // And a shorter one refuses a list the reference's own length would pass.
    expect(referenceBudget(byLine, { times, asked: { seconds: 8, asked: 'eight seconds' } }).problems[0]?.message).toContain('at the length the user asked for, 8 s');
  });

  it('is a warning when every clip is made already, and leaves silent clips out', () => {
    const made = new Set(byShot.map((c) => c.file));
    expect(referenceBudget(byShot, { times, made }).problems.map((p) => p.level)).toEqual(['warning']);
    expect(referenceBudget([...byLine, { file: 'assets/street.mp4', prompt: 'A street.', seconds: 30, cast: [] }], { times }).problems).toEqual([]);
  });

  it('holds a list without beats to the whole reference', () => {
    const free = (n: number, seconds: number): MaterialRequest => ({ file: 'assets/talk-' + n + '.mp4', prompt: 'A man at a desk.', seconds, cast: ['host'], speech: { mode: 'native', language: 'en-US', lines: [{ speaker: 'host', text: 'A line of about thirty letters.' }] } });
    expect(referenceBudget([free(1, 5), free(2, 5)], { referenceSeconds: 12 }).problems).toEqual([]);
    const over = referenceBudget([free(1, 5), free(2, 5), free(3, 5)], { referenceSeconds: 12 });
    expect(over.problems[0]?.message).toContain('ordered for 15 s in all; the whole reference is 12 s');
    // A project made from no reference has nothing to be held to.
    expect(referenceBudget([free(1, 5), free(2, 5), free(3, 5)], {}).problems).toEqual([]);
  });
});

describe('in a project', () => {
  const project = async (name: string): Promise<string> => {
    const dir = path.join(rt.dir, name);
    await mkdir(path.join(dir, 'assets'), { recursive: true });
    await writeFile(path.join(dir, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional man in a black T-shirt' }] }));
    // The host speaks in several clips, so he has a voice before any is made (voice design); the lengths are what is tested here.
    await writeFile(path.join(dir, 'voices.json'), JSON.stringify({ version: 1, speakers: [{ id: 'host', reference: 'assets/voices/host.wav', sha256: 'test', mode: 'native-reference', origin: 'designed' }] }));
    return dir;
  };

  it('checkRequests refuses the list before anything is paid, and the user\'s length lifts it', async () => {
    const dir = await project('budget');
    const refused = await checkRequests(rt, byShot, dir, { times });
    expect(refused.map((p) => p.at)).toEqual(['seconds']);
    expect(await checkRequests(rt, byLine, dir, { times })).toEqual([]);
    expect(lengthAskedOf(18, undefined).error).toContain('go together');
    expect(lengthAskedOf(undefined, undefined)).toEqual({});
    await recordLengthAsked(rt, dir, lengthAskedOf(18, 'make it about 18 seconds').length!);
    expect(await readLengthAsked(rt, dir)).toEqual({ seconds: 18, asked: 'make it about 18 seconds' });
    expect(await checkRequests(rt, byShot, dir, { times })).toEqual([]);
  });

  it('tells a list whose clips are all made what to trim, without refusing it', async () => {
    const dir = await project('made');
    for (const c of byShot) await writeFile(path.join(dir, c.file), 'clip');
    expect(await checkRequests(rt, byShot, dir, { times })).toEqual([]);
    const advice = await lengthAdvice(rt, byShot, dir, times);
    expect(advice.map((p) => p.level)).toEqual(['warning']);
    expect(advice[0]?.fix).toContain('The clips are made already');
  });

  it('reads the reference\'s length from the record of the template, else from its measurement', async () => {
    const dir = await project('reference');
    expect(await referenceSeconds(rt, dir)).toBeUndefined();
    await writeFile(path.join(dir, 'reference.measure.json'), JSON.stringify({ version: 1, source: { fps: 30, frames: 390, duration: 13 } }));
    expect(await referenceSeconds(rt, dir)).toBe(13);
    // The template left the end card out: its shots are what the video is held to.
    await writeFile(path.join(dir, 'reference.facts.json'), JSON.stringify({ format: 'popost-video-reference-facts', version: 1, canvas: { width: 720, height: 1280, fps: 30 }, shots: [{ index: 0, segment: 'shot-01', frames: 120 }, { index: 1, segment: 'shot-02', frames: 240 }] }));
    expect(await referenceSeconds(rt, dir)).toBe(12);
  });
});
