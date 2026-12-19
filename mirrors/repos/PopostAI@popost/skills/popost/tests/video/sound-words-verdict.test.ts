/**
 * The words finding of a speaking clip is computed, not declared (references/video-native-observation.md): the words
 * heard in the clip are held against the script of its speech receipt, and a review that says "passed" does not pass a
 * clip that says other words, the first words of another line at its end among them. Recogniser noise fails nothing;
 * words besides the script that no use of the video plays do not count; a receipt without its script is read as before.
 */
import path from 'node:path/posix';
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import type { Runtime } from '../../src/runtime';
import { observedSeconds, OBSERVED_SPEECH, readObservedSpeech, type NativeSpeechObservation } from '../../src/video/replication/speech-observed';
import { verdictText, wordsVerdict } from '../../src/video/sound/words-verdict';

/** One word a character from `at` seconds, `each` seconds long. */
const heard = (text: string, at = 0.1, each = 0.15) => [...text].map((t, k) => ({ text: t, start: Math.round((at + k * each) * 1000) / 1000, end: Math.round((at + (k + 1) * each) * 1000) / 1000 }));

describe('the words finding as the program computes it', () => {
  const LINE = '这条视频里没有一个镜头是我出镜拍的。';

  it('passes a clip that says its script, homophones, a dropped character and another way to write a number included', () => {
    expect(wordsVerdict(LINE, heard('这条视频里没有一镜头是我出镜拍的'))).toMatchObject({ verdict: 'passed', extra: [], twice: [] });
    expect(wordsVerdict('只要给它一段文案，它就能自己配好画面。', heard('只要给他一段文案他就能自己配好画面'))).toMatchObject({ verdict: 'passed', share: 0.88 });
    expect(wordsVerdict('I tried three of them.', [{ text: 'I', start: 0, end: 0.2 }, { text: 'tried', start: 0.2, end: 0.5 }, { text: '3', start: 0.5, end: 0.7 }, { text: 'of', start: 0.7, end: 0.8 }, { text: 'them', start: 0.8, end: 1 }])).toMatchObject({ verdict: 'passed', share: 1 });
  });

  it('fails a clip that ends, or starts, with the words of another line', () => {
    const end = wordsVerdict(LINE, [...heard('这条视频里没有一个镜头是我出镜拍的'), ...heard('最后他把', 2.7, 0.1)]);
    expect(end).toMatchObject({ verdict: 'failed', share: 1, extra: [{ words: '最后他把', where: 'end', start: 2.7, end: 3.1 }] });
    expect(verdictText(end)).toBe('heard besides its script at its end: "最后他把" (2.70 to 3.10 s of the clip)');
    expect(wordsVerdict(LINE, [...heard('做法存成', 0, 0.02), ...heard('这条视频里没有一个镜头是我出镜拍的')])).toMatchObject({ verdict: 'failed', extra: [{ words: '做法存成', where: 'start' }] });
    // Two characters at an end are a recogniser's, not a line's.
    expect(wordsVerdict(LINE, [...heard('这条视频里没有一个镜头是我出镜拍的'), ...heard('嗯啊', 2.7)]).verdict).toBe('passed');
  });

  it('fails words said twice in a row, and a clip that says too little of its script', () => {
    const twice = wordsVerdict('最后它把整套做法存成模板。', heard('最后他把最后他把整套做法存成模板'));
    expect(twice).toMatchObject({ verdict: 'failed', twice: [{ words: '最后他把', start: 0.7, end: 1.3 }] });
    const little = wordsVerdict(LINE, heard('这条视频里没有'));
    expect(little).toMatchObject({ verdict: 'failed', share: 0.41 });
    expect(verdictText(little)).toBe('it says 41% of its script\'s words as written, under 80% (not heard: "1个镜头是我出镜拍的")');
  });

  it('does not count words besides the script that no use of the video plays', () => {
    const words = [...heard('这条视频里没有一个镜头是我出镜拍的'), ...heard('最后他把', 2.7, 0.1)];
    expect(wordsVerdict(LINE, words, [[0, 2.65]]).verdict).toBe('passed');
    expect(wordsVerdict(LINE, words, [[0, 2.65], [2.9, 3.2]]).verdict).toBe('failed');
  });
});

const memory = () => {
  const files = new Map<string, Uint8Array>(), encoder = new TextEncoder();
  const fs = {
    writeFile: async (p: string, v: string | Uint8Array) => { files.set(path.resolve(p), typeof v === 'string' ? encoder.encode(v) : v.slice()); },
    readFile: async (p: string) => { const v = files.get(path.resolve(p)); if (!v) throw new Error('missing ' + p); return v; },
    readText: async (p: string) => new TextDecoder().decode(await fs.readFile(p)),
    stat: async (p: string) => { const v = files.get(path.resolve(p)); return v ? { isFile: true, isDirectory: false, size: v.length, mtimeMs: 0 } : null; },
    rm: async (p: string) => { files.delete(path.resolve(p)); },
  };
  return { fs, path, cwd: '/work' } as unknown as Runtime;
};

const root = '/work/project', clip = 'assets/host-a.mp4', bytes = new TextEncoder().encode('a speaking clip'), clipHash = sha256(bytes), clock = { fps: 24, frames: 96 };
const SCRIPT = 'I tried three of them.';
const SAID = [{ text: 'I', start: 5, end: 10 }, { text: 'tried', start: 10, end: 20 }, { text: 'three', start: 20, end: 30 }, { text: 'of', start: 30, end: 35 }, { text: 'them.', start: 35, end: 45 }];
const NEXT = [{ text: 'Then', start: 60, end: 68 }, { text: 'I', start: 68, end: 72 }];

/** A reviewed observation of the clip whose review declares both findings passed, with the evidence a final check asks for. */
const observed = async (words: typeof SAID, receipt: Record<string, unknown>) => {
  const rt = memory(), asr = JSON.stringify({ language: 'en', fps: 25, words });
  await rt.fs.writeFile(root + '/' + clip, bytes);
  await rt.fs.writeFile(root + '/asr.json', asr);
  await rt.fs.writeFile(root + '/' + clip + '.speech.json', JSON.stringify({ version: 1, mode: 'native', videoSha256: clipHash, ...receipt }));
  const o: NativeSpeechObservation = {
    format: 'popost-native-speech-observation', version: 1, videoSha256: clipHash, source: clock,
    transcript: { file: 'asr.json', sha256: sha256(new TextEncoder().encode(asr)), fps: 25, media: 'data' }, spansSeconds: observedSeconds(JSON.parse(asr), 4).spans,
    review: { words: 'passed', articulation: 'passed', evidence: [
      { kind: 'observed', detail: 'Transcribed words match the script.', file: clip, sha256: clipHash, media: 'video', at: [0.2, 1.8] },
      { kind: 'observed', detail: 'Mouth open mid-syllable.', file: clip, sha256: clipHash, media: 'video', frame: 8 },
      { kind: 'observed', detail: 'Lips closing on the last word.', file: clip, sha256: clipHash, media: 'video', frame: 40 },
    ] },
  };
  await rt.fs.writeFile(root + '/' + clip + OBSERVED_SPEECH, JSON.stringify(o));
  return rt;
};

describe('a declared words review against the computed one, at the strict final check', () => {
  it('passes a clip whose heard words are its script', async () => {
    const rt = await observed(SAID, { text: SCRIPT });
    expect((await readObservedSpeech(rt, root, clip, { clock, final: true })).problems).toEqual([]);
  });

  it('refuses a clip that also says the first words of another line, though its review says words passed', async () => {
    const rt = await observed([...SAID, ...NEXT], { text: SCRIPT });
    const final = await readObservedSpeech(rt, root, clip, { clock, final: true });
    expect(final.problems.map((p) => [p.level, p.at])).toEqual([['error', clip + OBSERVED_SPEECH]]);
    expect(final.problems[0]?.message).toBe('The words heard in assets/host-a.mp4 are not its script: heard besides its script at its end: "then i" (2.40 to 2.88 s of the clip). A review that says words "passed" does not pass it: the program holds the heard words against the script itself.');
    expect(final.problems[0]?.fix).toContain('never cut with another tool');
    // Timing is still read from it for a build: only the final acceptance is refused.
    expect((await readObservedSpeech(rt, root, clip, { clock })).problems).toEqual([]);
  });

  it('passes it when no use of the video plays those words', async () => {
    const rt = await observed([...SAID, ...NEXT], { text: SCRIPT });
    expect((await readObservedSpeech(rt, root, clip, { clock, final: true, played: [[0, 2.1]] })).problems).toEqual([]);
    expect((await readObservedSpeech(rt, root, clip, { clock, final: true, played: [[0, 3]] })).problems).toHaveLength(1);
  });

  it('reads a receipt without its script as before: the declared review stands', async () => {
    const rt = await observed([...SAID, ...NEXT], { lines: [{ at: 0.2, to: 1.8, speaker: 'host', text: SCRIPT }] });
    expect((await readObservedSpeech(rt, root, clip, { clock, final: true })).problems).toEqual([]);
  });
});
