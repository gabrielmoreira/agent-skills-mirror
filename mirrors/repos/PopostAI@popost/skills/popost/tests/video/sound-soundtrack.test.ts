/**
 * The finished video's sound track against the script (references/video-sound.md, "Does the finished video say the
 * script once"): the words a transcriber hears in the whole render, held in order against the lines the project plays.
 * The pure part is given heard words by hand, in the shape of a take cut into two files past its pause, so that the
 * first file ends with the words the second begins with. The command hears a small render made with ffmpeg through the
 * in-memory platform: priced first, heard once, and the record a strict final review asks for.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { align, saidAgain, spokenTokens } from '../../src/video/sound/script-match';
import { checkSoundtrack, type HeardWord, type ProjectScript, type Timeline } from '../../src/video/sound/soundtrack';
import { finalSpeechGate, SOUNDTRACK_FILE } from '../../src/video/sound/soundtrack-run';
import { ENV, fakePlatform } from './hosted-fake';

const disk = await createDiskRuntime();
afterAll(() => disk.cleanup());
const ffmpeg = await hasFfmpeg(disk);

/** Words one after another from `at` (frames), `each` frames a word; CJK text is one word a character. */
const words = (text: string, at: number, each = 3): HeardWord[] =>
  (/[㐀-鿿]/.test(text) ? [...text.replace(/[，。、\s]/g, '')] : text.split(/\s+/)).map((t, k) => ({ text: t, start: at + k * each, end: at + (k + 1) * each }));

const TL: Timeline = { fps: 30, segments: [{ id: 'shot-19', start: 0, end: 92 }, { id: 'shot-20', start: 92, end: 431 }] };
const LINE_A = '这条视频里没有一个镜头是我出镜拍的。', LINE_B = '最后它把整套做法存成一个可以复用的模板，', LINE_C = '以后不管讲什么主题。';
/** Two files cut from one take: the first was cut past the pause, so it also holds the first words of the second's line. */
const split: ProjectScript = {
  lines: [
    { text: LINE_A, start: 0, end: 72, use: 'shot-19', file: 'assets/host-5a.mp4', line: 1, clipHeard: '这条视频里没有一个镜头是我出镜拍的，最后他把。' },
    { text: LINE_B, start: 94, end: 180, use: 'shot-20', file: 'assets/host-5b.mp4', line: 1, clipHeard: '最后他把整套做法存成一个可以复用的模板，' },
    { text: LINE_C, start: 196, end: 230, use: 'shot-20', file: 'assets/host-5b.mp4', line: 2, clipHeard: '以后不管讲什么主题，' },
  ],
  uses: [
    { id: 'shot-19', file: 'assets/host-5a.mp4', start: 0, end: 92, heard: '这条视频里没有一个镜头是我出镜拍的，最后他把。' },
    { id: 'shot-20', file: 'assets/host-5b.mp4', start: 92, end: 431, heard: '最后他把整套做法存成一个可以复用的模板，以后不管讲什么主题，' },
  ],
};
const heardSplit = [...words('这条视频里没有一个镜头是我出镜拍的', 2, 4), ...words('最后他把', 78, 3), ...words('最后他把整套做法存成一个可以复用的模板', 94, 4), ...words('以后不管讲什么主题', 196, 4)];

describe('heard words as they are compared', () => {
  it('drops punctuation, case and width, and writes every number in digits', () => {
    expect(spokenTokens('第三个，Three takes！２０２６年')).toEqual(['第', '3', '个', '3', 'takes', '2', '0', '2', '6', '年']);
    expect(spokenTokens('两步 = 2 步')).toEqual(spokenTokens('二步 2步'));
  });

  it('takes a homophone for a word said differently, neither missing nor besides', () => {
    const a = align(spokenTokens('只要给它一段文案'), spokenTokens('只要给他一段文案'));
    expect([a.pairs.length, a.said, a.missing, a.extra]).toEqual([7, [[3, 3]], [], []]);
  });

  it('finds words said twice in a row, a homophone in one of them too, but not a short echo or what the script says twice', () => {
    const script = spokenTokens(LINE_A + LINE_B);
    expect(saidAgain(script, spokenTokens('是我出镜拍的最后他把最后它把整套做法'))).toEqual([{ at: 10, length: 4 }]);
    expect(saidAgain(script, spokenTokens('好的好的最后他把整套'))).toEqual([]);
    expect(saidAgain(spokenTokens('一步一步来，一步一步来'), spokenTokens('一步一步来一步一步来'))).toEqual([]);
    expect(saidAgain(spokenTokens('we ship it today'), spokenTokens('we ship it ship it today'))).toEqual([{ at: 3, length: 2 }]);
  });
});

describe('the finished sound track against the script', () => {
  it('passes a video that says each line once, homophones and a dropped character included', () => {
    const heard = [...words('这条视频里没有一镜头是我出镜拍的', 2, 4), ...words('最后他把整套做法存成一个可以复用的模板', 94, 4), ...words('以后不管讲什么主题', 196, 4)];
    expect(checkSoundtrack(split, heard, TL)).toEqual([]);
  });

  it('names the words one use ends with and the next begins with: time, both segments, both clips, and the frames to take off', () => {
    const found = checkSoundtrack(split, heardSplit, TL);
    expect(found.map((f) => [f.kind, f.level, f.seconds, f.words, f.segments, f.files])).toEqual([['repeat', 'error', 3.13, '最后他把', ['shot-19', 'shot-20'], ['assets/host-5a.mp4', 'assets/host-5b.mp4']]]);
    expect(found[0]?.message).toBe('At 3.13 s of the video "最后他把" is heard twice in a row (2.60 s to 3.00 s, and again 3.13 s to 3.67 s) where the script says it once: "shot-19" (assets/host-5a.mp4) ends with the words "shot-20" (assets/host-5b.mp4) begins with.');
    expect(found[0]?.fix).toContain('End "shot-19" (assets/host-5a.mp4) before those words: 14 frames shorter (its sound to 2.60 s)');
    expect(found[0]?.fix).toContain('never cut into files with another tool');
  });

  it('tells the two uses apart by what their clips say when the transcriber puts both sayings after the cut, and counts the frames from the clip\'s own words', () => {
    // The first file says the words from 2.71 s of it and is played from its frame 2 at 24 fps: frame 78 of the video.
    const source = { from: 2 / 24, speed: 1, words: [...words('这条视频里没有一个镜头是我出镜拍的', 2, 3).map((w) => ({ text: w.text, start: w.start / 24, end: w.end / 24 })), ...words('最后他把', 65, 2).map((w) => ({ text: w.text, start: w.start / 24, end: w.end / 24 }))] };
    const measured: ProjectScript = { ...split, uses: [{ ...split.uses[0]!, source }, split.uses[1]!] };
    const late = [...heardSplit.filter((w) => w.start < 78), ...words('最后他把', 93, 1), ...words('最后他把整套做法存成一个可以复用的模板', 97, 4), ...heardSplit.filter((w) => w.start >= 196)];
    const found = checkSoundtrack(measured, late, TL);
    expect(found.map((f) => [f.kind, f.level, f.segments, f.files])).toEqual([['repeat', 'error', ['shot-19', 'shot-20'], ['assets/host-5a.mp4', 'assets/host-5b.mp4']]]);
    expect(found[0]?.message).toContain('"shot-19" (assets/host-5a.mp4) ends with the words "shot-20" (assets/host-5b.mp4) begins with.');
    expect(found[0]?.fix).toContain('14 frames shorter (its sound to 2.60 s) (its clip says them from 2.71 s of the file)');
  });

  it('says so as a warning when one take says the words twice itself', () => {
    const own: ProjectScript = { lines: [split.lines[1]!], uses: [{ ...split.uses[1]!, start: 0, heard: '最后他把最后他把整套做法存成一个可以复用的模板' }] };
    const found = checkSoundtrack(own, [...words('最后他把', 94, 3), ...words('最后他把整套做法存成一个可以复用的模板', 106, 4)], TL);
    expect(found.map((f) => [f.kind, f.level])).toEqual([['repeat', 'warning']]);
    expect(found[0]?.message).toContain('says it twice itself');
  });

  it('reports a line heard again later, as when a window plays its clip on into lines another shot says', () => {
    const heard = [...heardSplit.filter((w) => w.start < 78 || w.start >= 94), ...words('最后他把整套做法', 300, 4)];
    const found = checkSoundtrack(split, heard, TL);
    expect(found.map((f) => [f.kind, f.level, f.seconds, f.words])).toEqual([['repeat', 'error', 10, '最后他把整套做法']]);
    expect(found[0]?.message).toContain('is heard again while "shot-20" (assets/host-5b.mp4) plays');
    expect(found[0]?.message).toContain('the script says it once, in the line "' + LINE_B + '" at 3.13 s');
  });

  it('reports a line that is not heard, and a line cut off, as errors when the clip says them', () => {
    const noLine = checkSoundtrack(split, heardSplit.filter((w) => w.start < 78 || (w.start >= 94 && w.start < 196)), TL);
    expect(noLine.map((f) => [f.kind, f.level, f.seconds, f.segments, f.files])).toEqual([['missing', 'error', 6.53, ['shot-20'], ['assets/host-5b.mp4']]]);
    expect(noLine[0]?.message).toBe('The line "' + LINE_C + '" is not heard in the video: "shot-20" (assets/host-5b.mp4) should say it from 6.53 s to 7.67 s.');
    const cut = checkSoundtrack(split, [...words('这条视频里没有一个镜头是我', 2, 4), ...heardSplit.filter((w) => w.start >= 94)], TL);
    expect(cut.map((f) => [f.kind, f.level, f.words])).toEqual([['cut', 'error', '出镜拍的']]);
    expect(cut[0]?.fix).toContain('"follow": { "until": 1 }');
  });

  it('keeps a line the clip itself never said a warning: the clip\'s limit, not the edit\'s', () => {
    const never: ProjectScript = { ...split, lines: split.lines.map((l, k) => (k === 2 ? { ...l, clipHeard: '' } : l)) };
    const found = checkSoundtrack(never, heardSplit.filter((w) => w.start < 78 || (w.start >= 94 && w.start < 196)), TL);
    expect(found.map((f) => [f.kind, f.level])).toEqual([['missing', 'warning']]);
  });

  it('reports words no line has: an error when the clip playing says them, a warning when nothing of the script plays', () => {
    const more: ProjectScript = { ...split, uses: [split.uses[0]!, { ...split.uses[1]!, heard: split.uses[1]!.heard + '记得点赞关注' }] };
    const inside = checkSoundtrack(more, [...heardSplit.filter((w) => w.start < 78 || w.start >= 94), ...words('记得点赞关注', 240, 4)], TL);
    expect(inside.map((f) => [f.kind, f.level, f.seconds, f.words, f.files])).toEqual([['extra', 'error', 8, '记得点赞关注', ['assets/host-5b.mp4']]]);
    expect(inside[0]?.message).toContain('says more than its lines');
    const outside = checkSoundtrack(split, [...heardSplit.filter((w) => w.start < 78 || w.start >= 94), ...words('谢谢观看', 440, 4)], TL);
    expect(outside.map((f) => [f.kind, f.level, f.words, f.segments])).toEqual([['extra', 'warning', '谢谢观看', []]]);
  });

  it('works on English lines, a number written either way', () => {
    const script: ProjectScript = {
      lines: [{ text: 'I tried three of them.', start: 0, end: 40, use: 'a', file: 'assets/a.mp4', line: 1 }, { text: 'Then I kept this one.', start: 60, end: 100, use: 'b', file: 'assets/b.mp4', line: 1 }],
      uses: [{ id: 'a', file: 'assets/a.mp4', start: 0, end: 60 }, { id: 'b', file: 'assets/b.mp4', start: 60, end: 120 }],
    };
    const tl: Timeline = { fps: 30, segments: [{ id: 'a', start: 0, end: 60 }, { id: 'b', start: 60, end: 120 }] };
    expect(checkSoundtrack(script, [...words('I tried 3 of them.', 0, 8), ...words('Then I kept this one', 60, 8)], tl)).toEqual([]);
    const found = checkSoundtrack(script, [...words('I tried 3 of them. Then I', 0, 7), ...words('Then I kept this one', 60, 8)], tl);
    expect(found.map((f) => [f.kind, f.level, f.words, f.segments])).toEqual([['repeat', 'error', 'then i', ['a', 'b']]]);
  });
});

/** A project of two speaking clips made by ffmpeg, measured, and a render of the two in a row. */
const talking = async (heard: { text: string; start: number; end: number }[], tail = false) => {
  const platform = fakePlatform({ balance: 100, heard });
  const rt = await createDiskRuntime({ env: { ...ENV }, fetchHandler: platform.handler, sleep: async () => undefined });
  const dir = rt.path.join(rt.dir, 'p');
  await rt.fs.mkdir(rt.path.join(dir, 'assets'));
  // The first file was cut past its pause: it also holds the first two words of the second's line.
  const said = [['a.mp4', 'I tried three of them.', [['I', 0.2], ['tried', 0.4], ['three', 0.7], ['of', 1], ['them', 1.2], ...(tail ? [['Then', 1.5], ['I', 1.7]] as const : [])]], ['b.mp4', 'Then I kept this one.', [['Then', 0.2], ['I', 0.5], ['kept', 0.7], ['this', 1], ['one', 1.2]]]] as const;
  for (const [k, [name, text, heardIn]] of said.entries()) {
    const clip = rt.path.join(dir, 'assets', name);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=10:d=2', '-f', 'lavfi', '-i', 'sine=frequency=' + (300 + 70 * k) + ':duration=2', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', clip]);
    const videoSha256 = sha256(await rt.fs.readFile(clip));
    const measured = { videoSha256, language: 'en', words: heardIn.map(([t, at]) => ({ text: t, start: at, end: at + 0.2 })), spans: [[0.2, 1.4]], match: {} };
    await rt.fs.writeFile(clip + '.speech.json', JSON.stringify({ version: 1, mode: 'native', speaker: 'host', text, videoSha256, language: 'en-US', lines: [{ speaker: 'host', text, at: 0.2, to: 1.4 }], measured }));
  }
  await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({
    version: 1, canvas: { width: 64, height: 36, fps: 10 }, materials: [{ id: 'a', kind: 'video', file: 'assets/a.mp4' }, { id: 'b', kind: 'video', file: 'assets/b.mp4' }],
    segments: [{ id: 'one', frames: 20, base: { material: 'a' } }, { id: 'two', frames: 20, base: { material: 'b' } }], tracks: [],
  }));
  const final = rt.path.join(rt.dir, 'final.mp4');
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x36:r=10:d=4', '-f', 'lavfi', '-i', 'sine=frequency=500:duration=4', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', final]);
  return { rt, dir, final, platform };
};

const ONCE = [['I', 0.2], ['tried', 0.4], ['three', 0.7], ['of', 1], ['them', 1.2], ['Then', 2.2], ['I', 2.5], ['kept', 2.7], ['this', 3], ['one', 3.2]] as const;
const timed = (list: readonly (readonly [string, number])[]) => list.map(([text, at]) => ({ text, start: at, end: at + 0.2 }));

describe.skipIf(!ffmpeg)('popost video speech-check --final', () => {
  it('prices the render first, hears it once, and passes a video that says its script once', async () => {
    const { rt, dir, final, platform } = await talking(timed(ONCE));
    try {
      expect((await runCli(rt, ['video', 'speech-check', dir, '--final', final])).code).toBe(3);
      expect(platform.account.charged).toBe(0);
      expect((await runCli(rt, ['video', 'speech-check', dir, '--final', final, '--confirm', '--max-credits', '5'])).code).toBe(0);
      expect(rt.json()).toMatchObject({ ok: true, lines: 2, findings: [], chargedCredits: 1, transcriptReused: false });
      // The same sound again: the kept transcript, no price, no charge.
      expect((await runCli(rt, ['video', 'speech-check', dir, '--final', final])).code).toBe(0);
      expect(rt.json()).toMatchObject({ ok: true, chargedCredits: 0, transcriptReused: true });
      expect(platform.account.charged).toBe(1);
      const fingerprint = sha256(await rt.fs.readFile(final));
      expect(await finalSpeechGate(rt, { dir, shown: 'p', artifact: 'final.mp4', fingerprint, lines: 2 })).toEqual([]);
      // Another file than the one heard is not covered by the record.
      const other = await finalSpeechGate(rt, { dir, shown: 'p', artifact: 'final.mp4', fingerprint: 'f'.repeat(64), lines: 2 });
      expect(other.map((p) => [p.level, p.at])).toEqual([['error', SOUNDTRACK_FILE]]);
      expect(other[0]?.fix).toContain('popost video speech-check p --final final.mp4');
      expect(await finalSpeechGate(rt, { dir, shown: 'p', artifact: 'final.mp4', fingerprint: 'f'.repeat(64), lines: 0 })).toEqual([]);
    } finally {
      await rt.cleanup();
    }
  });

  it('fails a render in which the first clip is heard saying the second clip\'s first words, and the final review with it', async () => {
    const { rt, dir, final } = await talking(timed([...ONCE.slice(0, 5), ['Then', 1.5], ['I', 1.7], ...ONCE.slice(5)]), true);
    try {
      expect((await runCli(rt, ['video', 'speech-check', dir, '--final', final, '--confirm', '--max-credits', '5'])).code).toBe(2);
      const out = rt.json() as { ok: boolean; errors: number; findings: unknown[]; problems: { level: string; at: string; message: string }[] };
      expect(out).toMatchObject({ ok: false, errors: 1, findings: [{ kind: 'repeat', level: 'error', seconds: 2.2, words: 'then i', segments: ['one', 'two'], files: ['assets/a.mp4', 'assets/b.mp4'] }] });
      expect(out.problems.map((p) => [p.level, p.at])).toEqual([['error', 'segments.one']]);
      expect(out.problems[0]?.message).toContain('"one" (assets/a.mp4) ends with the words "two" (assets/b.mp4) begins with');
      const gate = await finalSpeechGate(rt, { dir, shown: 'p', artifact: 'final.mp4', fingerprint: sha256(await rt.fs.readFile(final)), lines: 2 });
      expect(gate.map((p) => p.level)).toEqual(['error']);
      expect(gate[0]?.message).toContain('found 1 error');
    } finally {
      await rt.cleanup();
    }
  });

  it('has nothing to check in a project without a script', async () => {
    const { rt, dir, final, platform } = await talking(timed(ONCE));
    try {
      for (const name of ['a.mp4', 'b.mp4']) await rt.fs.rm(rt.path.join(dir, 'assets', name) + '.speech.json');
      expect((await runCli(rt, ['video', 'speech-check', dir, '--final', final])).code).toBe(0);
      expect(rt.json()).toMatchObject({ ok: true, lines: 0, chargedCredits: 0 });
      expect(platform.account.charged).toBe(0);
    } finally {
      await rt.cleanup();
    }
  });
});
