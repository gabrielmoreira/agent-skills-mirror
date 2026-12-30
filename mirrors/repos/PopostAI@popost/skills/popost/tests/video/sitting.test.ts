/**
 * Sittings (generate/sitting.ts): the clips a list declares filmed in one sitting get their sitting's picture with a
 * sentence built from what they share, before the cast's pictures; the first clip of each sitting is made first and the
 * rest wait one command after it came in; a frame sitting takes a frame of its named clip; a role in several clips that
 * no sitting declares is refused before anything is paid; requests without a declaration hash and sign as before; the
 * input sheet says what a clip really waits for; and the clips of a sitting are reviewed side by side before preflight
 * passes (generate/sitting-review.ts). The generator is a fake that writes files; nothing is paid.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime, type DiskRuntime } from '../../src/testing/disk';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { requestHash } from '../../src/video/generate/approved';
import { castPrompt, completeCast, type CastRole } from '../../src/video/generate/cast';
import { checkRequests, makeMaterials, StillMaking, type GenerateRequest, type Generator, type MaterialRequest } from '../../src/video/generate/index';
import { readSittings, sittingSentence, SITTINGS_FILE } from '../../src/video/generate/sitting';
import { buildSittingSheets, recordSittingVerdict, sittingProblemsBeforeDelivery, sittingStatus } from '../../src/video/generate/sitting-review';
import { gather } from '../../src/video/inputs/collect';
import { currentInputs } from '../../src/video/inputs/record';
import { runFfmpegOk } from '../../src/video/media/ffmpeg';
import { withPromptLang } from '../../src/video/prompt-lang';
import { tinyPng } from '../image-helpers';
import { ffmpegReady } from './read-clips';

const ffmpeg = await ffmpegReady();
const made: DiskRuntime[] = [];
afterAll(async () => { for (const rt of made) await rt.cleanup(); });

const SHARES = 'one recording: a beige knit hat, a white shirt, the same small studio with a lamp behind';
const OTHER = 'later that week: a dark coat, a street at night';

/** A project with one recurring role whose identity picture is complete, and two look pictures. */
const project = async (): Promise<{ rt: DiskRuntime; p: string }> => {
  const rt = await createDiskRuntime();
  made.push(rt);
  const p = rt.path.join(rt.dir, 'p');
  await rt.fs.mkdir(rt.path.join(p, 'assets', 'looks'));
  await rt.fs.writeFile(rt.path.join(p, 'cast.json'), JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter' }] }));
  await rt.fs.writeFile(rt.path.join(rt.dir, 'host.png'), tinyPng([190, 150, 130]));
  await completeCast(rt, p, 'host', rt.path.join(rt.dir, 'host.png'), 'test-image-tool');
  await rt.fs.writeFile(rt.path.join(p, 'assets', 'looks', 'studio.png'), tinyPng([10, 20, 30]));
  await rt.fs.writeFile(rt.path.join(p, 'assets', 'looks', 'street.png'), tinyPng([30, 20, 10]));
  return { rt, p };
};

const clip = (file: string, sitting?: MaterialRequest['sitting']): MaterialRequest => ({ file, prompt: 'The presenter talks to the camera, ' + file, seconds: 5, cast: ['host'], ...(sitting ? { sitting } : {}) });

/** A generator that keeps what it was sent, by file, and writes a file (a real clip when real is set). */
const recording = (rt: DiskRuntime, real = false) => {
  const sent: [string, GenerateRequest][] = [];
  const generator: Generator = {
    make: async (_kind, request, out, env) => {
      sent.push([String(env?.POPOST_GEN_FILE ?? env?.POPOST_GEN_INPUT), request]);
      if (real) await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=96x54:rate=30:duration=2', '-pix_fmt', 'yuv420p', out]);
      else await rt.fs.writeFile(out, 'clip of ' + request.prompt.slice(0, 40));
      return {};
    },
  };
  return { sent, generator, of: (file: string) => sent.find(([f]) => f === file)?.[1] };
};

/** Two sittings in one list: three clips filmed together, and one clip filmed apart with its own look. */
const TWO = (): MaterialRequest[] => [
  clip('assets/a1.mp4', { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' }),
  clip('assets/a2.mp4', { id: 'studio' }),
  clip('assets/b1.mp4', { id: 'street', shares: OTHER, picture: 'assets/looks/street.png' }),
  clip('assets/a3.mp4', { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' }),
];

describe('a sitting\'s picture and its sentence', () => {
  it('names what the sitting shares, leaves pose, framing and words to the clip, and keeps faces to the cast, in English and Chinese', () => {
    const en = sittingSentence(1, SHARES + '.', true);
    expect(en).toBe('@image1 shows the sitting this clip was filmed in: ' + SHARES + '. Take what is named there (how each person looks, the place) from @image1 as it shows it, even where the cast pictures show other clothes or hair; the faces stay those of the cast pictures. The pose, the action, the framing and the words follow this clip\'s own description, not @image1, and nothing else is taken from it.');
    expect(sittingSentence(2, SHARES, false)).not.toContain('cast pictures');
    expect(sittingSentence(2, SHARES, false, true)).toContain('The product follows its own pictures named above, not @image2.');
    const zh = withPromptLang('zh-CN', 'user', () => sittingSentence(3, '同一场录制：深蓝毛衣，灰色围巾，同一间小工作室', true));
    expect(zh).toBe('@image3 是本片段所属的同一场拍摄：同一场录制：深蓝毛衣，灰色围巾，同一间小工作室。其中提到的内容（每个人的造型、场所）按 @image3 中的样子保持，出镜人物图中的服装或发型不同时也以 @image3 为准；人物的脸以出镜人物图为准。姿势、动作、景别和台词按本片段自己的描述，不按 @image3，图中的其他内容不要添加。');
  });

  it('goes to every clip of its sitting before the cast picture, never to a clip of another sitting; the first clip is made first and the rest wait one command', async () => {
    const { rt, p } = await project();
    const g = recording(rt);
    const first = await makeMaterials(rt, { requests: TWO(), dir: p, generator: g.generator, fresh: new Set() });
    expect(first.problems).toEqual([]);
    // a1 and b1 lead their sittings: made now. a2 and a3 are held: a1 came in during this command, to be looked at first.
    expect(g.sent.map(([f]) => f)).toEqual(['assets/a1.mp4', 'assets/b1.mp4']);
    expect(first.materials.filter((m) => m.held).map((m) => [m.file, m.waitsFor, m.sitting])).toEqual([['assets/a2.mp4', 'assets/a1.mp4', 'studio'], ['assets/a3.mp4', 'assets/a1.mp4', 'studio']]);
    expect(first.materials.find((m) => m.file === 'assets/a2.mp4')?.awaits).toEqual([{ file: 'assets/a1.mp4', why: 'sitting-first', sitting: 'studio' }]);
    const second = await makeMaterials(rt, { requests: TWO(), dir: p, generator: g.generator, fresh: new Set() });
    expect([second.problems, second.materials.filter((m) => m.made).map((m) => m.file)]).toEqual([[], ['assets/a2.mp4', 'assets/a3.mp4']]);
    const at = (f: string) => rt.path.join(p, f);
    for (const f of ['assets/a1.mp4', 'assets/a2.mp4', 'assets/a3.mp4']) {
      const q = g.of(f)!;
      expect(q.images).toEqual([at('assets/looks/studio.png'), at('assets/cast/host.png')]);
      expect(q.prompt.startsWith('The presenter talks to the camera, ' + f + ' ' + sittingSentence(1, SHARES, true) + ' The final 1 reference image(s) are the locked cast.')).toBe(true);
      expect(q.prompt).not.toContain(OTHER);
    }
    expect(g.of('assets/b1.mp4')?.images).toEqual([at('assets/looks/street.png'), at('assets/cast/host.png')]);
    expect(g.of('assets/b1.mp4')?.prompt).toContain(sittingSentence(1, OTHER, true));
    expect(second.notes?.join(' ')).toContain('Sitting "studio": its clips are all made. Before they are used, look at them side by side: popost video sitting sheet');
    // The project keeps the sittings for their review.
    expect(await readSittings(rt, p)).toEqual({ version: 1, sittings: {
      studio: { shares: SHARES, picture: 'assets/looks/studio.png', files: ['assets/a1.mp4', 'assets/a2.mp4', 'assets/a3.mp4'] },
      street: { shares: OTHER, picture: 'assets/looks/street.png', files: ['assets/b1.mp4'] },
    } });
  });

  it('within one command (its runs share one set) the rest stays held; a new command sends it', async () => {
    const { rt, p } = await project();
    const g = recording(rt);
    const fresh = new Set<string>();
    await makeMaterials(rt, { requests: TWO().slice(0, 2), dir: p, generator: g.generator, fresh });
    const again = await makeMaterials(rt, { requests: TWO().slice(0, 2), dir: p, generator: g.generator, fresh });
    expect(again.materials.map((m) => [m.file, m.held === true])).toEqual([['assets/a1.mp4', false], ['assets/a2.mp4', true]]);
    expect(g.sent).toHaveLength(1);
  });

  it.skipIf(!ffmpeg)('takes a frame of the named clip, made first although listed last, at the second given; past its end nothing is sent', async () => {
    const { rt, p } = await project();
    const g = recording(rt, true);
    const list = [clip('assets/a1.mp4', { id: 'studio' }), clip('assets/a2.mp4', { id: 'studio' }), clip('assets/a3.mp4', { id: 'studio', shares: SHARES, frame: { clip: 'assets/a3.mp4', at: 1.5 } })];
    const first = await makeMaterials(rt, { requests: list, dir: p, generator: g.generator, fresh: new Set() });
    expect(first.problems).toEqual([]);
    expect(g.sent.map(([f]) => f)).toEqual(['assets/a3.mp4']);
    // The clip the frame comes from takes no sitting picture; the held clips name the frame to look at.
    expect(g.of('assets/a3.mp4')?.images).toEqual([rt.path.join(p, 'assets/cast/host.png')]);
    expect(first.materials.filter((m) => m.held).map((m) => m.look)).toEqual(['assets/a3.sitting-studio.png', 'assets/a3.sitting-studio.png']);
    expect(first.materials.find((m) => m.held)?.awaits).toEqual([{ file: 'assets/a3.mp4', why: 'sitting-frame', sitting: 'studio', at: 1.5 }]);
    await makeMaterials(rt, { requests: list, dir: p, generator: g.generator, fresh: new Set() });
    expect(g.of('assets/a1.mp4')?.images).toEqual([rt.path.join(p, 'assets/a3.sitting-studio.png'), rt.path.join(p, 'assets/cast/host.png')]);
    expect(await rt.fs.stat(rt.path.join(p, 'assets/a3.sitting-studio.png'))).not.toBeNull();
    const late = [clip('assets/c1.mp4', { id: 'late', shares: SHARES, frame: { clip: 'assets/a3.mp4', at: 9 } }), clip('assets/c2.mp4', { id: 'late' })];
    const r = await makeMaterials(rt, { requests: late, dir: p, generator: g.generator, fresh: new Set() });
    expect(r.materials.map((m) => m.error)).toEqual([expect.stringContaining('lies past the end of assets/a3.mp4'), expect.stringContaining('lies past the end of assets/a3.mp4')]);
    expect(g.sent.map(([f]) => f).filter((f) => f.startsWith('assets/c'))).toEqual([]);
  }, 60_000);

  it('a frame sitting sent without waiting: its clip pending, the others queued with what they wait for', async () => {
    const { rt, p } = await project();
    const list = [clip('assets/a1.mp4', { id: 'studio', shares: SHARES, frame: { clip: 'assets/a1.mp4' } }), clip('assets/a2.mp4', { id: 'studio' })];
    const r = await makeMaterials(rt, { requests: list, dir: p, generator: { make: async () => { throw new StillMaking({ task: 't' }, 'being made'); } }, fresh: new Set(), submitOnly: true });
    expect(r.materials.map((m) => [m.file, m.pending === true, m.queued === true, m.awaits])).toEqual([['assets/a1.mp4', true, false, undefined], ['assets/a2.mp4', false, true, [{ file: 'assets/a1.mp4', why: 'sitting-frame', sitting: 'studio' }]]]);
  });
});

describe('what a list must say about its sittings', () => {
  const dir = '/work/p';
  const memory = () => {
    const rt = createTestRuntime();
    return { rt, at: async (list: unknown[]) => (await checkRequests(rt, list, dir)).map((x) => x.at) };
  };

  it('stops a role in two files that no clip declares, unless one says why it was filmed apart or all are made', async () => {
    const { rt, at } = memory();
    const plain = [clip('assets/a1.mp4'), clip('assets/a2.mp4')];
    const problems = await checkRequests(rt, plain, dir);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ level: 'error', at: '[0].sitting', message: expect.stringContaining('"host" is in 2 clips of this list (assets/a1.mp4, assets/a2.mp4) and none of them says which were filmed in one sitting') });
    expect(problems[0]?.fix).toContain('would they have been filmed in one sitting?');
    expect(problems[0]?.fix).toContain('"sitting": { "apart": "<why>" }');
    expect(await at([clip('assets/a1.mp4', { apart: 'each tip is filmed on another day and in another room, as in the reference' }), clip('assets/a2.mp4')])).toEqual([]);
    expect(await at([clip('assets/a1.mp4')])).toEqual([]);
    // Look pictures of the role, made in a list of their own before its clips, are not clips.
    expect(await at([{ file: 'assets/looks/a.png', prompt: 'the presenter in the first look', cast: ['host'] }, { file: 'assets/looks/b.png', prompt: 'the presenter in the second look', cast: ['host'] }])).toEqual([]);
    // A clip made from frames carries its frame's look and is not counted; files that are all there are not asked about.
    expect(await at([clip('assets/a1.mp4'), { ...clip('assets/a2.mp4'), continues: 'assets/a1.mp4' }])).toEqual([]);
    await rt.fs.writeFile(dir + '/assets/a1.mp4', 'old');
    await rt.fs.writeFile(dir + '/assets/a2.mp4', 'old');
    expect(await at(plain)).toEqual([]);
  });

  it('refuses a sitting without what it shares or its picture, two of either, a frame from another sitting or from its only clip', async () => {
    const { rt, at } = memory();
    await rt.fs.writeFile(dir + '/assets/looks/studio.png', tinyPng());
    await rt.fs.writeFile(dir + '/assets/looks/other.png', tinyPng());
    const none = await checkRequests(rt, [clip('assets/a1.mp4', { id: 'studio' }), clip('assets/a2.mp4', { id: 'studio' })], dir);
    expect(none.map((x) => [x.at, x.message])).toEqual([['[0].sitting.shares', 'Sitting "studio" does not say what its clips share.'], ['[0].sitting', expect.stringContaining('Sitting "studio" names no picture that carries what its clips share')]]);
    expect(await at([clip('assets/a1.mp4', { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' }), clip('assets/a2.mp4', { id: 'studio', shares: 'else', picture: 'assets/looks/other.png' })])).toEqual(['[0].sitting.shares', '[0].sitting']);
    const other = await checkRequests(rt, [clip('assets/a1.mp4', { id: 'x', shares: SHARES, frame: { clip: 'assets/b1.mp4' } }), clip('assets/a2.mp4', { id: 'x' }), clip('assets/b1.mp4', { apart: 'a cutaway' })], dir);
    expect(other.map((x) => [x.at, x.message])).toEqual([['[0].sitting.frame', expect.stringContaining('comes from assets/b1.mp4, which is not one of its clips: a clip of one sitting never takes another sitting\'s picture')]]);
    expect(await at([clip('assets/a1.mp4', { id: 'x', shares: SHARES, frame: { clip: 'assets/a1.mp4' } }), clip('assets/b1.mp4', { apart: 'another day' })])).toEqual(['[0].sitting.frame']);
    expect(await at([clip('assets/a1.mp4', { id: 'x', shares: SHARES, picture: 'assets/looks/missing.png' }), clip('assets/a2.mp4', { id: 'x' })])).toEqual(['[0].sitting.picture']);
    expect(await at([clip('assets/a1.mp4', { id: 'x', shares: SHARES, picture: 'assets/looks/studio.png', place: 'kitchen' } as never), clip('assets/a2.mp4', { id: 'x' })])).toEqual(['[0].sitting']);
    expect(await at([clip('assets/a1.mp4', { id: 'x', shares: SHARES, picture: 'assets/looks/studio.png' }), { ...clip('assets/a2.mp4', { id: 'x' }), continues: 'assets/a1.mp4' }])).toEqual(['[1].sitting']);
    expect(await at([clip('assets/a1.mp4', { id: 'x', apart: 'both' }), clip('assets/a2.mp4', { apart: '' })])).toEqual(['[0].sitting', '[1].sitting.apart']);
  });
});

describe('lists and clips made before sittings existed', () => {
  it('hash and confirm as before without a declaration; a declaration never changes the request hash', async () => {
    const rt = createTestRuntime();
    const r = clip('assets/a1.mp4');
    const before = sha256(JSON.stringify({ request: { ...r, note: undefined }, model: null, resolution: null }));
    expect(requestHash(rt, r)).toBe(before);
    expect(requestHash(rt, { ...r, sitting: { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' } })).toBe(before);
    // The inputs the user confirmed: a list without sittings keeps its items; the look picture, once declared, is one of them.
    const plain = await currentInputs(rt, '/work/p', { requests: [r] });
    await rt.fs.writeFile('/work/p/assets/looks/studio.png', tinyPng());
    expect((await currentInputs(rt, '/work/p', { requests: [r] })).items).toEqual(plain.items);
    const declared = await currentInputs(rt, '/work/p', { requests: [{ ...r, sitting: { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' } }] });
    expect(declared.items['clip:assets/a1.mp4']).not.toBe(plain.items['clip:assets/a1.mp4']);
  });

  it('keeps cast clips made without a sitting when one is declared later: their signatures do not change', async () => {
    const { rt, p } = await project();
    const g = recording(rt);
    const old = [clip('assets/a1.mp4', { apart: 'made before sittings' }), clip('assets/a2.mp4')];
    expect((await makeMaterials(rt, { requests: old, dir: p, generator: g.generator })).problems).toEqual([]);
    const signature = await rt.fs.readText(rt.path.join(p, 'assets/a1.mp4.generation.json'));
    const now = [clip('assets/a1.mp4', { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' }), clip('assets/a2.mp4', { id: 'studio' }), clip('assets/a3.mp4', { id: 'studio' })];
    const r = await makeMaterials(rt, { requests: now, dir: p, generator: g.generator, fresh: new Set() });
    expect(r.materials.filter((m) => m.error)).toEqual([]);
    expect(r.materials.map((m) => [m.file, m.made])).toEqual([['assets/a1.mp4', false], ['assets/a2.mp4', false], ['assets/a3.mp4', true]]);
    expect(await rt.fs.readText(rt.path.join(p, 'assets/a1.mp4.generation.json'))).toBe(signature);
    // The signature of a request without a declaration is the one a request with "sitting" gets: the field is not in it.
    expect(await rt.fs.readText(rt.path.join(p, 'assets/a3.mp4.generation.json'))).not.toBe('');
  });
});

describe('the input sheet says what a clip waits for', () => {
  it('its sitting\'s first clip, never "a frame of the first clip" when no anchor is taken, and no clip waits for a voice', async () => {
    const rt = createTestRuntime();
    const dir = '/work/p';
    await rt.fs.writeFile(dir + '/assets/cast/host.png', tinyPng());
    await rt.fs.writeFile(dir + '/assets/looks/studio.png', tinyPng([1, 2, 3]));
    await rt.fs.writeFile(dir + '/cast.json', JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter', identity: 'new', image: 'assets/cast/host.png', sha256: sha256(tinyPng()), provenance: 'image_gen' }] }));
    const says = (file: string, text: string, sitting?: MaterialRequest['sitting']): MaterialRequest => ({ ...clip(file, sitting), speech: { mode: 'native', speaker: 'host', text } });
    // A speaker of two clips owes a voice before any clip (generate/voice-clips.ts): the sheet shows no clip, and says why.
    const owed = await gather(rt, dir, { requests: [says('assets/a1.mp4', 'Hello.', { apart: 'two days' }), says('assets/a2.mp4', 'Bye.')] });
    expect(owed.clips).toEqual([]);
    expect(owed.problems.map((p) => p.message).join(' ')).toContain('popost video voice design');
    const apart = await gather(rt, dir, { requests: [says('assets/a1.mp4', 'Hello.', { apart: 'two days' }), clip('assets/a2.mp4')] });
    expect(apart.clips.find((c) => c.file === 'assets/a2.mp4')?.notes).toEqual([]);
    const grouped = await gather(rt, dir, { requests: [says('assets/a1.mp4', 'Hello.', { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' }), clip('assets/a2.mp4', { id: 'studio' })] });
    const a2 = grouped.clips.find((c) => c.file === 'assets/a2.mp4');
    expect(a2?.notes).toEqual(['made after assets/a1.mp4, the first clip of sitting "studio", once that clip came in and could be looked at']);
    // The look picture is shown with every clip of the sitting, by its name, before the cast picture.
    expect(a2?.pictures).toEqual([{ file: 'assets/looks/studio.png', role: 'sitting', name: '@image1 studio' }, { file: 'assets/cast/host.png', role: 'cast', name: '@image2 host' }]);
    expect(grouped.sittings).toEqual([{ id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png', files: ['assets/a1.mp4', 'assets/a2.mp4'] }]);
  });
});

describe.skipIf(!ffmpeg)('the review of a sitting', () => {
  it('draws one row per clip beside the sitting\'s picture, requires a verdict for these bytes, and preflight\'s check follows it', async () => {
    const { rt, p } = await project();
    const g = recording(rt, true);
    const list = [clip('assets/a1.mp4', { id: 'studio', shares: SHARES, picture: 'assets/looks/studio.png' }), clip('assets/a2.mp4', { id: 'studio' })];
    await makeMaterials(rt, { requests: list, dir: p, generator: g.generator, fresh: new Set() });
    const status = () => sittingStatus(rt, p);
    // One clip made: the sitting is reviewed for the files that exist, and has no verdict.
    expect((await status()).map((l) => [l.id, l.status, l.files, l.missing])).toEqual([['studio', 'unchecked', ['assets/a1.mp4'], ['assets/a2.mp4']]]);
    await makeMaterials(rt, { requests: list, dir: p, generator: g.generator, fresh: new Set() });
    expect(sittingProblemsBeforeDelivery(await status())).toMatchObject([{ level: 'error', at: 'sitting:studio', message: expect.stringContaining('were not looked at side by side') }]);
    await expect(recordSittingVerdict(rt, { dir: p, id: 'studio', status: 'passed', by: 'agent', note: 'all keep the hat' })).rejects.toThrow('No sheet was drawn for sitting "studio"');
    const built = await buildSittingSheets(rt, { dir: p, id: 'studio' });
    expect(built).toMatchObject({ files: ['assets/a1.mp4', 'assets/a2.mp4'], picture: 'assets/looks/studio.png', missing: [] });
    expect(built.sheets).toHaveLength(1);
    expect(await rt.fs.stat(built.sheets[0]!)).not.toBeNull();
    expect(sittingProblemsBeforeDelivery(await status())[0]?.message).toContain('was drawn and no verdict was given');
    await recordSittingVerdict(rt, { dir: p, id: 'studio', status: 'passed', by: 'agent', note: 'both rows keep the hat, the shirt and the lamp' });
    expect(sittingProblemsBeforeDelivery(await status())).toEqual([]);
    expect((await runCli(rt, ['video', 'sitting', 'check', p])).code).toBe(0);
    // A clip made again is pending again; a failed verdict is a warning that names the two ways on.
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=96x54:rate=30:duration=3', '-pix_fmt', 'yuv420p', rt.path.join(p, 'assets/a2.mp4')]);
    expect((await runCli(rt, ['video', 'sitting', 'check', p])).code).toBe(2);
    expect((await runCli(rt, ['video', 'sitting', 'sheet', p, '--sitting', 'studio'])).code).toBe(0);
    expect((await runCli(rt, ['video', 'sitting', 'review', p, '--sitting', 'studio', '--failed', '--note', 'a2 has no hat'])).code).toBe(0);
    const failed = sittingProblemsBeforeDelivery(await status());
    expect(failed).toMatchObject([{ level: 'warning', message: expect.stringContaining('a2 has no hat') }]);
    expect(failed[0]?.fix).toContain('within the repair allowance the user agreed to');
    expect(failed[0]?.fix).toContain('write the difference into the delivery notes');
    // A sitting whose clips the video does not use is not asked about.
    await rt.fs.writeFile(rt.path.join(p, 'video.json'), JSON.stringify({ version: 1, materials: [{ id: 'x', kind: 'video', file: 'assets/other.mp4' }] }));
    expect(sittingProblemsBeforeDelivery(await status())).toEqual([]);
    expect(JSON.parse(await rt.fs.readText(rt.path.join(p, SITTINGS_FILE)))).toMatchObject({ sittings: { studio: { files: ['assets/a1.mp4', 'assets/a2.mp4'] } } });
  }, 60_000);
});

describe('the identity picture in the role\'s one look', () => {
  it('says the look in the cast picture\'s prompt when cast.json gives one, and nothing more without it', () => {
    const role: CastRole = { id: 'host', description: 'A fictional presenter', identity: 'new' };
    expect(castPrompt(role)).not.toContain('Dressed');
    expect(castPrompt({ ...role, look: 'a beige knit hat, a white shirt.' })).toBe(castPrompt(role) + ' Dressed and styled for the video: a beige knit hat, a white shirt.');
    expect(withPromptLang('zh', 'user', () => castPrompt({ ...role, look: '深蓝毛衣，灰色围巾' }))).toBe(withPromptLang('zh', 'user', () => castPrompt(role)) + ' 按视频中的造型：深蓝毛衣，灰色围巾。');
  });
});
