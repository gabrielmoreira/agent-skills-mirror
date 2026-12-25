/** The shots of a clip made in one call: asked for by what they show, timed by the program on the template's clock. */
import { describe, expect, it } from 'vitest';
import type { BeatTimes, DialogueSpeech } from '../../src/video/generate/dialogue';
import { LEAST_SHOT, shotListProblems, shotListPrompt, timedShots } from '../../src/video/generate/shot-list';
import { planTakes } from '../../src/video/generate/takes';

// Shots at 0, 2, 2.4 (0.4 s: too short), 2.8 and 4 s of a 6 s conversation at 30 frames a second.
const times: BeatTimes = { fps: 30, shots: [0, 60, 72, 84, 120], frames: 180, kinds: true, beats: [
  { start: 6, end: 54, speech: 'on-camera' }, { start: 62, end: 82, speech: 'on-camera' }, { start: 88, end: 116, speech: 'on-camera' }, { start: 124, end: 170, speech: 'on-camera' }] };
const speech: DialogueSpeech = { mode: 'native', language: 'en-US', lines: [
  { speaker: 'host', text: 'Is it real?', beat: 0 }, { speaker: 'guest', text: 'No.', beat: 1 }, { speaker: 'host', text: 'Sure?', beat: 2 }, { speaker: 'guest', text: 'Look at it.', beat: 3 }] };
const talk = { file: 'assets/talk.mp4', prompt: 'A street interview.', seconds: 6, cast: ['host', 'guest'], speech };
const shots = [{ shot: 1, shows: 'medium two-shot, both look at a phone.' }, { shot: 2, shows: 'close-up of the guest' }, { shot: 4, shows: 'close-up of the host' }, { shot: 5, shows: 'the guest laughs' }];

describe('the shots of a clip', () => {
  it('get their seconds from the template, a shot too short to ask for going on in its neighbour', () => {
    const played = timedShots(talk, times);
    expect(played?.map((s) => [s.shot, s.of, s.at, s.to])).toEqual([[1, [1], 0, 2], [2, [2, 3], 2, 2.8], [4, [4], 2.8, 4], [5, [5], 4, 6]]);
    expect(played?.every((s) => s.to - s.at >= LEAST_SHOT)).toBe(true);
  });

  it('are asked for where the reference cuts through a conversation, and named with their seconds', () => {
    const [p] = shotListProblems(talk, '[0]', times);
    expect(p).toMatchObject({ level: 'error', at: '[0].shots' });
    expect(p?.message).toContain('cuts 3 times');
    expect(p?.fix).toContain('2 (2.0-2.8 s, with 3)');
    // One person who talks on, a clip that is one shot on purpose, a complete list, a project without a template.
    for (const ok of [{ ...talk, cast: ['host'] }, { ...talk, shots: 'continuous' }, { ...talk, shots }]) expect(shotListProblems(ok, '[0]', times)).toEqual([]);
    expect(shotListProblems(talk, '[0]', undefined)).toEqual([]);
  });

  it('are refused when the list is not the shots the clip plays over', () => {
    expect(shotListProblems({ ...talk, shots: shots.slice(0, 2) }, '[0]', times)[0]?.message).toContain('names shots 1, 2; the clip plays over 1 (0.0-2.0 s)');
    expect(shotListProblems({ ...talk, shots: [{ shot: 1 }] }, '[0]', times)[0]?.message).toContain('what each shows');
    expect(shotListProblems({ ...talk, shots }, '[0]', undefined)[0]?.fix).toContain('--template');
  });

  it('are written into the prompt in order, with their seconds and who speaks in each', () => {
    expect(shotListPrompt({ ...talk, shots }, times)).toBe(' 4 shots with hard cuts and no transitions, each a separate camera setup, in seconds from the start of the clip: '
      + 'Shot 1 (0.0-2.0 s): medium two-shot, both look at a phone; host speaking. Shot 2 (2.0-2.8 s): HARD CUT to close-up of the guest; guest speaking. '
      + 'Shot 3 (2.8-4.0 s): HARD CUT to close-up of the host; host speaking. Shot 4 (4.0-6.0 s): HARD CUT to the guest laughs; guest speaking.');
    for (const none of [talk, { ...talk, shots: 'continuous' }]) expect(shotListPrompt(none, times)).toBe('');
  });

  it('time a clip nobody speaks in by the first shot it lists', () => {
    const montage = { file: 'assets/b.mp4', prompt: 'A desk.', seconds: 4, shots: [{ shot: 2, shows: 'a lamp' }, { shot: 4, shows: 'a cup' }, { shot: 5, shows: 'a hand' }] };
    expect(shotListProblems(montage, '[0]', times)).toEqual([]);
    expect(shotListPrompt(montage, times)).toContain('Shot 2 (0.8-2.0 s): HARD CUT to a cup.');
  });

  it('keep a clip out of the take of its neighbours', () => {
    const solo = (file: string, beat: number, o: object = {}) => ({ file, prompt: 'He talks.', seconds: 4, cast: ['host'], speech: { ...speech, lines: [{ speaker: 'host', text: 'Hello there.', beat }] }, ...o });
    const plan = (o: object) => planTakes([solo('assets/a.mp4', 0), solo('assets/b.mp4', 1, o)], { times, limit: { seconds: 15, from: 'model' } });
    expect(plan({}).changed).toBe(true);
    expect(plan({ shots: [{ shot: 2, shows: 'closer' }] })).toMatchObject({ changed: false, apart: [{ why: expect.stringContaining('shot list of its own') }] });
  });
});
