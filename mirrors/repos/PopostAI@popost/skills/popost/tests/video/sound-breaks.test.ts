/**
 * Music breaks (sound/breaks.ts): where the reference's music stops for a moment, read from its measured level and
 * silences while a listener heard music, only the silences when the reference has speech (the listener's, or a
 * confirmed speech kind); said in the default plan, recorded by the music plan (--breaks none turns them off, follow
 * brings them back), and held against the gaps of the music track by the build step. The platform is the in-memory
 * fake; nothing is decoded or paid.
 */
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createMemoryFileSystem, createTestRuntime, runCli } from '../../src/testing/memory';
import { buildPage } from '../../src/video/compile/index';
import { readMusicPlan, writeMusicPlan } from '../../src/video/music/provenance';
import { musicBreakGaps } from '../../src/video/project/check-sound';
import { SPEECH_FORMAT, type SpeechFile } from '../../src/video/describe/speech-kind';
import { BREAK_DEPTH_DB, gapsOf, musicBreaksOf, readMusicBreaks, speaks, type MusicBreak } from '../../src/video/sound/breaks';
import type { SoundMeasure } from '../../src/video/sound/measure';
import { factsUnderSpeech, soundFileOf, soundLines, soundSection, type SoundAnalysisRecord } from '../../src/video/sound/reading';
import { resolve } from '../../src/video/timeline/resolve';
import type { AudioTrack, Project } from '../../src/video/types';
import { ENV, fakeAudioPrograms, fakePlatform, timedMp3 } from './hosted-fake';

/**
 * 45 s measured every half second: music at -10/-11 dB, a full silence from 39.32 to 40.02 s (the step inside it at
 * digital silence, the one before a little lower), a one-step dip to -25 dB at 12.0 s, and quiet first and last steps.
 */
const measured = (o: { low?: Record<number, number>; silences?: [number, number][]; seconds?: number } = {}): SoundMeasure => {
  const seconds = o.seconds ?? 45;
  const db = Array.from({ length: Math.ceil(seconds / 0.5) }, (_x, i) => o.low?.[i] ?? -10 - (i % 2));
  return { seconds, level: { step: 0.5, db, peakDb: -10, meanDb: -10.5 }, silences: o.silences ?? [], silentShare: 0, onsets: [] };
};
const REFERENCE = { low: { 0: -40, 24: -25, 78: -14, 79: -90, 89: -40 }, silences: [[39.32, 40.02]] as [number, number][] };
const SILENCE: MusicBreak = { from: 39.32, to: 40.02, kind: 'silence', depthDb: 39.5 };
const DIP: MusicBreak = { from: 12, to: 12.5, kind: 'dip', depthDb: 14.5 };
const RESULT = {
  music: { present: true, description: '', genre: 'house', mood: 'driving', tempo: 'fast' as const, bpm: 124, instruments: ['drums'], vocals: 'none' as const, energy: 'high', sections: [] as { from: number; to: number; what: string }[] },
  ambience: { present: false, description: '' }, effects: [], speech: { present: false, kind: 'none' as 'none' | 'narration' | 'on-camera-or-dialogue', languages: [] as string[] }, summary: '',
};
type Speech = typeof RESULT.speech;
const heard = (sections: { from: number; to: number; what: string }[] = [], speech: Speech = RESULT.speech): SoundAnalysisRecord => ({ status: 'done', result: { ...RESULT, music: { ...RESULT.music, sections }, speech } });
const NARRATED: Speech = { present: true, kind: 'narration', languages: ['en'] };
/** A speech.json describe wrote, confirmed with these kinds. */
const speechFile = (kinds: SpeechFile['kinds']): SpeechFile => ({ format: SPEECH_FORMAT, version: 1, status: 'transcribed', fps: 30, seconds: { spoken: 20, video: 45 }, confirmed: true, kinds, phrases: [] });
const SPEECH_NOTE = '1 dip of its level is not taken for music breaks, because the reference has speech and a pause of the voice over a quiet bed looks the same; only full silences count';

describe('music breaks in the reading of a reference', () => {
  it('are a measured silence and a short deep dip while a listener heard music; the first and last half second are left alone', () => {
    expect(BREAK_DEPTH_DB).toBe(12);
    // The step inside the silence is a dip too, and is the silence's; the quiet first and last steps are the intro and the outro.
    expect(musicBreaksOf(measured(REFERENCE), { music: 'yes' })).toEqual([DIP, SILENCE]);
  });

  it('are not a quiet stretch longer than 1.5 s, a dip of less than 12 dB, or stops so frequent that they are the texture of the sound', () => {
    expect(musicBreaksOf(measured({ low: { 40: -30, 41: -30, 42: -30, 43: -30 } }), { music: 'yes' })).toEqual([]);
    expect(musicBreaksOf(measured({ low: { 40: -21 } }), { music: 'yes' })).toEqual([]);
    expect(musicBreaksOf(measured({ low: { 40: -30, 41: -30, 42: -30 } }), { music: 'yes' })).toEqual([{ from: 20, to: 21.5, kind: 'dip', depthDb: 19.5 }]);
    // A beep every half second: the gaps between the notes are silences, and far too many to be stops.
    const notes = Array.from({ length: 11 }, (_x, k): [number, number] => [k * 0.5 + 0.05, k * 0.5 + 0.5]);
    expect(musicBreaksOf(measured({ seconds: 6, silences: notes }), { music: 'yes', sections: [{ from: 0, to: 6 }] })).toEqual([]);
  });

  it('are none without a listener who heard music, and none outside the sections it heard', () => {
    for (const music of ['no', 'unknown', 'likely']) expect(musicBreaksOf(measured(REFERENCE), { music })).toEqual([]);
    expect(musicBreaksOf(undefined, { music: 'yes' })).toEqual([]);
    expect(musicBreaksOf({ seconds: 20 }, { music: 'yes' })).toEqual([]);
    // The music ends at 30 s: the silence at 39 s is not a break of it.
    expect(musicBreaksOf(measured(REFERENCE), { music: 'yes', sections: [{ from: 0, to: 15 }, { from: 15, to: 30 }] })).toEqual([DIP]);
  });

  it('go into the facts, the default plan and the lines of the description', () => {
    const file = soundFileOf({ hasAudio: true, measured: measured(REFERENCE), analysis: heard() });
    expect(file.facts.musicBreaks).toEqual([DIP, SILENCE]);
    expect(file.facts.plan.says[1]).toBe('Music: the reference\'s music stops at 12.0-12.5 s (dip, 15 dB), 39.3-40.0 s (silence); the bed stops there too (its "gaps"), unless the user wants it to play straight through (popost video music plan --breaks none).');
    expect(soundLines(file)).toContain('Music breaks (the music stops for a moment): 12.0-12.5 s (dip, 15 dB), 39.3-40.0 s (silence)');
    expect(soundSection(file)).toEqual(expect.arrayContaining(['- music break 12.00-12.50 dip, 14.5 dB under the music around it', '- music break 39.32-40.02 silence']));
    // Nobody listened: no breaks, and the plan says nothing of them.
    const unheard = soundFileOf({ hasAudio: true, measured: measured(REFERENCE), analysis: { status: 'skipped' } });
    expect(unheard.facts.musicBreaks).toBeUndefined();
    expect(unheard.facts.plan.says.join(' ')).not.toContain('stops at');
  });

  it('are only the silences when the reference has speech: a pause of a voice over a quiet bed is a dip too', () => {
    expect(readMusicBreaks(measured(REFERENCE), { music: 'yes', speech: true })).toEqual({ breaks: [SILENCE], dipsUnderSpeech: 1 });
    expect(readMusicBreaks(measured(REFERENCE), { music: 'yes' })).toEqual({ breaks: [DIP, SILENCE], dipsUnderSpeech: 0 });
    // The listener heard speech (present, or only its kind): the facts keep the silence, count the dip, and the plan says why.
    for (const speech of [NARRATED, { present: false, kind: 'on-camera-or-dialogue' as const, languages: [] }]) {
      const f = soundFileOf({ hasAudio: true, measured: measured(REFERENCE), analysis: heard([], speech) }).facts;
      expect(f).toMatchObject({ musicBreaks: [SILENCE], dipsUnderSpeech: 1 });
      expect(f.plan.says[1]).toBe('Music: the reference\'s music stops at 39.3-40.0 s (silence); the bed stops there too (its "gaps"), unless the user wants it to play straight through (popost video music plan --breaks none). ' + SPEECH_NOTE.charAt(0).toUpperCase() + SPEECH_NOTE.slice(1) + '.');
    }
    const narrated = soundFileOf({ hasAudio: true, measured: measured(REFERENCE), analysis: heard([], NARRATED) });
    expect(soundLines(narrated)).toContain('Music breaks: ' + SPEECH_NOTE);
    // Only a dip, under speech: no break, and the plan says the bed plays through.
    const dipOnly = soundFileOf({ hasAudio: true, measured: measured({ low: { 24: -25 } }), analysis: heard([], NARRATED) }).facts;
    expect(dipOnly.musicBreaks).toBeUndefined();
    expect(dipOnly.plan.says[1]).toBe('Music: ' + SPEECH_NOTE + ', and the reference has none: the bed plays straight through.');
  });

  it('lose their dips once the speech kinds are confirmed with speech; none, unknown or no kinds change nothing', () => {
    expect([speaks(['narration']), speaks(['on-camera', 'sung']), speaks(['fragments']), speaks(['none']), speaks(['unknown']), speaks(undefined)]).toEqual([true, true, true, false, false, false]);
    const f = soundFileOf({ hasAudio: true, measured: measured(REFERENCE), analysis: heard() }).facts;
    const under = factsUnderSpeech(f, ['on-camera']);
    expect(under).toMatchObject({ musicBreaks: [SILENCE], dipsUnderSpeech: 1 });
    expect(under.plan.says.join(' ')).toContain(SPEECH_NOTE);
    expect(under.plan.says.join(' ')).not.toContain('12.0-12.5');
    for (const kinds of [['none'], ['unknown'], undefined]) expect(factsUnderSpeech(f, kinds)).toBe(f);
    // Applied twice, nothing more is taken out.
    expect(factsUnderSpeech(under, ['on-camera'])).toBe(under);
  });

  it('become gaps of the video: at the reference\'s times, or moved with a re-flow, ending where the music comes back', () => {
    expect(gapsOf([SILENCE, DIP], { fps: 30 })).toEqual([[39.32, 40.02], [12, 12.5]]);
    // A re-flow that moves everything one second later (on whole frames): the gap keeps its length.
    expect(gapsOf([SILENCE], { fps: 30, map: (f) => f + 30 })).toEqual([[40.33, 41.03]]);
    // Cut at the end of the video; dropped when it lies past it.
    expect(gapsOf([SILENCE], { fps: 30, total: 39.5 })).toEqual([[39.32, 39.5]]);
    expect(gapsOf([SILENCE], { fps: 30, total: 39 })).toEqual([]);
  });
});

const setup = async (o: { breaks?: boolean; measuredOnly?: boolean; speech?: SpeechFile } = {}) => {
  const platform = fakePlatform({ balance: 500 });
  const rt = createTestRuntime({ env: ENV, fetchHandler: platform.handler });
  const file = soundFileOf({ hasAudio: true, measured: measured(o.breaks === false ? {} : REFERENCE), analysis: heard() });
  if (o.speech) await rt.fs.writeFile('/work/ref/speech.json', JSON.stringify(o.speech));
  // A reading written before breaks were read: the plan reads them from what it measured.
  const { musicBreaks: _m, ...older } = file.facts;
  await rt.fs.writeFile('/work/ref/sound.json', JSON.stringify({ ...file, facts: o.measuredOnly ? older : file.facts }));
  await rt.fs.mkdir('/work/p');
  const plan = (...more: string[]) => runCli(rt, ['video', 'music', 'plan', '--project', '/work/p', '--reading', '/work/ref', ...more]);
  return { rt, plan };
};

describe('popost video music plan and the music breaks', () => {
  it('proposes and records the reference\'s breaks with a bed, shows them, turns them off with --breaks none and back with follow', async () => {
    const { rt, plan } = await setup();
    // A bed of the user's own file (the reference's own soundtrack, proposed without one, keeps its breaks by itself).
    await rt.fs.writeFile('/work/p/assets/song.mp3.sound.json', '{}');
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ proposed: { music: 'own' }, show: [expect.any(String), expect.stringContaining('the reference\'s music stops at 12.0-12.5 s (dip, 15 dB), 39.3-40.0 s (silence)')] });
    expect((await plan('--music', 'generated', '--asked', 'make me some music', '--style', 'house')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { breaks: [DIP, SILENCE] }, show: expect.arrayContaining([expect.stringMatching(/^Music breaks: the bed stops where the reference's music does, at 12\.0-12\.5 s .*--breaks none/)]) });
    expect((await plan('--breaks', 'none')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'generated', style: 'house', breaksOff: true }, show: expect.arrayContaining([expect.stringContaining('Music breaks: off')]) });
    expect((await readMusicPlan(rt, '/work/p'))?.breaks).toBeUndefined();
    // Recording the plan again keeps the choice; follow brings the breaks back.
    expect((await plan('--music', 'own')).code).toBe(0);
    expect(await readMusicPlan(rt, '/work/p')).toMatchObject({ music: 'own', breaksOff: true });
    expect((await plan('--breaks', 'follow')).code).toBe(0);
    expect(await readMusicPlan(rt, '/work/p')).toEqual(expect.objectContaining({ music: 'own', breaks: [DIP, SILENCE] }));
    // No music, no breaks; and nothing to play through.
    expect((await plan('--music', 'none', '--asked', 'no music please')).code).toBe(0);
    expect(await readMusicPlan(rt, '/work/p')).not.toHaveProperty('breaks');
    expect((await plan('--breaks', 'none')).code).toBe(2);
    expect(String(rt.json().error)).toContain('no music track');
  });

  it('reads the breaks of a reading written before they were read from what it measured; a reference without breaks records none', async () => {
    const older = await setup({ measuredOnly: true });
    expect((await older.plan('--music', 'generated', '--asked', 'make me some music')).code).toBe(0);
    expect((await readMusicPlan(older.rt, '/work/p'))?.breaks).toEqual([DIP, SILENCE]);
    const plain = await setup({ breaks: false });
    expect((await plain.plan('--music', 'generated', '--asked', 'make me some music')).code).toBe(0);
    expect(plain.rt.json().show).toEqual([expect.stringContaining('one generated bed')]);
    expect(await readMusicPlan(plain.rt, '/work/p')).not.toHaveProperty('breaks');
  });

  it('records only the silences when describe\'s speech record is confirmed with speech, and says why the dips were left out', async () => {
    const { rt, plan } = await setup({ speech: speechFile(['narration']) });
    // Its own soundtrack cannot be kept and generated music is never proposed: no bed, so no breaks to say.
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ proposed: { music: 'none' }, show: [expect.stringContaining('under spoken words')] });
    expect((await plan('--music', 'generated', '--asked', 'make me some music')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { breaks: [SILENCE] }, show: expect.arrayContaining(['Music breaks: ' + SPEECH_NOTE + '.']) });
    // A record that is not confirmed, or confirmed without speech, leaves the dips.
    for (const speech of [{ ...speechFile(['narration']), confirmed: false }, speechFile(['none'])]) {
      const other = await setup({ speech });
      expect((await other.plan('--music', 'generated', '--asked', 'make me some music')).code).toBe(0);
      expect((await readMusicPlan(other.rt, '/work/p'))?.breaks).toEqual([DIP, SILENCE]);
    }
  });
});

/** 45 s at 30 fps with a music bed over the whole video; gaps on it when given. */
const project = (gaps?: [number, number][]): Project => ({
  version: 1, canvas: { width: 180, height: 320, fps: 30 },
  materials: [{ id: 'music', kind: 'audio', file: 'assets/music.mp3' }],
  segments: [{ id: 's0', frames: 600, base: { color: '#101010' } }, { id: 's1', frames: 750, base: { color: '#202020' } }],
  tracks: [{ id: 'music', type: 'audio', material: 'music', role: 'music', fadeOut: 1, ...(gaps ? { gaps } : {}) } as AudioTrack],
});

describe('the check of a bed against the breaks', () => {
  it('warns when the music track has fewer gaps than the breaks the plan follows, and names them with the fix', () => {
    const none = musicBreakGaps(resolve(project(), {}), project(), [DIP, SILENCE]);
    expect(none).toEqual([expect.objectContaining({ level: 'warning', at: 'tracks.music', message: 'The reference\'s music stops 2 times (12.0-12.5 s (dip, 15 dB), 39.3-40.0 s (silence), seconds of the reference) and the music plan follows it, but the music track has no "gaps": the bed plays straight through those stops.' })]);
    expect(none[0]?.fix).toContain('"gaps": [[12,12.5],[39.32,40.02]]');
    expect(none[0]?.fix).toContain('--breaks none');
    expect(musicBreakGaps(resolve(project([[39.32, 40.02]]), {}), project([[39.32, 40.02]]), [DIP, SILENCE])[0]?.message).toContain('only 1 "gaps"');
    expect(musicBreakGaps(resolve(project([[12, 12.5], [39.32, 40.02]]), {}), project([[12, 12.5], [39.32, 40.02]]), [DIP, SILENCE])).toEqual([]);
    expect(musicBreakGaps(resolve(project(), {}), project(), [])).toEqual([]);
  });

  it('is part of the build step, from the music plan, and holds back when the plan turns the breaks off', async () => {
    const { fs } = createMemoryFileSystem();
    const rt = createTestRuntime({ fs, programs: fakeAudioPrograms(fs).programs });
    const bytes = timedMp3(45);
    await rt.fs.writeFile('/work/p/assets/music.mp3', bytes);
    await rt.fs.writeFile('/work/p/assets/music.mp3.music.json', JSON.stringify({ version: 1, tool: 'popost-hosted-music', audioSha256: sha256(bytes), fileSeconds: 45 }));
    await rt.fs.writeFile('/work/p/video.json', JSON.stringify(project()));
    expect((await buildPage(rt, 'p')).problems).toEqual([]);
    await writeMusicPlan(rt, '/work/p', { version: 1, music: 'generated', breaks: [DIP, SILENCE] });
    expect((await buildPage(rt, 'p')).problems.map((p) => p.level + ' ' + p.at)).toEqual(['warning tracks.music']);
    await rt.fs.writeFile('/work/p/video.json', JSON.stringify(project([[12, 12.5], [39.32, 40.02]])));
    expect((await buildPage(rt, 'p')).problems).toEqual([]);
    await rt.fs.writeFile('/work/p/video.json', JSON.stringify(project()));
    await writeMusicPlan(rt, '/work/p', { version: 1, music: 'generated', breaksOff: true });
    expect((await buildPage(rt, 'p')).problems).toEqual([]);
  });
});
