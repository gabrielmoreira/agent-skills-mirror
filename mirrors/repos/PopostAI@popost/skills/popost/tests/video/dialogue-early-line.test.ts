/**
 * A reference cuts in the middle of a sentence as often as between two: the first line of a clip may begin a little
 * before the clip's shot (generate/dialogue.ts, clipZero), so that the clip of the shot most of it is said in says it.
 */
import { describe, expect, it } from 'vitest';
import { clipZero, dialogueProblems, timedDialogue, type BeatTimes, type DialogueSpeech } from '../../src/video/generate/dialogue';

describe('a first line that begins just before its clip\'s shot', () => {
  // The reference cuts to shot 2 at frame 100, three frames into beat 1 (97 to 160).
  const times: BeatTimes = { fps: 30, shots: [0, 100, 250], kinds: false, beats: [{ start: 5, end: 90 }, { start: 97, end: 160 }, { start: 170, end: 240 }] };
  const second: DialogueSpeech = { mode: 'native', language: 'en-US', shot: 2, lines: [{ speaker: 'host', text: 'It is free.', beat: 1 }, { speaker: 'host', text: 'All of it.', beat: 2 }] };

  it('starts the clip with the line, so that the shot most of it is said in can say it', () => {
    expect(timedDialogue(second, times)?.lines.map((l) => [l.at, l.to])).toEqual([[0, 2.1], [2.43, 4.77]]);
    expect(dialogueProblems(second, { at: '[0]', cast: ['host'], seconds: 6, times })).toEqual([]);
  });

  it('starts every other clip where its shot starts', () => {
    expect(clipZero(second, times)).toBe(97);
    expect(clipZero({ ...second, shot: 1, lines: [{ speaker: 'host', text: 'Welcome.', beat: 0 }] }, times)).toBe(0);
    expect(clipZero(second, undefined)).toBeUndefined();
  });

  it('still refuses a line that is mostly said before the clip', () => {
    const early: DialogueSpeech = { ...second, lines: [{ speaker: 'host', text: 'Welcome.', beat: 0 }] };
    expect(dialogueProblems(early, { at: '[0]', cast: ['host'], seconds: 6, times })[0]?.message).toContain('before the clip does');
  });
});
