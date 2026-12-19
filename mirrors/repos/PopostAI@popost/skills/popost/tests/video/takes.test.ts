/**
 * One take per run of shots in which the same person talks on (generate/takes.ts): which clips of a list are joined
 * and which stay apart, where a take longer than the model's longest clip is cut, which lines of its take each shot
 * plays, and that a fill plays one take on through windows in shots in a row without a frame of it skipped or shown
 * twice. The checks that hold clips to their lines and to the reference read a take over several shots as they read
 * a clip of one.
 */
import { describe, expect, it } from 'vitest';
import { createTestRuntime } from '../../src/testing/memory';
import { cli, newScene, ok } from '../image-helpers';
import { secondsOf } from '../../src/video/commands/product';
import { requestHash } from '../../src/video/generate/approved';
import { dialogueProblems, timedLines, type BeatTimes, type DialogueSpeech } from '../../src/video/generate/dialogue';
import { clipPlaces, referenceBudget } from '../../src/video/generate/reference-budget';
import { speechBudget, speechBudgetProblems } from '../../src/video/generate/speech-budget';
import { planTakes, takeProblems, usesOf, type TakeLimit } from '../../src/video/generate/takes';
import { speechPlayedTwice } from '../../src/video/project/check-speech-twice';
import { parseProject } from '../../src/video/project/schema';
import { retarget, type RetargetPlan } from '../../src/video/retarget/index';
import { itemContinueProblems } from '../../src/video/retarget/items';
import { settleProject, type SaidClip } from '../../src/video/timeline/follow';
import { resolve } from '../../src/video/timeline/resolve';
import type { Measure, Project } from '../../src/video/types';

/**
 * A 20 s reference at 30 fps in five shots of 4 s. One person says beats 0 to 5 through shots 1 to 4 (beat 1 across
 * the first cut, nothing begins in shot 3 after beat 3 runs into it), and beat 6 in shot 5 after 2.2 s of silence.
 */
const times: BeatTimes = {
  fps: 30, shots: [0, 120, 240, 360, 480], kinds: false, frames: 600,
  beats: [{ start: 6, end: 96 }, { start: 102, end: 180 }, { start: 186, end: 234 }, { start: 240, end: 372 }, { start: 381, end: 420 }, { start: 426, end: 474 }, { start: 540, end: 594 }],
};
const TEXTS = ['This is the first thing I say,', 'and it runs across the cut.', 'A second sentence here.', 'Then a long one that runs on through a whole shot and into the next,', 'which ends here.', 'One more.', 'And goodbye.'];
const speech = (beats: number[], speaker = 'host'): DialogueSpeech => ({ mode: 'native', language: 'en-US', lines: beats.map((beat) => ({ speaker, text: TEXTS[beat] as string, beat })) });
const clip = (n: number, seconds: number, beats: number[], more: Record<string, unknown> = {}) => ({ file: 'assets/host-0' + n + '.mp4', prompt: 'The host at a desk, medium shot, shot ' + n + '.', seconds, cast: ['host'], speech: speech(beats), sitting: { id: 'desk' }, ...more });
const perShot = () => [clip(1, 5, [0, 1]), clip(2, 5, [2]), clip(3, 6, [3]), clip(4, 5, [4, 5]), clip(5, 5, [6])];
const limit = (seconds: number, from: TakeLimit['from'] = 'model'): TakeLimit => ({ seconds, from });

describe('the takes of a list', () => {
  it('joins the clips of shots in which the same person talks on in the same sitting, and ends the run at a silence', () => {
    const list = perShot();
    const plan = planTakes(list, { times, limit: limit(30) });
    expect(plan.changed).toBe(true);
    // Shots 1 to 4 are one take of every line in order, sized by the lines: to the end of beat 5 (15.8 s) and a tail.
    expect(plan.takes).toEqual([
      { file: 'assets/host-01.mp4', of: ['assets/host-01.mp4', 'assets/host-02.mp4', 'assets/host-03.mp4', 'assets/host-04.mp4'], shots: [1, 4], beats: [0, 5], lines: 6, seconds: 17 },
      { file: 'assets/host-05.mp4', of: ['assets/host-05.mp4'], shots: [5, 5], beats: [6, 6], lines: 1, seconds: 5 },
    ]);
    expect(plan.apart).toEqual([{ before: 'assets/host-04.mp4', after: 'assets/host-05.mp4', why: 'the reference is silent for 2.2 s between them' }]);
    expect([plan.before, plan.after]).toEqual([26, 22]);
    const [take, last] = plan.requests as ReturnType<typeof clip>[];
    expect(plan.requests).toHaveLength(2);
    expect(take).toMatchObject({ file: 'assets/host-01.mp4', seconds: 17, prompt: list[0]?.prompt, sitting: { id: 'desk' }, speech: { lines: [0, 1, 2, 3, 4, 5].map((beat) => ({ speaker: 'host', text: TEXTS[beat], beat })) } });
    // The clip that stays as it was is the same object: nothing about its request changed.
    expect(last).toBe(list[4]);
  });

  it('leaves a list that is in takes already exactly as it was', () => {
    const list = [clip(1, 17, [0, 1, 2, 3, 4, 5]), clip(5, 5, [6])];
    const plan = planTakes(list, { times, limit: limit(30) });
    expect([plan.changed, plan.requests]).toEqual([false, list]);
    expect(plan.requests).toBe(list);
    expect(takeProblems(list, { times, limit: limit(30) })).toEqual([]);
  });

  it('ends a run at another person, another sitting, a beat that is not theirs, and a clip that is a call of its own', () => {
    const why = (list: unknown[], settled?: Set<string>) => planTakes(list, { times, limit: limit(30), ...(settled ? { settled } : {}) }).apart.map((a) => a.why);
    const other = { ...clip(2, 5, [2]), cast: ['guest'], speech: speech([2], 'guest') };
    expect(why([clip(1, 5, [0, 1]), other, clip(3, 6, [3])])).toEqual(['another person speaks', 'another person speaks']);
    expect(why([clip(1, 5, [0, 1]), clip(2, 5, [2], { sitting: { id: 'street' } })])).toEqual(['another sitting (place, outfit or light)']);
    expect(why([clip(1, 5, [0, 1]), clip(2, 5, [2], { sitting: { apart: 'filmed another day' } })])).toEqual(['assets/host-02.mp4 shares no sitting ("apart")']);
    // Beat 2 is a narrator's, or another clip's: the person did not talk on.
    expect(why([clip(1, 5, [0, 1]), clip(3, 6, [3])])).toEqual(['beat 2 between them is not theirs']);
    expect(why([clip(1, 5, [0, 1]), clip(2, 5, [2], { firstFrame: 'assets/a.png' })])).toEqual(['assets/host-02.mp4 is a call of its own: it is made from a frame']);
    // A clip that is made or agreed already is never rewritten, and its neighbours do not join through it.
    const made = planTakes(perShot(), { times, limit: limit(30), settled: new Set(['assets/host-02.mp4']) });
    expect(made.takes.map((t) => t.of.length)).toEqual([1, 1, 2, 1]);
    expect(made.apart[0]?.why).toBe('assets/host-02.mp4 is a call of its own: it is made or agreed already');
    expect(planTakes(perShot(), { times, limit: limit(30), settled: new Set(perShot().map((r) => r.file)) }).changed).toBe(false);
  });

  it('keeps a clip apart that says why ("ownTake"), and the reason is no part of what the clip is', () => {
    const list = perShot().map((r) => ({ ...r, ownTake: 'each shot is another outfit' }));
    const plan = planTakes(list, { times, limit: limit(30) });
    expect([plan.changed, plan.requests]).toEqual([false, list]);
    expect(plan.apart[0]?.why).toContain('"ownTake": "each shot is another outfit"');
    expect(takeProblems(list, { times, limit: limit(30) })).toEqual([]);
    const rt = createTestRuntime();
    expect(requestHash(rt, list[0] as never)).toBe(requestHash(rt, perShot()[0] as never));
  });

  it('tells a list that orders the clips apart, as an error once the model\'s longest clip is known', () => {
    const found = takeProblems(perShot(), { times, limit: limit(30) });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ level: 'error', message: expect.stringContaining('4 speaking clips are ordered apart') });
    expect(found[0]?.message).toContain('shots 1 to 4 (4 clips, 17 s as one)');
    expect(found[0]?.message).toContain('orders 26 s of speaking clips; in takes it is 22 s');
    expect(found[0]?.fix).toContain('popost video takes');
    expect(found[0]?.fix).toContain('"ownTake"');
    expect(takeProblems(perShot(), { times })[0]?.level).toBe('warning');
    expect(takeProblems(perShot(), {})).toEqual([]);
  });
});

describe('a take longer than the model\'s longest clip', () => {
  it('is cut between sentences, where the reference cuts or pauses, never inside a sentence or a line', () => {
    const plan = planTakes(perShot(), { times, limit: limit(10) });
    // 10 s reach to the end of beat 2 (7.8 s); beat 1 ends a sentence too, but beat 2 ends at the reference's cut and is later.
    expect(plan.takes.map((t) => [t.file, t.beats, t.seconds, t.cut])).toEqual([
      ['assets/host-01.mp4', [0, 2], 9, 'shot'],
      ['assets/host-03.mp4', [3, 5], 9, undefined],
      ['assets/host-05.mp4', [6, 6], 5, undefined],
    ]);
    expect(plan.takes.every((t) => t.seconds <= 10)).toBe(true);
    // Beat 3 ends with a comma: with 5 s the run is not cut there while a sentence ends in reach.
    const short = planTakes([clip(1, 17, [0, 1, 2, 3, 4, 5])], { times, limit: limit(7) });
    expect(short.takes.map((t) => [t.file, t.beats, t.cut])).toEqual([
      ['assets/host-01.mp4', [0, 1], 'sentence'], ['assets/host-01-2.mp4', [2, 2], 'shot'], ['assets/host-01-3.mp4', [3, 4], 'sentence'], ['assets/host-01-4.mp4', [5, 5], undefined],
    ]);
    expect(short.requests.map((r) => (r as { speech: DialogueSpeech }).speech.lines.map((l) => l.beat))).toEqual([[0, 1], [2], [3, 4], [5]]);
  });

  it('starts a part with its first line when that line begins well into its shot, and sizes it from there', () => {
    const short = planTakes([clip(1, 17, [0, 1, 2, 3, 4, 5])], { times, limit: limit(7) });
    const second = (short.requests[1] as { speech: DialogueSpeech; seconds: number });
    // Beat 2 begins 2.2 s into shot 2: the clip starts 0.3 s before it, not with the shot.
    expect(second.speech.start).toBe('line');
    expect(timedLines(second.speech, times)[0]).toMatchObject({ at: 0.3, to: 1.9 });
    expect(second.seconds).toBe(speechBudget(second.speech, { times })?.needs);
    expect(dialogueProblems(second.speech, { at: '[1]', cast: ['host'], seconds: second.seconds, times })).toEqual([]);
    // A part that starts with its shot keeps the shot's start.
    expect((short.requests[2] as { speech: DialogueSpeech }).speech.start).toBeUndefined();
    expect(dialogueProblems({ ...second.speech, start: 'shot' as never }, { at: '[1]', cast: ['host'], seconds: 5, times })[0]).toMatchObject({ at: '[1].speech.start' });
  });

  it('says so when a line alone is longer than the longest clip, and cuts at a line when no sentence ends in reach', () => {
    const plan = planTakes([clip(1, 17, [0, 1, 2, 3, 4, 5])], { times, limit: limit(3) });
    expect(plan.problems[0]).toMatchObject({ level: 'warning', message: expect.stringContaining('more than the model\'s longest clip (3 s)') });
    expect(plan.takes.flatMap((t) => (t.cut === 'line' ? [t.beats] : []))).toEqual([[0, 0], [3, 3]]);
  });
});

describe('how the shots of a run play their take', () => {
  it('gives each shot the lines the reference says in it, and lets the take run on through a shot no line is said in', () => {
    // Beat 1 is mostly said in shot 2; beat 3 fills shot 3 and ends in shot 4.
    expect(usesOf('assets/host-01.mp4', speech([0, 1, 2, 3, 4, 5]).lines, times)).toEqual([
      { shot: 1, file: 'assets/host-01.mp4', from: 1, until: 1 },
      { shot: 2, file: 'assets/host-01.mp4', from: 2, until: 3 },
      { shot: 3, file: 'assets/host-01.mp4', from: 4, until: 4 },
      { shot: 4, file: 'assets/host-01.mp4', from: 5, until: 6 },
    ]);
    const gap: BeatTimes = { ...times, beats: [{ start: 6, end: 110 }, { start: 250, end: 350 }] };
    expect(usesOf('a.mp4', [{ speaker: 'host', text: 'One.', beat: 0 }, { speaker: 'host', text: 'Two.', beat: 1 }], gap)).toEqual([{ shot: 1, file: 'a.mp4', from: 1, until: 1 }, { shot: 2, file: 'a.mp4', on: true }, { shot: 3, file: 'a.mp4', from: 2, until: 2 }]);
  });

  /** Four shots of 2 s at 30 fps; a 7 s take at 24 fps says line 1 in shot 1, line 2 in shot 2 and line 3 in shot 4. */
  const still = { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 };
  const shot = (index: number, start: number, end: number) => ({ index, start, end, camera: still, background: '#203040', palette: [{ hex: '#203040', share: 0.5 }], events: [] });
  const cut = (frame: number) => ({ frame, kind: 'cut' as const, start: frame - 1, end: frame, confidence: 1 });
  const measure: Measure = {
    version: 1, source: { width: 720, height: 1280, fps: 30, frames: 240, duration: 8, hasAudio: true },
    boundaries: [cut(60), cut(120), cut(180)], shots: [shot(0, 0, 60), shot(1, 60, 120), shot(2, 120, 180), shot(3, 180, 240)],
    rhythm: { step: 3, change: [] }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
  };
  const beats = [{ start: 3, end: 54 }, { start: 63, end: 114 }, { start: 186, end: 234 }];
  const TAKE = 'assets/take.mp4';
  const heard = [[0.2, 1.7], [2.0, 3.6], [5.8, 6.7]] as const;
  const said: SaidClip = { lines: heard.map(([at, to], beat) => ({ at, to, beat })), asked: heard.map(([at, to], beat) => ({ at, to, beat })), words: heard.map(([start, end], i) => ({ text: 'w' + i, start, end })), basis: 'measured' };
  const win = (more: Record<string, unknown> = {}) => ({ video: TAKE, box: [0.6, 0.1, 0.3, 0.4] as [number, number, number, number], ...more });
  const fill = (plan: RetargetPlan) => retarget({ measure, beats, plan, footage: { [TAKE]: { fps: 24, frames: 168 } }, clipSpeech: { [TAKE]: { spans: heard.map(([a, b]) => [a, b] as const), heard: true, beats: { 0: { at: 0.2, to: 1.7 }, 1: { at: 2, to: 3.6 }, 2: { at: 5.8, to: 6.7 } } } }, said: { [TAKE]: said } });
  const info = { width: 72, height: 128, fps: 24, frames: 168, hasAudio: true };
  const settle = (project: Project) => {
    const id = project.materials.find((m) => m.file === TAKE)?.id as string;
    return { id, ...settleProject(project, { footage: { [id]: info }, said: { [id]: said } }) };
  };

  it('plays one take on through windows in shots in a row: no frame of it skipped or shown twice at a cut', () => {
    // Shot 3 shows something else and only hears the take ("show": false); shot 4 has the window in another place.
    const r = fill({ shots: [{ scene: 'scenes/a.html', items: [win()] }, { scene: 'scenes/b.html', items: [win()] }, { color: '#101014', items: [win({ show: false })] }, { scene: 'scenes/d.html', items: [win({ box: [0.1, 0.5, 0.2, 0.3] })] }], captions: ['one', 'two', 'three'] });
    expect(r.problems.filter((p) => p.level === 'error')).toEqual([]);
    expect(r.project?.segments.map((s) => [s.frames, s.follow])).toEqual([
      [undefined, { clip: 'shot-01-video-1', until: 1 }], [undefined, { clip: 'shot-02-video-1', until: 2 }], [60, undefined], [undefined, { clip: 'shot-04-video-1' }],
    ]);
    const tracks = (r.project?.tracks ?? []).filter((t) => t.type === 'video');
    expect(tracks.map((t) => [t.type === 'video' && t.continues, t.type === 'video' && t.in, t.opacity])).toEqual([[undefined, undefined, undefined], [true, undefined, undefined], [true, undefined, 0], [true, undefined, undefined]]);
    const s = settle(r.project as Project);
    expect(s.problems).toEqual([]);
    // Shot 1: to line 1's end (1.7 s) and 0.2 s of air, 57 frames = 45.6 frames of the take; each next window starts on
    // the frame the one before stopped at, and the last lasts to the take's last word and its air.
    const lengths = s.project.segments.map((x) => x.frames as number);
    const ins = s.project.tracks.flatMap((t) => (t.type === 'video' ? [t.in ?? 0] : []));
    expect(lengths).toEqual(r.lengths);
    expect(ins[0]).toBe(0);
    lengths.slice(0, 3).forEach((n, k) => expect(ins[k + 1]).toBe((ins[k] as number) + Math.round((n * 24) / 30)));
    expect(s.project.tracks.every((t) => t.type !== 'video' || t.continues === undefined)).toBe(true);
    // Every word is played once: the uses lie back to back on the take.
    const facts = { [s.id]: { ...info, speech: heard.map(([a, b]) => [a, b] as [number, number]), speechBasis: 'measured' as const } };
    expect(speechPlayedTwice(resolve(s.project, facts), s.project, facts)).toEqual([]);
    expect(((lengths.reduce((n, x) => n + x, 0) / 30)).toFixed(1)).toBe('6.9');
  });

  it('starts a use at its line after a break, and refuses an item that plays on a clip the shot before does not play', () => {
    const r = fill({ shots: [{ scene: 'scenes/a.html', items: [win()] }, { scene: 'scenes/b.html', items: [win()] }, { color: '#101014' }, { scene: 'scenes/d.html', items: [win()] }], captions: ['one', 'two', 'three'] });
    expect(r.project?.segments.map((s) => s.follow)).toEqual([{ clip: 'shot-01-video-1', until: 1 }, { clip: 'shot-02-video-1', until: 2 }, undefined, { clip: 'shot-04-video-1', from: 3 }]);
    expect(itemContinueProblems([{ scene: 'a.html', items: [win({ in: 'continue' })] }, { color: '#000' }, { scene: 'b.html', items: [win({ in: 'continue' })] }]).map((p) => p.at)).toEqual(['shots[0].items[0].in', 'shots[2].items[0].in']);
    expect(itemContinueProblems([{ footage: TAKE }, { scene: 'b.html', items: [win({ in: 'continue' })] }])).toEqual([]);
  });

  it('agrees with a window that runs on through segments: both keep one take playing, and one plays on after the other', () => {
    // One window through a and b ("through"), then a window of its own in c that plays the take on ("continues").
    const p = parseProject({ version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'take', kind: 'video', file: TAKE }],
      segments: [{ id: 'a', follow: { clip: 'w', until: 1 }, base: { color: '#101014' } }, { id: 'b', follow: { clip: 'w', until: 2 }, base: { color: '#202024' } }, { id: 'c', follow: { clip: 'w2' }, base: { color: '#303034' } }],
      tracks: [{ id: 'w', type: 'video', material: 'take', box: [0, 0, 0.5, 0.5], during: { segment: 'a', through: 'b' } }, { id: 'w2', type: 'video', material: 'take', box: [0.5, 0, 0.5, 0.5], continues: true, during: { segment: 'c' } }] }).project as Project;
    const r = settleProject(p, { footage: { take: info }, said: { take: said } });
    expect(r.problems).toEqual([]);
    const [a, b, c] = r.project.segments.map((x) => x.frames as number);
    // a: line 1 to 1.7 s and the air (57); b: on to line 2's end, 3.6 s, and the air (114 - 57); c starts on the frame b stopped at.
    expect([a, b]).toEqual([57, 57]);
    expect(r.project.tracks.map((t) => (t.type === 'video' ? t.in : undefined))).toEqual([undefined, Math.round((114 * 24) / 30)]);
    expect(Math.round(((a as number) + (b as number) + (c as number)) / 3)).toBe(69);
    const facts = { take: { ...info, speech: heard.map(([x, y]) => [x, y] as [number, number]), speechBasis: 'measured' as const } };
    expect(speechPlayedTwice(resolve(r.project, facts), r.project, facts)).toEqual([]);
  });

  it('plays a window on after a segment that showed the take as its footage, and says when nothing came before', () => {
    const project = (tracks: unknown[]): Project => parseProject({ version: 1, canvas: { width: 64, height: 36, fps: 30 }, materials: [{ id: 'take', kind: 'video', file: TAKE }], segments: [{ id: 'a', frames: 30, base: { material: 'take', in: 12 } }, { id: 'b', frames: 30, base: { color: '#101014' } }, { id: 'c', frames: 30, base: { color: '#101014' } }], tracks }).project as Project;
    const on = (segment: string) => ({ id: 'w-' + segment, type: 'video', material: 'take', box: [0, 0, 0.5, 0.5], continues: true, during: { segment } });
    const good = settleProject(project([on('b'), on('c')]), { footage: { take: info }, said: { take: said } });
    expect([good.problems, good.project.tracks.map((t) => (t.type === 'video' ? t.in : undefined))]).toEqual([[], [36, 60]]);
    const bad = settleProject(project([on('c')]), { footage: { take: info }, said: { take: said } });
    expect(bad.problems[0]).toMatchObject({ level: 'error', at: 'tracks.w-c.continues' });
  });
});

describe('the checks on a take over several shots', () => {
  const take = planTakes(perShot(), { times, limit: limit(30) }).requests[0] as ReturnType<typeof clip>;

  it('sizes it by its lines and holds it to them: the seconds the planner writes pass, more are refused', () => {
    expect(speechBudget(take.speech, { times })).toMatchObject({ needs: 17, slotsEnd: 15.8 });
    expect(speechBudgetProblems(take, { at: '[0]', times })).toEqual([]);
    expect(speechBudgetProblems({ ...take, seconds: 24 }, { at: '[0]', times })[0]).toMatchObject({ level: 'error', at: '[0].seconds' });
    expect(dialogueProblems(take.speech, { at: '[0]', cast: ['host'], seconds: take.seconds, times })).toEqual([]);
  });

  it('gives it the reference\'s time of all its shots, where one clip a shot loses seconds to every lead, tail and rounding', () => {
    const place = (list: unknown[]) => clipPlaces((list as { file: string; seconds: number; speech: DialogueSpeech }[]).map((r) => ({ ...r, made: false })), times);
    // From shot 1 to the end of the shot its last line ends in (shot 4, 16 s): the take's share of the reference.
    expect(place([take, clip(5, 5, [6])])[0]).toMatchObject({ file: 'assets/host-01.mp4', shot: 1, given: 16, seconds: 17, late: [] });
    const apart = referenceBudget(perShot(), { times }), joined = referenceBudget([take, clip(5, 5, [6])], { times });
    expect([apart.ordered, joined.ordered, joined.reference]).toEqual([26, 22, 20]);
    expect(joined.problems.filter((p) => p.level === 'error')).toEqual([]);
  });
});

describe('the takes through the command line', () => {
  const template = {
    format: 'popost-video-template', version: 1, name: 't', source: { label: 't', measure: 'sha256:0' }, canvas: { width: 720, height: 1280, fps: 30 }, frames: 600,
    shots: [0, 1, 2, 3, 4].map(() => ({ frames: 120, source: 'footage', note: '' })),
    captions: { box: [0.1, 0.8, 0.8, 0.1], style: {}, line: { centre: 0.85, size: 0.05 }, beats: times.beats, script: 'latin' },
  };
  const slots = { format: 'popost-video-template-slots', version: 1, shots: template.shots.map(() => ({})), captions: [], voice: {} };
  const scene = async (model?: unknown) => {
    const s = await newScene({ files: { '/work/t/template.json': JSON.stringify(template), '/work/t/slots.json': JSON.stringify(slots), '/work/requests.json': JSON.stringify(perShot()), '/work/p/cast.json': '{}' } });
    if (model) s.stub.set('GET', '/videos/models', () => ok({ models: [model], default: 'm1' }));
    return s;
  };

  it('reads the clip lengths of a model\'s entry: a range or the list of lengths it makes', () => {
    expect(secondsOf({ min: 4, max: 15 })).toEqual({ seconds: { least: 4, longest: 15 } });
    expect(secondsOf([10, 5, 15])).toEqual({ seconds: { least: 5, longest: 15 } });
    expect([secondsOf(undefined), secondsOf('15'), secondsOf([])]).toEqual([{}, {}, {}]);
  });

  it('popost video takes prints the takes and writes the list, with the model\'s longest clip from the model list', async () => {
    const { rt } = await scene({ id: 'm1', seconds: { min: 4, max: 10 } });
    const env = { ...rt.env, POPOST_GEN_CMD: 'popost video generate' };
    const r = await cli({ ...rt, env }, 'video', 'takes', '/work/requests.json', '--template', '/work/t', '--out', '/work/p', '--write', '/work/takes.json');
    expect(r.code).toBe(0);
    expect(r.data).toMatchObject({ ok: true, changed: true, limit: { seconds: 10, least: 4, from: 'model' }, clips: { before: 5, takes: 3 }, seconds: { before: 26, reference: 20 } });
    expect((r.data.takes as { beats: number[] }[]).map((t) => t.beats)).toEqual([[0, 2], [3, 5], [6, 6]]);
    expect((JSON.parse(await rt.fs.readText('/work/takes.json')) as unknown[]).length).toBe(3);
    // The caller's number wins; without either, the bound of a list, and the answer says so.
    const asked = await cli(rt, 'video', 'takes', '/work/requests.json', '--template', '/work/t', '--max-seconds', '30');
    expect(asked.data).toMatchObject({ limit: { seconds: 30, from: 'asked' }, clips: { before: 5, takes: 2 } });
    const none = await cli(rt, 'video', 'takes', '/work/requests.json', '--template', '/work/t');
    expect(none.data).toMatchObject({ limit: { seconds: 30, from: 'list' } });
    expect(String(none.data.next)).toContain('--max-seconds');
  });

  it('materials refuses a list that orders the clips apart once the model\'s longest clip is read, and only warns without it', async () => {
    const { rt, stub } = await scene({ id: 'm1', seconds: { min: 4, max: 30 } });
    const env = { ...rt.env, POPOST_GEN_CMD: 'popost video generate' };
    const args = ['video', 'materials', '/work/requests.json', '--out', '/work/p', '--template', '/work/t'];
    const apart = (data: Record<string, unknown>) => (data.problems as { level: string; at: string; message: string }[]).filter((p) => p.message.includes('ordered apart'));
    const checked = await cli({ ...rt, env }, ...args, '--check');
    expect(checked.code).toBe(2);
    expect(apart(checked.data)).toMatchObject([{ level: 'error', at: 'speech' }]);
    // The paid run stops before anything is sent or priced.
    const run = await cli({ ...rt, env }, ...args, '--confirm', '--max-credits', '500');
    expect([run.code, run.data.ok, apart(run.data).length]).toEqual([2, false, 1]);
    expect(stub.requests.filter((q) => q.method === 'POST')).toEqual([]);
    // No model list (a generator of the user's own): the finding is a warning.
    const own = await cli(rt, ...args, '--check');
    expect(apart(own.data)).toMatchObject([{ level: 'warning' }]);
  });
});
