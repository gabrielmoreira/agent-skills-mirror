/**
 * The books of a strict replication kept by the CLI (replication/books.ts, replication/review.ts): an evidence entry
 * made from a file and put where it belongs, and the review of a final video bound to its bytes and frames, with the
 * verdicts given after looking, in a call of their own.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli, type TestRuntime } from '../../src/testing/memory';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import type { ReplicationContract, ReplicationEvidence, ReplicationReview } from '../../src/video/replication/contract';
import { readReplication } from '../../src/video/replication/io';
import { buildReview, joinFrames, matchingReviewClock, timelineJoins, spanFrames, spreadFrames, withVerdicts } from '../../src/video/replication/review';
import { fillPackage } from '../../src/video/template/fill';
import { loadTemplate, saveTemplate } from '../../src/video/template/save';
import type { Measure } from '../../src/video/types';

const sourceBytes = new TextEncoder().encode('synthetic reference bytes');
const sourceHash = sha256(sourceBytes);
const sourceEvidence = (): ReplicationEvidence => ({ kind: 'observed', detail: 'Inspected the reference.', file: 'source.mp4', sha256: sourceHash, media: 'video' });
const contract = (): ReplicationContract => ({
  format: 'popost-video-replication', version: 1, source: { fingerprint: sourceHash, fps: 30, frames: 60 },
  audio: { sourceSpeech: 'absent', sourceRoles: [], narration: 'forbid', music: 'none', evidence: [sourceEvidence()] },
  visual: { medium: 'designed graphics', style: ['Flat colour fields'], evidence: [sourceEvidence()] },
  inventory: { status: 'complete', evidence: [sourceEvidence()] },
  events: [{ id: 'heading', kind: 'typing', mechanism: 'characters', objects: ['heading'], span: [0, 30], description: 'The heading is typed letter by letter.', evidence: [sourceEvidence()] }],
});
const bind = async (rt: { fs: TestRuntime['fs'] }, dir: string, c = contract()) => {
  await rt.fs.writeFile(dir + '/source.mp4', sourceBytes);
  await rt.fs.writeFile(dir + '/replication.json', JSON.stringify(c));
};

it('samples both sides of every cut and samples inside a mixed transition', () => {
  const transition = {
    kind: 'dissolve', a: 55, frames: 10, boundary: 60, direction: 'left',
    mode: 'reveal', via: 'black', ease: 'linear',
  } as const;
  const segments = [{ start: 0, end: 30 }, { start: 30, end: 60 }, { start: 60, end: 100, transition }];
  expect(joinFrames(segments, 30)).toEqual([
    { at: 30, frames: [22, 29, 30, 37] },
    { at: 60, frames: [47, 54, 59, 65, 72] },
  ]);
});

describe('replication evidence', () => {
  it('copies an outside file in, hashes it, puts it where it belongs and replaces a stale entry of the same file', async () => {
    const rt = createTestRuntime(); await bind(rt, '/work/ref');
    await rt.fs.writeFile('/elsewhere/shots.jpg', 'a sheet of the reference shots');
    const add = () => runCli(rt, ['video', 'replication', 'evidence', '/work/ref', '--file', '/elsewhere/shots.jpg', '--detail', 'Flat colour fields in every shot.', '--add', 'visual']);
    expect((await add()).code).toBe(0);
    const first = rt.json() as { evidence: ReplicationEvidence; copied: string; left: unknown[] };
    const hash = sha256(new TextEncoder().encode('a sheet of the reference shots'));
    expect(first.evidence).toEqual({ kind: 'observed', detail: 'Flat colour fields in every shot.', file: 'replication-evidence/' + hash + '.jpg', sha256: hash, media: 'frame' });
    expect(first.copied).toBe('replication-evidence/' + hash + '.jpg');
    expect(first.left).toEqual([]);
    const read = await readReplication(rt, '/work/ref');
    expect(read.problems).toEqual([]);
    expect(read.contract?.visual.evidence).toContainEqual(first.evidence);
    // A file inside keeps its place; after it changed, its new entry replaces the stale one.
    await rt.fs.writeFile('/work/ref/frames/f12.png', 'frame twelve');
    const inside = () => runCli(rt, ['video', 'replication', 'evidence', '/work/ref', '--file', '/work/ref/frames/f12.png', '--detail', 'The first letter.', '--add', 'event:heading']);
    expect((await inside()).code).toBe(0);
    await rt.fs.writeFile('/work/ref/frames/f12.png', 'frame twelve, taken again');
    expect((await inside()).code).toBe(0);
    const heading = (await readReplication(rt, '/work/ref')).contract?.events[0]?.evidence ?? [];
    expect(heading.filter((e) => e.file === 'frames/f12.png')).toEqual([{ kind: 'observed', detail: 'The first letter.', file: 'frames/f12.png', sha256: sha256(new TextEncoder().encode('frame twelve, taken again')), media: 'frame' }]);
  });

  it('binds the bound reference by itself: --source for a place, --events for every event with a span', async () => {
    const rt = createTestRuntime();
    const c = contract();
    const heading = c.events[0] as ReplicationContract['events'][number];
    await bind(rt, '/work/ref', { ...c, visual: { ...c.visual, evidence: [] }, inventory: { status: 'complete', evidence: [] }, events: [
      { ...heading, evidence: [] },
      { id: 'zoom', kind: 'camera', objects: ['stage'], span: [30, 45], description: 'The camera pushes in.', evidence: [] },
      { id: 'pop', kind: 'action', objects: ['badge'], span: [45, 60], description: 'A badge pops.', evidence: [sourceEvidence()] },
    ] } as ReplicationContract);
    expect((await runCli(rt, ['video', 'replication', 'evidence', '/work/ref', '--source', '--at', '0,2', '--detail', 'Flat colour fields throughout.', '--add', 'visual'])).code).toBe(0);
    const one = rt.json() as { evidence: ReplicationEvidence; left: { at: string; fix: string }[] };
    expect(one.evidence).toEqual({ kind: 'observed', detail: 'Flat colour fields throughout.', file: 'source.mp4', sha256: sourceHash, media: 'video', at: [0, 2] });
    expect(one.left.map((p) => p.at)).toEqual(['replication.inventory', 'replication.events.heading.evidence', 'replication.events.zoom.evidence']);
    expect(one.left[1]?.fix).toContain('replication evidence <dir> --events');
    expect((await runCli(rt, ['video', 'replication', 'evidence', '/work/ref', '--events'])).code).toBe(0);
    // An event that has evidence keeps it.
    const bound = rt.json() as { bound: string[]; skipped?: unknown; left: { at: string }[] };
    expect([bound.bound, bound.skipped]).toEqual([['heading', 'zoom'], undefined]);
    expect(bound.left.map((p) => p.at)).toEqual(['replication.inventory']);
    const events = (await readReplication(rt, '/work/ref')).contract?.events ?? [];
    expect(events[1]?.evidence).toEqual([{ kind: 'observed', detail: 'The camera pushes in.', file: 'source.mp4', sha256: sourceHash, media: 'video', at: [1, 1.5] }]);
    // Bound once: a second run leaves the entries as they are.
    const written = await rt.fs.readText('/work/ref/replication.json');
    expect((await runCli(rt, ['video', 'replication', 'evidence', '/work/ref', '--events'])).code).toBe(0);
    expect([(rt.json() as { bound: string[] }).bound, await rt.fs.readText('/work/ref/replication.json')]).toEqual([[], written]);
  });

  it('asks for one source of the evidence, and finds no bound reference whose bytes changed', async () => {
    const rt = createTestRuntime(); await bind(rt, '/work/ref');
    const before = await rt.fs.readText('/work/ref/replication.json');
    const run = async (...more: string[]) => { const r = await runCli(rt, ['video', 'replication', 'evidence', '/work/ref', ...more]); return [r.code, r.stderr + r.stdout]; };
    expect(await run('--file', '/work/ref/source.mp4', '--source', '--detail', 'x')).toEqual([2, expect.stringContaining('Give one of --file <file>, --source')]);
    expect(await run('--events', '--detail', 'x')).toEqual([2, expect.stringContaining('--events takes each event')]);
    expect(await run('--source', '--at', '0,1')).toEqual([2, expect.stringContaining('--detail is needed')]);
    await rt.fs.writeFile('/work/ref/source.mp4', 'other bytes');
    expect(await run('--source', '--at', '0,1', '--detail', 'x', '--add', 'visual')).toEqual([2, expect.stringContaining('There is no copy of the bound reference')]);
    expect(await rt.fs.readText('/work/ref/replication.json')).toBe(before);
  });

  it('says what is wrong with the place, the frame or the file, and writes nothing then', async () => {
    const rt = createTestRuntime(); await bind(rt, '/work/ref');
    await rt.fs.writeFile('/work/ref/sheet.jpg', 'a sheet');
    const before = await rt.fs.readText('/work/ref/replication.json');
    const run = async (...more: string[]) => { const r = await runCli(rt, ['video', 'replication', 'evidence', '/work/ref', '--detail', 'x', ...more]); return [r.code, String(rt.json().error)] as const; };
    expect(await run('--file', '/work/ref/sheet.jpg', '--add', 'event:zoom')).toEqual([2, expect.stringContaining('There is no event "zoom" in replication.json (its events: heading).')]);
    expect(await run('--file', '/work/ref/sheet.jpg', '--add', 'lighting')).toEqual([2, expect.stringContaining('the places are audio, visual')]);
    expect(await run('--file', '/work/ref/sheet.jpg', '--frame', '3')).toEqual([2, expect.stringContaining('A picture is its own frame')]);
    expect(await run('--file', '/work/ref/sheet.jpg', '--add', 'review:audio')).toEqual([2, expect.stringContaining('Run popost video replication review first.')]);
    expect(await run('--file', '/work/ref/gone.jpg')).toEqual([2, expect.stringContaining('There is no file at')]);
    expect(await rt.fs.readText('/work/ref/replication.json')).toBe(before);
  });
});

describe('the frames a review binds', () => {
  it('takes the lead-in, middle and resolved frame of a span, two at least, inside the video', () => {
    expect(spanFrames([0, 30], 60)).toEqual([0, 14, 29]);
    expect(spanFrames([10, 11], 60)).toEqual([9, 10]);
    expect(spanFrames([50, 80], 60)).toEqual([50, 54, 59]);
    expect(spreadFrames(60, 6)).toEqual([5, 15, 25, 35, 45, 55]);
  });
});

const disk = await createDiskRuntime();
afterAll(async () => { await disk.cleanup(); });

describe.skipIf(!(await hasFfmpeg(disk)))('replication review', () => {
  const measure: Measure = {
    version: 1, source: { width: 320, height: 180, fps: 30, frames: 60, duration: 2, hasAudio: false },
    boundaries: [], shots: [{ index: 0, start: 0, end: 60, camera: { kind: 'static', zoomPerS: 0, panPerS: [0, 0], confidence: 1 }, background: '#202020', palette: [{ hex: '#202020', share: 1 }], events: [] }],
    rhythm: { step: 3, change: Array(20).fill(0) as number[] }, signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
  };
  const render = (file: string, colour: string) => runFfmpegOk(disk, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=' + colour + ':s=320x180:r=30:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', file]);

  /** A filled project with a strict contract, its plan and its (silent) audio inventory; returns the plan's segment. */
  const strict = async (name: string): Promise<{ dir: string; segment: string }> => {
    const tpl = disk.dir + '/template-' + name, dir = disk.dir + '/' + name;
    await saveTemplate(disk, { measure, name: 'Synthetic', outDir: tpl, text: { step: 3, sampled: 20, cues: [{ text: 'Hello', start: 0, end: 60, role: 'caption', box: [0.1, 0.8, 0.8, 0.1], size: 0.05, samples: 10, confidence: 1 }] } });
    const filled = await fillPackage(disk, await loadTemplate(disk, tpl), { outDir: dir, fill: { shots: [{ color: '#101040' }], captions: ['Hello'] } });
    const c = contract(); await bind(disk, dir, c);
    const segment = filled.project!.segments[0]!.id;
    await disk.fs.writeFile(dir + '/replication.plan.json', JSON.stringify({ version: 1, visual: { ...c.visual, evidence: [] }, events: [{ id: 'heading', segment, span: [0, 30], mechanism: 'characters', method: 'deterministic typing', evidence: [] }] }));
    await disk.fs.writeFile(dir + '/replication.audio.json', JSON.stringify({ version: 1, items: [] }));
    return { dir, segment };
  };

  it('preflight says in one call what the project, the plan, the audio inventory and the contract still lack', async () => {
    const { dir } = await strict('preflight');
    const run = async () => { const r = await runCli(disk, ['video', 'preflight', dir, '--no-browser']); return { code: r.code, json: disk.json() as { counts: Record<string, number>; checked: string[]; problems: { at: string; level: string }[] } }; };
    const clean = await run();
    expect(clean.code).toBe(0);
    expect(clean.json.checked).toEqual(['project', 'replication']);
    // Three things wrong at once: the plan binds a segment that is gone, the audio inventory names a file that is not there, the inventory is unconfirmed.
    const c = contract(); c.inventory = { status: 'unknown', evidence: [] }; await bind(disk, dir, c);
    await disk.fs.writeFile(dir + '/replication.plan.json', JSON.stringify({ version: 1, visual: { ...c.visual, evidence: [] }, events: [{ id: 'heading', segment: 'gone', span: [0, 30], mechanism: 'characters', method: 'deterministic typing', evidence: [] }] }));
    await disk.fs.writeFile(dir + '/replication.audio.json', JSON.stringify({ version: 1, items: [{ file: 'assets/missing.wav', sha256: 'a'.repeat(64), kind: 'sound', role: 'music', speech: 'absent', evidence: [] }] }));
    const broken = await run();
    expect(broken.code).toBe(2);
    const ats = broken.json.problems.filter((p) => p.level === 'error').map((p) => p.at);
    expect(ats).toEqual(expect.arrayContaining(['replication.inventory', 'replication.plan.json']));
    expect(ats.some((a) => a.startsWith('replication.audio') || a === 'replication.evidence')).toBe(true);
    expect(broken.json.counts.replication).toBeGreaterThanOrEqual(3);
  }, 60_000);

  it('accepts inspected join evidence when overview frames also include the boundary', async () => {
    const { dir } = await strict('shared-boundary-frames');
    await render(dir + '/final.mp4', 'blue');
    const cli = (...args: string[]) => runCli(disk, ['video', 'replication', ...args]);
    expect((await cli('review', dir, '--artifact', dir + '/final.mp4', '--frames', '29,30', '--join', '30')).code).toBe(0);
    const review = JSON.parse(await disk.fs.readText(dir + '/replication.review.json')) as ReplicationReview;
    expect(review.joins?.[0]?.evidence.some(e => e.frame === 29)).toBe(true);
    expect(review.joins?.[0]?.evidence.some(e => e.frame === 30)).toBe(true);
    expect((await cli('review', dir, '--artifact', dir + '/final.mp4', '--passed', 'visual,join-30')).code).toBe(0);
    const judged = JSON.parse(await disk.fs.readText(dir + '/replication.review.json')) as ReplicationReview;
    expect(judged.visual?.status).toBe('passed');
    expect(judged.joins?.[0]?.status).toBe('passed');
  });

  it('binds the final video and its frames, takes verdicts only after, and starts over for a new video', async () => {
    const { dir } = await strict('project');
    await render(dir + '/final.mp4', 'blue');
    const cli = (...a: string[]) => runCli(disk, ['video', 'replication', ...a]);
    const reviewOf = async () => JSON.parse(await disk.fs.readText(dir + '/replication.review.json')) as ReplicationReview;

    expect((await cli('review', dir, '--artifact', dir + '/final.mp4')).code).toBe(0);
    const bound = disk.json() as { changed: boolean; findings: { name: string; status: string; frames: number[]; sheet?: string }[] };
    expect(bound.findings.map((f) => [f.name, f.status, f.frames])).toEqual([['audio', 'pending', []], ['visual', 'pending', [29]], ['heading', 'pending', [0, 14, 29]]]);
    for (const f of bound.findings.filter((x) => x.sheet)) expect((await disk.fs.stat(f.sheet!))?.isFile).toBe(true);
    const fingerprint = sha256(await disk.fs.readFile(dir + '/final.mp4'));
    expect(await reviewOf()).toMatchObject({ production: 'rendered', artifactFingerprint: fingerprint, target: { fps: 30, frames: 60 }, audioUses: [] });
    expect((await cli('check', dir, '--artifact', dir + '/final.mp4')).code).toBe(2);
    expect(disk.json()).toMatchObject({ qualityStatus: 'needs_review' });

    // The verdicts, after looking: a call of their own, on the same video.
    expect((await cli('review', dir, '--artifact', dir + '/final.mp4', '--passed', 'audio,visual', '--failed', 'zoom')).code).toBe(2);
    expect(String(disk.json().error)).toContain('The review has no finding zoom');
    expect((await cli('review', dir, '--artifact', dir + '/final.mp4', '--passed', 'audio,visual,heading')).code).toBe(0);
    expect((await cli('check', dir, '--artifact', dir + '/final.mp4')).code).toBe(0);
    expect(disk.json()).toMatchObject({ qualityStatus: 'accepted', requirementsMet: true });

    // A new render: no verdict until it is bound and looked at; bound again, every finding is pending and only its frames are there.
    await render(dir + '/final.mp4', 'red');
    expect((await cli('review', dir, '--artifact', dir + '/final.mp4', '--passed', 'audio,visual,heading')).code).toBe(2);
    expect(String(disk.json().error)).toContain('new to the review');
    expect((await cli('review', dir, '--artifact', dir + '/final.mp4')).code).toBe(0);
    expect(disk.json()).toMatchObject({ changed: true });
    const again = await reviewOf(), now = sha256(await disk.fs.readFile(dir + '/final.mp4'));
    expect([again.audio?.status, again.visual?.status, again.events?.[0]?.status]).toEqual(['pending', 'pending', 'pending']);
    expect(again.events?.[0]?.evidence.every((e) => e.sha256 === now)).toBe(true);
    expect(again.events?.[0]?.evidence.map((e) => e.frame)).toEqual([0, 14, 29]);
  }, 60_000);
});


describe('continuity review regressions', () => {
  it('maps small container drift and refuses cumulative drift or a different frame count', () => {
    expect(matchingReviewClock({fps:30, frames:900}, {fps:30.00130213984982, frames:900})).toBe(true);
    expect(matchingReviewClock({fps:30, frames:108000}, {fps:29.97, frames:108000})).toBe(false);
    expect(matchingReviewClock({fps:30, frames:900}, {fps:30, frames:899})).toBe(false);
  });

  it('includes the entry and exit of an inserted still and ignores caption cues', () => {
    const timeline = {
      canvas:{fps:30}, frames:900,
      segments:[{start:0,end:450},{start:450,end:900}],
      items:[{type:'image',start:450,end:473},{type:'text',start:60,end:90}],
    } as unknown as Parameters<typeof timelineJoins>[0];
    expect(timelineJoins(timeline, [600]).map(join => join.at)).toEqual([450,473,600]);
    expect(timelineJoins(timeline)[1]?.frames).toEqual([465,472,473,480]);
  });

  it('keeps join acceptance independent of the general visual verdict and invalidates it after changed bytes', () => {
    const video = {file:'final.mp4', fingerprint:'a'.repeat(64), fps:30, frames:60};
    const first = buildReview({contract:contract(), video, visual:[15], joins:[{at:30,frames:[22,29,30,37]}], events:{heading:[0,15,29]}});
    const visualPassed = withVerdicts(first.review, ['visual'], []).review;
    expect(visualPassed.joins?.[0]?.status).toBe('pending');
    const passed = withVerdicts(visualPassed, ['join-30'], []).review;
    expect(passed.joins?.[0]?.status).toBe('passed');
    expect(passed.joins?.[0]?.evidence.some(e => e.at && e.at[0] < 1 && e.at[1] > 1)).toBe(true);
    const changed = buildReview({contract:contract(), video:{...video,fingerprint:'b'.repeat(64)}, old:passed, visual:[15], joins:[{at:30,frames:[22,29,30,37]}], events:{heading:[0,15,29]}});
    expect(changed.review.joins?.[0]?.status).toBe('pending');
  });
});
