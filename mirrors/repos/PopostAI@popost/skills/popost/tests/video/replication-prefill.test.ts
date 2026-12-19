/**
 * `replication init` writes in what the reading beside it established (confirmed speech kinds in speech.json, what a
 * listener heard in sound.json), with evidence pointing at those files, when the reading is of the same video; nothing
 * else. The CLI part makes a short clip with ffmpeg and is skipped without it.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import type { SpeechFile } from '../../src/video/describe/speech-kind';
import { soundResultOf } from '../../src/video/hosted-api';
import { hasFfmpeg, probe, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { parseReplicationContract, type ReplicationContract, type ReplicationEvidence } from '../../src/video/replication/contract';
import { evidenceProblems } from '../../src/video/replication/io';
import { prefillAudio, readingIn, type Reading } from '../../src/video/replication/prefill';
import { soundFileOf, type SoundFile } from '../../src/video/sound/reading';

const VIDEO: ReplicationEvidence = { kind: 'measured', detail: 'An audio stream exists.', file: 'replication-evidence/source.mp4', sha256: 'a'.repeat(64), media: 'video' };
const draft = (): ReplicationContract['audio'] => ({ sourceSpeech: 'unknown', sourceRoles: [], narration: 'preserve', evidence: [VIDEO] });

const speech = (o: Partial<SpeechFile> = {}): SpeechFile => ({
  format: 'popost-video-speech', version: 1, status: 'transcribed', fps: 30, seconds: { spoken: 4, video: 10 }, confirmed: true, kinds: ['narration', 'on-camera'],
  phrases: [{ index: 0, start: 0, end: 60, text: 'Hi there.', kind: 'on-camera' }, { index: 1, start: 90, end: 180, text: 'It folds flat in a second.', kind: 'narration' }], ...o,
});
const silentSpeech = (): SpeechFile => speech({ status: 'silent', seconds: { spoken: 0, video: 10 }, kinds: ['none'], phrases: [] });
const heard = (result: Record<string, unknown>): SoundFile => soundFileOf({ hasAudio: true, analysis: { status: 'done', result: soundResultOf(result)! } });
const FULL = heard({ music: { present: true, genre: 'lo-fi', mood: 'calm' }, ambience: { present: true, description: 'a busy street' }, effects: [{ at: 1.2, what: 'whoosh', kind: 'transition' }] });

const json = (v: unknown): string => JSON.stringify(v, null, 2);
const reading = (s?: SpeechFile, sound?: SoundFile): Reading => ({
  ...(s ? { speech: { file: 'speech.json', sha256: sha256(json(s)), data: s } } : {}),
  ...(sound ? { sound: { file: 'sound.json', sha256: sha256(json(sound)), data: sound } } : {}),
});

describe('what init takes from the reading', () => {
  it('no speech (a video without sound): absent and forbid, with the reading file as evidence', () => {
    const s = silentSpeech();
    const { audio, prefilled } = prefillAudio(draft(), reading(s));
    expect(audio).toMatchObject({ sourceSpeech: 'absent', narration: 'forbid', sourceRoles: [] });
    expect(audio.evidence).toEqual([VIDEO, { kind: 'measured', detail: expect.stringContaining('no sound'), file: 'speech.json', sha256: sha256(json(s)), media: 'data' }]);
    expect(prefilled).toEqual({ 'audio.sourceSpeech': 'absent', 'audio.narration': 'forbid', from: ['speech.json'] });
  });

  it('confirmed narration and on-camera speech with heard music, effects and ambience: present, preserve and every role, in the contract\'s order', () => {
    const { audio, prefilled } = prefillAudio(draft(), reading(speech(), FULL));
    expect(audio).toMatchObject({ sourceSpeech: 'present', narration: 'preserve', sourceRoles: ['dialogue', 'narration', 'music', 'effects', 'ambient'] });
    expect(audio.evidence.slice(1).map((e) => [e.kind, e.file, e.media])).toEqual([['observed', 'speech.json', 'data'], ['measured', 'sound.json', 'data']]);
    expect(audio.evidence[2]?.detail).toBe('The reading: a listener heard music (lo-fi; calm), sound effects (1 named), ambience (a busy street).');
    expect(prefilled).toMatchObject({ 'audio.sourceRoles': ['dialogue', 'narration', 'music', 'effects', 'ambient'], from: ['speech.json', 'sound.json'] });
    expect(parseReplicationContract({ format: 'popost-video-replication', version: 1, source: { fingerprint: 'a'.repeat(64), fps: 30, frames: 300 }, audio, visual: { medium: 'unknown', style: [], evidence: [] }, events: [] }).problems).toEqual([]);
  });

  it('sung words the listener gave as the music\'s: present, forbid, music, as measured', () => {
    const sung = speech({ from: 'sound-analysis', kinds: ['sung'], phrases: [{ index: 0, start: 0, end: 30, text: 'oh oh', kind: 'sung' }] });
    const { audio } = prefillAudio(draft(), reading(sung));
    expect(audio).toMatchObject({ sourceSpeech: 'present', narration: 'forbid', sourceRoles: ['music'] });
    expect(audio.evidence[1]?.kind).toBe('measured');
  });

  it('takes nothing the reading did not establish: unconfirmed or unknown kinds, fragments\' role, music only measured, nobody listening', () => {
    const open = prefillAudio(draft(), reading(speech({ confirmed: false })));
    expect(open).toEqual({ audio: draft(), prefilled: {} });
    expect(prefillAudio(draft(), reading(speech({ status: 'no-tool', kinds: ['unknown'], phrases: [] }))).audio).toEqual(draft());
    const fragments = prefillAudio(draft(), reading(speech({ kinds: ['fragments'], phrases: [{ index: 0, start: 0, end: 10, text: 'wow', kind: 'fragments' }] }))).audio;
    expect(fragments).toMatchObject({ sourceSpeech: 'present', narration: 'forbid', sourceRoles: [] });
    const nobody = soundFileOf({ hasAudio: true, measured: undefined, analysis: { status: 'no-account' } });
    expect(prefillAudio(draft(), reading(undefined, nobody))).toEqual({ audio: draft(), prefilled: {} });
    expect(prefillAudio(draft(), reading(undefined, heard({ music: { present: false } }))).audio).toEqual(draft());
  });
});

describe('the reading beside the contract', () => {
  it('is taken only when its measure.json has the frames and fps of the reference', async () => {
    const rt = createTestRuntime();
    expect(await readingIn(rt, '/work/ref', { fps: 30, frames: 300 })).toEqual({ reading: {} });
    await rt.fs.writeFile('/work/ref/speech.json', json(silentSpeech()));
    await rt.fs.writeFile('/work/ref/measure.json', json({ version: 1, source: { fps: 30, frames: 240 } }));
    const other = await readingIn(rt, '/work/ref', { fps: 30, frames: 300 });
    expect(other.reading).toEqual({});
    expect(other.why).toContain('not of this reference video');
    await rt.fs.writeFile('/work/ref/measure.json', json({ version: 1, source: { fps: 30, frames: 300 } }));
    const same = await readingIn(rt, '/work/ref', { fps: 30, frames: 300 });
    expect(same).toEqual({ reading: { speech: { file: 'speech.json', sha256: sha256(json(silentSpeech())), data: silentSpeech() } } });
    expect(await evidenceProblems(rt, '/work/ref', prefillAudio(draft(), same.reading).audio.evidence.slice(1))).toEqual([]);
  });
});

const disk = await createDiskRuntime({ env: { POPOST_CPUS: '1' } }), available = await hasFfmpeg(disk);
afterAll(async () => disk.cleanup());
describe.skipIf(!available)('replication init with a reading', () => {
  it('writes the established facts and their evidence; replication check finds the evidence intact and no format error', async () => {
    const dir = disk.dir + '/ref', file = disk.dir + '/reference.mp4';
    await disk.fs.mkdir(dir);
    await runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=128x72:rate=24:duration=1', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', file]);
    const probed = await probe(disk, file);
    await disk.fs.writeFile(dir + '/measure.json', json({ version: 1, source: probed }));
    await disk.fs.writeFile(dir + '/speech.json', json(speech({ fps: 24 })));
    await disk.fs.writeFile(dir + '/sound.json', json(FULL));
    expect(await runCli(disk, ['video', 'replication', 'init', dir, '--reference', file])).toMatchObject({ code: 0 });
    expect(disk.json()).toMatchObject({ ok: true, prefilled: { 'audio.sourceSpeech': 'present', 'audio.narration': 'preserve', from: ['speech.json', 'sound.json'] }, next: expect.stringContaining('popost video replication schema') });
    // Everything still to write, at once: what the reading did not establish.
    expect((disk.json().left as { at: string }[]).map((p) => p.at)).toEqual(['replication.visual', 'replication.inventory']);
    const written = JSON.parse(await disk.fs.readText(dir + '/replication.json')) as ReplicationContract;
    expect(written.audio.sourceRoles).toEqual(['dialogue', 'narration', 'music', 'effects', 'ambient']);
    await runCli(disk, ['video', 'replication', 'check', dir]);
    const problems = disk.json().problems as { at: string }[];
    expect(problems.filter((p) => p.at === 'replication.evidence' || p.at === 'replication.audio.sourceSpeech' || p.at === 'replication.audio.sourceRoles')).toEqual([]);
    expect(problems.map((p) => p.at)).toContain('replication.visual');
    // The copy init keeps is the evidence of what was watched, with no path or hash to write.
    expect(await runCli(disk, ['video', 'replication', 'evidence', dir, '--source', '--at', '0,1', '--detail', 'A test pattern through the whole second.', '--add', 'visual'])).toMatchObject({ code: 0 });
    expect(disk.json()).toMatchObject({ evidence: { file: expect.stringMatching(/^replication-evidence\/source-[a-f0-9]{64}\.mp4$/), sha256: written.source.fingerprint, media: 'video', at: [0, 1] }, added: 'visual' });
  });
});
