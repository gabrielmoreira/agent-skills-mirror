/**
 * What a window is meant to show (types.ts Subject, project/check-subject.ts): a use of a clip or picture says what it
 * is about and where; check holds that against the window or the opening at its moments, and asks for it where a
 * cast person is shown in one (project/subject-cast.ts). frame --item draws it.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createDiskRuntime, hasChrome } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { subjectAt, subjectProblems, subjectWindows, windowFrames } from '../../src/video/project/check-subject';
import { castOf, heardOf, writeCastReceipt } from '../../src/video/project/subject-cast';
import { parseProject } from '../../src/video/project/schema';
import { fillValueProblems } from '../../src/video/retarget/index';
import { factsOf } from '../../src/video/template/facts';
import type { TemplatePackage } from '../../src/video/template/types';
import { resolve } from '../../src/video/timeline/resolve';
import { windowOf } from '../../src/video/timeline/clock';
import type { Problem, Project, Subject, Track } from '../../src/video/types';
import { projectDir } from './make-fixtures';

const rt = await createDiskRuntime();
afterAll(async () => { await rt.cleanup(); });

const CLIP = { width: 1280, height: 720, fps: 30, frames: 300, hasAudio: false };
/** A 16:9 clip in a tall window of a 1080x1920 canvas: the box keeps 32% of its width. */
const tall = (item: Partial<Track & { type: 'video' }> = {}, cast?: string[], voice?: string): { project: Project; problems: Problem[] } => {
  const project: Project = {
    version: 1, canvas: { width: 1080, height: 1920, fps: 30 },
    materials: [{ id: 'host', kind: 'video', file: 'assets/host.mp4' }],
    segments: [{ id: 'shot-1', frames: 90, base: { color: '#101014' } }],
    tracks: [{ id: 'win', type: 'video', material: 'host', box: [0.1, 0.1, 0.4, 0.4], fit: 'cover', during: { segment: 'shot-1' }, ...item } as Track],
  };
  const r = resolve(project, { host: CLIP });
  const windows = subjectWindows(project, r, new Map(), new Map([['win', { width: 1280, height: 720 }]]), new Map(cast ? [['assets/host.mp4', cast]] : []), new Map(voice ? [['win', voice]] : []));
  return { project, problems: subjectProblems(r, windows, 'proj') };
};

describe('a subject in video.json and in a fill', () => {
  const base = (subject: unknown): unknown => ({
    version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [{ id: 'c', kind: 'video', file: 'a.mp4' }],
    segments: [{ id: 's', frames: 30, base: { material: 'c', subject } }], tracks: [],
  });
  it('is a few words and a box in fractions of the picture, or keys in the clip\'s seconds, in time order', () => {
    const errors = (s: unknown): string[] => parseProject(base(s)).problems.filter((x) => x.level === 'error').map((x) => x.at);
    expect(errors({ what: 'the host', person: true, box: [0.5, 0.1, 0.3, 0.8] })).toEqual([]);
    expect(errors({ what: 'the host', keys: [{ at: 0, box: [0.5, 0.1, 0.3, 0.8] }, { at: 2, box: [0.3, 0.1, 0.3, 0.8] }] })).toEqual([]);
    expect(errors({ what: 'the host', box: [0.5, 0.1, 0.6, 0.8] }).length).toBeGreaterThan(0);
    expect(errors({ what: 'the host', box: [0.5, 0.1, 0.3, 0.8], keys: [{ at: 0, box: [0.5, 0.1, 0.3, 0.8] }] }).length).toBeGreaterThan(0);
    expect(errors({ what: 'the host', keys: [{ at: 2, box: [0.5, 0.1, 0.3, 0.8] }, { at: 1, box: [0.5, 0.1, 0.3, 0.8] }] }).length).toBeGreaterThan(0);
    expect(errors({ box: [0.5, 0.1, 0.3, 0.8] }).length).toBeGreaterThan(0);
  });
  it('a fill takes it on footage, a picture and an item', () => {
    const subject = { what: 'the host', box: [0.5, 0.1, 0.3, 0.8] };
    expect(fillValueProblems({ footage: 'a.mp4', subject }, 'shots[0]')).toEqual([]);
    expect(fillValueProblems({ footage: 'a.mp4', subject: { what: 'x', box: [0.9, 0, 0.5, 1] } }, 'shots[0]').map((x) => x.at)).toEqual(['shots[0].subject']);
  });
  it('keys run in straight lines between them and hold at the ends', () => {
    const s: Subject = { what: 'x', keys: [{ at: 1, box: [0, 0, 0.2, 0.2] }, { at: 3, box: [0.4, 0.2, 0.2, 0.2] }] };
    expect(subjectAt(s, 0)).toEqual([0, 0, 0.2, 0.2]);
    expect(subjectAt(s, 2).map((v) => Math.round(v * 1000) / 1000)).toEqual([0.2, 0.1, 0.2, 0.2]);
    expect(subjectAt(s, 9)).toEqual([0.4, 0.2, 0.2, 0.2]);
  });
});

describe('a subject held against its window', () => {
  it('a subject the crop cuts is an error naming the side, the moment and the focus that holds it', () => {
    const { problems } = tall({ subject: { what: 'the host, head and shoulders', person: true, box: [0.62, 0.1, 0.25, 0.85] } });
    expect(problems).toHaveLength(1);
    const p = problems[0] as Problem;
    expect(p.level).toBe('error');
    expect(p.at).toBe('tracks[0].subject');
    expect(p.message).toContain('cuts its subject, the host, head and shoulders, in its window: at 0 s it is');
    expect(p.message).toContain('on the right outside what is shown');
    // The subject's middle is at 0.745 of the clip: a crop centred there holds it.
    expect(p.fix).toContain('Write "focus": [0.75, 0.53] on tracks[0]');
    expect(p.fix).toContain('popost video frame proj --item win --out window.jpg');
  });
  it('the focus check names holds it, centred; far off the middle or tiny is a warning; too wide for any focus is said', () => {
    expect(tall({ focus: [0.75, 0.53], subject: { what: 'the host', box: [0.62, 0.1, 0.25, 0.85] } }).problems).toEqual([]);
    const off = tall({ focus: [0.5, 0.5], subject: { what: 'a cup', box: [0.6, 0.6, 0.05, 0.1] } }).problems;
    expect(off.map((x) => [x.level, x.message.includes('whole but far to the right')])).toEqual([['warning', true]]);
    const tiny = tall({ subject: { what: 'a ring', box: [0.49, 0.48, 0.02, 0.04] } }).problems;
    expect(tiny.map((x) => [x.level, x.message.includes('tiny in its window')])).toEqual([['warning', true]]);
    const wide = tall({ subject: { what: 'two people', box: [0.1, 0.1, 0.8, 0.8] } }).problems;
    expect(wide[0]?.fix).toContain('no "focus" holds it whole');
  });
  it('a subject that moves is checked where its keys fall', () => {
    const subject: Subject = { what: 'the host', keys: [{ at: 0, box: [0.4, 0.1, 0.2, 0.8] }, { at: 2.5, box: [0.75, 0.1, 0.2, 0.8] }] };
    const { problems } = tall({ subject });
    // Wholly outside from 2.2 s on: the first such moment is named, and every moment cut.
    expect(problems[0]?.message).toContain('at 2.2 s it is wholly outside what is shown (cut at 0.7, 1.5, 2.2, 2.5 and 3 s)');
    const r = resolve(tall({ subject }).project, { host: CLIP });
    expect(windowFrames(r, windowOf(r, 'win')!, subject)).toContain(75);
  });
  it('a cast person in a window without a subject is an error that asks where the person is; no cast, no subject: nothing', () => {
    const asked = tall({}, ['host']).problems;
    expect(asked).toHaveLength(1);
    expect(asked[0]?.level).toBe('error');
    expect(asked[0]?.message).toContain('which shows "host" of the cast, in its window');
    expect(asked[0]?.fix).toContain('popost video look proj/assets/host.mp4 --at 0,1.5,2.97 --out <dir>');
    expect(asked[0]?.fix).toContain('"subject": { "what": "host, head and shoulders", "person": true, "box": [x, y, width, height] }');
    expect(tall().problems).toEqual([]);
    // A cast clip that fills the canvas is no window.
    const full: Project = { ...tall().project, canvas: { width: 1280, height: 720, fps: 30 }, tracks: [], segments: [{ id: 'shot-1', frames: 90, base: { material: 'host' } }] };
    const r = resolve(full, { host: CLIP });
    expect(subjectProblems(r, subjectWindows(full, r, new Map(), new Map([['shot-1', { width: 1280, height: 720 }]]), new Map([['assets/host.mp4', ['host']]])), 'proj')).toEqual([]);
  });
});

describe('a clip no record speaks of, in which someone may speak', () => {
  const SOUND = 'the clip has sound (-14 LUFS), which may be someone speaking';
  it('its window must say whether it shows a person: saying nothing, or a subject without "person", is an error', () => {
    const none = tall({}, undefined, SOUND).problems;
    expect(none.map((p) => [p.level, p.at])).toEqual([['error', 'tracks[0]']]);
    expect(none[0]?.message).toContain('shows "assets/host.mp4" in its window (0 to 3 s of the video): the clip has sound (-14 LUFS), which may be someone speaking, no record says whether it shows a person and the window says nothing of what it shows');
    expect(none[0]?.fix).toContain('popost video look proj/assets/host.mp4 --at 0,1.5,2.97 --out <dir>');
    expect(none[0]?.fix).toContain('"person": false');
    const vague = tall({ subject: { what: 'something', box: [0.4, 0.1, 0.2, 0.8] } }, undefined, SOUND).problems;
    expect(vague.map((p) => [p.level, p.at])).toEqual([['error', 'tracks[0].subject']]);
  });
  it('"person": false is an answer; "person": true holds the window to the person; a record that says no one needs nothing', () => {
    // What it is about is still held to the window, person or not: the part of the screen that matters, here in the middle.
    expect(tall({ subject: { what: 'the chart on the screen', person: false, box: [0.4, 0.1, 0.2, 0.8] } }, undefined, SOUND).problems).toEqual([]);
    const cut = tall({ subject: { what: 'the speaker', person: true, box: [0.7, 0.1, 0.25, 0.8] } }, undefined, SOUND).problems;
    expect(cut.map((p) => [p.level, p.at])).toEqual([['error', 'tracks[0].subject']]);
    expect(tall({}, [], SOUND).problems).toEqual([]);
  });
});

describe('the fill\'s record of on-camera speech', () => {
  it('marks the shots a line said on camera begins in', () => {
    const template = {
      name: 't', canvas: { width: 1080, height: 1920, fps: 30 }, frames: 90, source: { label: 'ref', measure: 'm' },
      shots: [{ frames: 30, source: 'footage' }, { frames: 30, source: 'footage' }, { frames: 30, source: 'footage' }],
      captions: { box: [0.1, 0.8, 0.8, 0.1], style: {}, line: { centre: 0.85, size: 0.04 }, beats: [{ start: 2, end: 20 }, { start: 35, end: 50, speech: 'on-camera' }, { start: 62, end: 70 }] },
    };
    const project: Project = { version: 1, canvas: template.canvas, materials: [], segments: ['shot-01', 'shot-02', 'shot-03'].map((id) => ({ id, frames: 30, base: { color: '#000' } })), tracks: [] };
    const facts = factsOf(rt, { template } as unknown as TemplatePackage, project, rt.dir);
    expect(facts.shots.map((x) => [x.segment, x.speech])).toEqual([['shot-01', undefined], ['shot-02', 'on-camera'], ['shot-03', undefined]]);
  });
});

describe('who a file shows', () => {
  it('its cast receipt, else the request list the inputs name, else the speaker of its speech', async () => {
    const dir = await projectDir('popost-cast-', { version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [], segments: [], tracks: [] });
    const a = path.join(dir, 'assets');
    await writeCastReceipt(rt, path.join(a, 'one.mp4'), ['host']);
    await writeCastReceipt(rt, path.join(a, 'empty.mp4'), []);
    await writeFile(path.join(a, 'two.mp4.speech.json'), JSON.stringify({ speaker: 'host, guest' }));
    await mkdir(path.join(dir, 'production'));
    await writeFile(path.join(dir, 'requests.json'), JSON.stringify([{ file: 'assets/three.mp4', cast: ['guest'] }, { file: 'assets/empty.mp4', cast: ['host'] }]));
    await writeFile(path.join(dir, 'production', 'inputs.json'), JSON.stringify({ shown: { requests: 'requests.json' } }));
    const cast = await castOf(rt, dir, ['assets/one.mp4', 'assets/two.mp4', 'assets/three.mp4', 'assets/empty.mp4', 'assets/none.mp4']);
    // A receipt that says no one is a record too: [] (its request list is older than the receipt).
    expect(Object.fromEntries(cast)).toEqual({ 'assets/one.mp4': ['host'], 'assets/two.mp4': ['host', 'guest'], 'assets/three.mp4': ['guest'], 'assets/empty.mp4': [] });
  });
});

describe.skipIf(!(await hasFfmpeg(rt)))('what a clip is heard to carry', () => {
  it('audible sound, or speech its facts carry; silence and no sound are nothing', async () => {
    const dir = await projectDir('popost-heard-', { version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [], segments: [], tracks: [] });
    const make = async (name: string, audio: string[]): Promise<void> => {
      await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=160x90:r=30:d=2', ...audio, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', ...(audio.length ? ['-c:a', 'aac', '-shortest'] : []), path.join(dir, 'assets', name)]);
    };
    await make('tone.mp4', ['-f', 'lavfi', '-i', 'sine=frequency=300:duration=2']);
    await make('quiet.mp4', ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono']);
    await make('mute.mp4', []);
    const facts = (hasAudio: boolean, speech?: [number, number][]) => ({ width: 160, height: 90, fps: 30, frames: 60, hasAudio, ...(speech ? { speech } : {}) });
    const heard = await heardOf(rt, dir, [
      { file: 'assets/tone.mp4', facts: facts(true) }, { file: 'assets/quiet.mp4', facts: facts(true) }, { file: 'assets/mute.mp4', facts: facts(false) },
      { file: 'assets/mute.mp4', facts: facts(false) }, { file: 'assets/said.mp4', facts: facts(true, [[0, 1]]) },
    ]);
    expect([...heard.keys()]).toEqual(['assets/tone.mp4', 'assets/said.mp4']);
    expect(heard.get('assets/tone.mp4')).toMatch(/^the clip has sound \(-?\d+(\.\d)? LUFS\), which may be someone speaking$/);
    expect(heard.get('assets/said.mp4')).toBe('its speech receipt says words are spoken in it');
  });

  it('check asks of a clip the user gave, with sound, in a window; and of a silent one in a shot the reference speaks on camera in', async () => {
    const p: Project = {
      version: 1, canvas: { width: 1080, height: 1920, fps: 30 },
      materials: [{ id: 'talk', kind: 'video', file: 'assets/talk.mp4' }, { id: 'mute', kind: 'video', file: 'assets/mute.mp4' }],
      segments: [{ id: 'shot-01', frames: 45, base: { color: '#101014' } }, { id: 'shot-02', frames: 45, base: { color: '#101014' } }],
      tracks: [
        { id: 'a', type: 'video', material: 'talk', box: [0.1, 0.1, 0.5, 0.4], fit: 'cover', during: { segment: 'shot-01' } } as Track,
        { id: 'b', type: 'video', material: 'mute', box: [0.1, 0.1, 0.5, 0.4], fit: 'cover', during: { segment: 'shot-02' } } as Track,
      ],
    };
    const dir = await projectDir('popost-voice-', p);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=640x360:r=30:d=2', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-c:a', 'aac', '-shortest', path.join(dir, 'assets', 'talk.mp4')]);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=640x360:r=30:d=2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', path.join(dir, 'assets', 'mute.mp4')]);
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(2);
    const asked = (rt.json() as { problems: Problem[] }).problems.filter((x) => x.message.includes('no record says whether it shows a person'));
    expect(asked.map((x) => x.at)).toEqual(['tracks[0]']);
    // The fill's record: the reference says a line on camera in shot 2.
    const facts = { format: 'popost-video-reference-facts', version: 1, template: { name: 't', label: 't', measure: 'm' }, canvas: p.canvas, shots: [{ index: 0, segment: 'shot-01', frames: 45, source: 'footage' }, { index: 1, segment: 'shot-02', frames: 45, source: 'footage', speech: 'on-camera' }] };
    await writeFile(path.join(dir, 'reference.facts.json'), JSON.stringify(facts));
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(2);
    const both = (rt.json() as { problems: Problem[] }).problems.filter((x) => x.message.includes('no record says whether it shows a person'));
    expect(both.map((x) => x.at)).toEqual(['tracks[0]', 'tracks[1]']);
    expect(both[1]?.message).toContain('the reference says a line on camera in this shot');
    // Answered: the first shows nobody, the second a person whole in the middle of its window.
    p.tracks[0] = { ...p.tracks[0], subject: { what: 'the chart on the screen', person: false, box: [0.35, 0.1, 0.3, 0.8] } } as Track;
    p.tracks[1] = { ...p.tracks[1], subject: { what: 'the speaker', person: true, box: [0.35, 0.1, 0.3, 0.8] } } as Track;
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(p));
    await runCli(rt, ['video', 'check', dir]);
    expect((rt.json() as { problems: Problem[] }).problems.filter((x) => x.at.startsWith('tracks['))).toEqual([]);
  }, 60_000);
});

const ready = (await hasFfmpeg(rt)) && hasChrome();

/** A dark panel over a 320x180 canvas but a rectangle 100 px wide at x = 10, 20 to 160 px down. */
const PANEL = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 320px; height: 180px; overflow: hidden; background: transparent; }
  div { position: absolute; background: #0a0a0c; }
</style></head><body>
  <div style="left:0;top:0;width:320px;height:20px"></div><div style="left:0;top:160px;width:320px;height:20px"></div>
  <div style="left:0;top:20px;width:10px;height:140px"></div><div style="left:110px;top:20px;width:210px;height:140px"></div>
</body></html>
`;

describe.skipIf(!ready)('a subject under an opening', () => {
  it('check names the opening that would hold it and frame draws it; a cast clip with none is asked for one', async () => {
    const p: Project = {
      version: 1, canvas: { width: 320, height: 180, fps: 30 },
      materials: [{ id: 'clip', kind: 'video', file: 'assets/talk.mp4' }],
      segments: [{ id: 'shot-1', frames: 30, base: { material: 'clip', overlay: { scene: 'scenes/panel.html' }, subject: { what: 'the host', person: true, box: [0.55, 0.1, 0.3, 0.85] } } }],
      tracks: [],
    };
    const dir = await projectDir('popost-subject-', p);
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=320x180:r=30:d=2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', path.join(dir, 'assets', 'talk.mp4')]);
    await mkdir(path.join(dir, 'scenes'));
    await writeFile(path.join(dir, 'scenes', 'panel.html'), PANEL);
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(2);
    const problems = (rt.json() as { problems: Problem[] }).problems;
    const cut = problems.find((x) => x.at === 'segments[0].base.subject');
    expect(cut?.level).toBe('error');
    expect(cut?.message).toContain('cuts its subject, the host, under the opening its overlay leaves: at 0.1 s it is wholly outside what is shown');
    // The subject on the canvas, [0.55, 0.1, 0.3, 0.85], with a tenth of its size round it, inside the canvas.
    expect(cut?.fix).toContain('An opening at [0.52, 0.015, 0.36, 0.985] of the canvas holds the host at every moment');
    expect(cut?.fix).toContain('or play the clip in a "video" item whose box is the opening, [0.031, 0.111, 0.313, 0.778], with "fit": "cover" and "focus": [0.7, 0.53]');
    // The subject says more than how much the opening hides: that warning is left out.
    expect(problems.some((x) => x.at === 'segments[0].base.overlay')).toBe(false);

    await mkdir(path.join(dir, 'out'));
    expect((await runCli(rt, ['video', 'frame', dir, '--item', 'shot-1', '--out', path.join(dir, 'out', 'w.jpg')])).code).toBe(0);
    expect((rt.json() as { subject?: unknown }).subject).toEqual({ what: 'the host', box: [0.55, 0.1, 0.3, 0.85] });

    // The same clip of a cast person without a subject: check asks where the person is.
    const base = p.segments[0]?.base as { subject?: Subject };
    delete base.subject;
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(p));
    await writeCastReceipt(rt, path.join(dir, 'assets', 'talk.mp4'), ['host']);
    expect((await runCli(rt, ['video', 'check', dir])).code).toBe(2);
    const asked = (rt.json() as { problems: Problem[] }).problems.find((x) => x.at === 'segments[0].base');
    expect(asked?.message).toContain('shows "assets/talk.mp4", which shows "host" of the cast, under the opening its overlay leaves');
  }, 180_000);
});
