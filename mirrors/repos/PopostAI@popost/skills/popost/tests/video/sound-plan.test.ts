/**
 * The sound of a video as planned (references/video-sound.md): the modes of a clip request and their inference from
 * the reading, the music plan from the reading (R2, R5) with what departs from it resting on the user's words, the
 * exceptions under which a clip carries music (R4), and generated music that is not available (the platform's 503):
 * no generated bed, said once, nothing asked again. The platform is the in-memory fake.
 */
import { describe, expect, it } from 'vitest';
import { createTestRuntime, runCli, type TestRuntime } from '../../src/testing/memory';
import { makeMaterials, type Generator, type GenerateRequest, type MaterialRequest } from '../../src/video/generate/index';
import { basisOf, departure, exceptionFor, letterOf, proposal, withException, type Reading } from '../../src/video/music/plan';
import { readMusicPlan, writeMusicPlan } from '../../src/video/music/provenance';
import { inferMode, modeContextOf, modeProblems, musicBasisOf, readModeReceipt, soundTail } from '../../src/video/sound/modes';
import type { SoundFacts } from '../../src/video/sound/reading';
import { generatedNarrationProblems } from '../../src/video/template/fill';
import { ENV, fakePlatform, type FakeOptions } from './hosted-fake';

const facts = (music: SoundFacts['music'], more: Partial<SoundFacts> = {}): SoundFacts => ({
  music, ambience: 'no', effects: [], sfx: 'no', plan: { music: music === 'yes' ? 'bed' : music === 'no' ? 'none' : 'ask', sfx: 'no', ambience: 'no', says: [] }, ...more,
});
const reading = (music: SoundFacts['music'], more: Partial<SoundFacts> = {}, speech?: string[]): Reading => ({ facts: facts(music, more), from: 'ref/sound.json', seconds: 20, ...(speech ? { speech } : {}) });

describe('the mode of a clip request', () => {
  it('is the one it names; else speech for a clip with lines; else ambience even under narration', () => {
    expect(inferMode({ sound: 'exhibit' })).toBe('exhibit');
    expect(inferMode({ speech: { mode: 'native' } })).toBe('speech');
    expect(inferMode({}, { narrated: true, ambience: 'no' })).toBe('ambience');
    expect(inferMode({}, { narrated: true, ambience: 'unknown' })).toBe('ambience');
    expect(inferMode({}, { narrated: true, ambience: 'yes' })).toBe('ambience');
    expect(inferMode({}, { narrated: false })).toBe('ambience');
    expect(inferMode({})).toBe('ambience');
    expect(modeContextOf({ speech: { kinds: ['narration', 'on-camera'] }, sound: { ambience: 'no' } })).toEqual({ narrated: true, ambience: 'no' });
    expect(modeContextOf({})).toEqual({});
  });

  it('lets the video model own its soundtrack without a separate music interview', () => {
    expect(soundTail('speech')).toContain('consistent across clips');
    for (const m of ['speech', 'ambience'] as const) {
      expect(soundTail(m)).toContain('Generate the speech, narration, music');
      expect(soundTail(m)).not.toContain('No background music');
    }
    expect(soundTail('silent')).toContain('explicitly silent');
    expect(soundTail('exhibit')).toBe('');
    expect(modeProblems({ file: 'assets/a.mp4', clipMusic: 'model-native' }, '[0]', [], true)).toEqual([]);
  });

  it('is checked before anything is paid: the mode, lines that fit it, and music only under an exception recorded for the clip', () => {
    const at = (r: Record<string, unknown>, recorded: { basis: 'in-scene' | 'sung'; clip: string }[] = []) => modeProblems({ file: 'assets/a.mp4', ...r }, '[0]', recorded, true).map((p) => p.at);
    expect(at({ sound: 'loud' })).toEqual(['[0].sound']);
    expect(at({ sound: 'speech' })).toEqual(['[0].sound']);
    expect(at({ sound: 'silent', speech: { mode: 'native' } })).toEqual(['[0].sound']);
    expect(at({ clipMusic: 'in-scene' })).toEqual(['[0].clipMusic']);
    expect(at({ clipMusic: 'in-scene' }, [{ basis: 'in-scene', clip: 'assets/a.mp4' }])).toEqual([]);
    expect(at({ clipMusic: 'in-scene' }, [{ basis: 'in-scene', clip: 'all' }])).toEqual([]);
    expect(at({ clipMusic: 'in-scene' }, [{ basis: 'in-scene', clip: 'assets/b.mp4' }])).toEqual(['[0].clipMusic']);
    expect(at({ clipMusic: 'in-scene', sound: 'silent' }, [{ basis: 'in-scene', clip: 'all' }])).toEqual(['[0].clipMusic']);
    expect(modeProblems({ file: 'assets/a.png', sound: 'ambience' }, '[0]', [], false).map((p) => p.at)).toEqual(['[0].sound']);
    // A recorded exception counts for its clip without the request naming it.
    expect(musicBasisOf({ file: 'assets/a.mp4' }, [{ basis: 'sung', clip: 'assets/a.mp4' }])).toBe('sung');
    expect(musicBasisOf({ file: 'assets/a.mp4' }, [{ basis: 'sung', clip: 'assets/b.mp4' }])).toBeUndefined();
  });
});

it('records AI clip audio without asking for a separate service or making a hosted call', async () => {
  const rt = createTestRuntime();
  await rt.fs.mkdir('/work/p');
  const result = await runCli(rt, ['video', 'music', 'plan', '--project', '/work/p', '--native-clips']);
  expect(result.code, JSON.stringify(rt.json())).toBe(0);
  expect(rt.json()).toMatchObject({ ok: true, plan: { music: 'none', clipMusic: [{ basis: 'model-native', clip: 'all' }] }, show: [expect.stringContaining('No separate voice/music selection')] });
  expect((await readMusicPlan(rt, '/work/p'))?.clipMusic?.[0]?.basis).toBe('model-native');
});

describe('the plan helpers', () => {
  it('name the exceptions by letter, find a clip\'s, and leave no bed under (a)', () => {
    expect(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(basisOf)).toEqual(['single-clip', 'per-segment', 'in-scene', 'sung', 'brand-sting', 'own-footage', 'user-wish']);
    expect([basisOf('In-Scene'), basisOf('h'), letterOf('sung')]).toEqual(['in-scene', 'model-native', 'd']);
    const list = [{ basis: 'in-scene' as const, clip: 'assets/a.mp4', why: 'x' }, { basis: 'user-wish' as const, clip: 'all', why: 'y' }];
    expect(exceptionFor(list, 'assets/a.mp4')?.basis).toBe('in-scene');
    expect(exceptionFor(list, 'assets/b.mp4')?.basis).toBe('user-wish');
    expect(withException({ version: 1, music: 'generated', style: 'jazz' }, { basis: 'single-clip', clip: 'all', why: 'one take' })).toEqual({ version: 1, music: 'none', clipMusic: [{ basis: 'single-clip', clip: 'all', why: 'one take' }] });
  });

  it('propose from the reading: the user\'s file first, the reference\'s own music where nobody speaks over it, none where it does or has none, ask where it cannot tell; never generated music', () => {
    expect(proposal({ reading: reading('yes', { style: 'lo-fi; relaxed' }), ownFile: false })).toMatchObject({ music: 'reference', says: expect.stringContaining('the original\'s music') });
    // Sung words belong to the song; narration and on-camera lines are the reference's subject and never kept.
    expect(proposal({ reading: reading('yes', {}, ['sung', 'fragments']), ownFile: false })).toMatchObject({ music: 'reference' });
    for (const speech of [['narration'], ['on-camera']]) {
      const spoken = proposal({ reading: reading('yes', { style: 'lo-fi; relaxed' }, speech), ownFile: false });
      expect(spoken).toMatchObject({ music: 'none', says: expect.stringContaining('Ask the user for a music file of their own') });
      expect(spoken.says).not.toMatch(/generate/i);
    }
    expect(proposal({ reading: reading('yes'), ownFile: true })).toMatchObject({ music: 'own' });
    expect(proposal({ reading: reading('no'), ownFile: false })).toMatchObject({ music: 'none' });
    expect(proposal({ reading: reading('likely'), ownFile: false })).toMatchObject({ music: 'ask' });
    // Nobody listened, but a steady pulse was measured and the transcript was heard: no spoken words keeps the soundtrack.
    expect(proposal({ reading: reading('likely', {}, ['fragments']), ownFile: false })).toMatchObject({ music: 'reference', says: expect.stringContaining('Nobody listened') });
    expect(proposal({ reading: reading('likely', {}, []), ownFile: false })).toMatchObject({ music: 'reference' });
    expect(proposal({ reading: reading('likely', {}, ['narration']), ownFile: false })).toMatchObject({ music: 'ask' });
    expect(proposal({ ownFile: false })).toMatchObject({ music: 'ask' });
    // Generated music needs the user's words whatever the reference has, and without a reading too.
    for (const r of [reading('yes'), reading('yes', {}, ['narration']), reading('no'), reading('likely'), undefined]) {
      expect(departure('generated', r, undefined)).toContain('only when the user asks for it themselves');
      expect(departure('generated', r, '  ')).toContain('--asked');
      expect(departure('generated', r, 'generate some music please')).toBeUndefined();
    }
    // None needs them only where the reference's own music can be kept.
    expect(departure('none', reading('yes'), undefined)).toContain('--asked');
    expect(departure('none', reading('yes'), undefined)).toContain('--music reference');
    expect(departure('none', reading('yes', {}, ['narration']), undefined)).toBeUndefined();
    // The reference's own music: only where there is music, never under spoken words, whatever was asked.
    expect(departure('reference', reading('yes'), undefined)).toBeUndefined();
    expect(departure('reference', reading('yes', {}, ['narration']), 'keep the original music')).toContain('speaks over its music (narration)');
    expect(departure('reference', reading('no'), 'keep it')).toContain('no music');
    expect(departure('reference', reading('likely'), undefined)).toContain('--asked');
    expect(departure('reference', reading('likely'), 'it has music, keep it')).toBeUndefined();
    expect(departure('own', reading('no'), undefined)).toBeUndefined();
  });
});

/** speech: the confirmed kinds of the reference's speech (describe's speech.json beside its sound.json). */
const setup = async (music: SoundFacts['music'], o: FakeOptions = {}, speech?: string[]) => {
  const platform = fakePlatform({ balance: 500, ...o });
  const rt = createTestRuntime({ env: ENV, fetchHandler: platform.handler });
  await rt.fs.writeFile('/work/ref/sound.json', JSON.stringify({ format: 'popost-video-sound', version: 1, measured: { seconds: 20 }, analysis: { status: 'done' }, facts: facts(music, music === 'yes' ? { style: 'lo-fi hip hop; relaxed; piano' } : {}) }));
  if (speech) await rt.fs.writeFile('/work/ref/speech.json', JSON.stringify({ format: 'popost-video-speech', version: 1, status: 'transcribed', fps: 30, seconds: { spoken: 8, video: 20 }, confirmed: true, kinds: speech, phrases: [] }));
  await rt.fs.mkdir('/work/p');
  const plan = (...more: string[]) => runCli(rt, ['video', 'music', 'plan', '--project', '/work/p', '--reading', '/work/ref', ...more]);
  const quotes = () => platform.sent.filter((s) => s.path === '/music/quote').length;
  return { rt, platform, plan, quotes };
};

/** A generator that writes what it is asked for and keeps the requests. */
const keeping = (rt: TestRuntime): Generator & { asked: GenerateRequest[] } => {
  const asked: GenerateRequest[] = [];
  return { asked, make: async (_kind, r, out) => { asked.push(r); await rt.fs.writeFile(out, 'x'); return { credits: 5 }; } };
};

describe('popost video music plan', () => {
  it('proposes no generated bed when the reference speaks over its music, and plans one only on the user\'s own request, with its price', async () => {
    const { rt, plan, quotes } = await setup('yes', {}, ['narration']);
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, plan: null, proposed: { music: 'none' }, show: [expect.stringContaining('a music file of their own')], next: expect.stringContaining('--music none') });
    expect(JSON.stringify(rt.json())).not.toMatch(/generate/i);
    expect((await plan('--music', 'generated', '--style', 'lo-fi')).code).toBe(2);
    expect(String(rt.json().error)).toContain('only when the user asks for it themselves');
    // Nothing was asked of the platform on our own initiative.
    expect(quotes()).toBe(0);
    expect((await plan('--music', 'none')).code).toBe(0);
    expect(await readMusicPlan(rt, '/work/p')).toMatchObject({ music: 'none' });
    expect((await plan('--music', 'generated', '--style', 'lo-fi hip hop, relaxed, piano', '--asked', 'generate background music for me')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, plan: { music: 'generated', style: 'lo-fi hip hop, relaxed, piano', asked: 'generate background music for me' }, show: [expect.stringContaining('about 36 credits')] });
    expect(await readMusicPlan(rt, '/work/p')).toMatchObject({ music: 'generated', basis: expect.stringContaining('music yes') });
    expect(quotes()).toBe(1);
  });

  it('follows a reference without music: none, and generated music only on the user\'s words', async () => {
    const { rt, plan, quotes } = await setup('no');
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ proposed: { music: 'none' } });
    expect((await plan('--music', 'generated')).code).toBe(2);
    expect(String(rt.json().error)).toContain('R5');
    expect(quotes()).toBe(0);
    expect((await plan('--music', 'generated', '--asked', 'put some calm music under it')).code).toBe(0);
    expect(await readMusicPlan(rt, '/work/p')).toMatchObject({ music: 'generated', asked: 'put some calm music under it' });
  });

  it('reads a gateway error page on the music quote (plain-text 502) as unavailable too, never as a failure', async () => {
    const { rt, plan, quotes } = await setup('yes', { musicOff: true, musicOffPage: 502 }, ['narration']);
    expect((await plan('--music', 'generated', '--asked', 'generate the music')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'none', unavailable: expect.stringContaining('not available on popost.ai right now') } });
    expect(quotes()).toBe(1);
  });

  it('plans no generated bed when the generator is switched off (HTTP 503), says so once, and materials says it in its notes', async () => {
    const { rt, platform, plan, quotes } = await setup('yes', { musicOff: true }, ['on-camera']);
    expect((await plan('--music', 'generated', '--style', 'lo-fi', '--asked', 'generate some lo-fi')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, plan: { music: 'none', unavailable: expect.stringContaining('not available') }, show: ['Music: none.', expect.stringContaining('not available on popost.ai right now')] });
    expect(await readMusicPlan(rt, '/work/p')).toMatchObject({ music: 'none', unavailable: expect.stringContaining('user\'s own music file still works') });
    expect(quotes()).toBe(1);
    expect(platform.sent.filter((s) => s.path === '/music' && s.method === 'POST')).toHaveLength(0);
    expect(platform.account.charged).toBe(0);
    const generator = keeping(rt);
    const made = await makeMaterials(rt, { requests: [{ file: 'assets/a.mp4', prompt: 'a street', seconds: 2, cast: [] }], dir: '/work/p', generator });
    expect(made.problems).toEqual([]);
    expect(made.notes?.join(' ')).not.toContain('not available on popost.ai right now');
    expect(generator.asked[0]?.prompt).toContain('Generate the speech, narration, music');
    expect(quotes()).toBe(1);
  });

  it('records an exception under which a clip carries music, shows it, and materials asks that clip without the sentence about music', async () => {
    const { rt, plan } = await setup('yes');
    expect((await plan('--clip-music', 'assets/band.mp4', '--basis', 'c', '--why', 'a band plays in the third shot')).code).toBe(2);
    expect(String(rt.json().error)).toContain('Record the music plan first');
    expect((await plan('--music', 'reference')).code).toBe(0);
    expect((await plan('--clip-music', 'assets/band.mp4', '--basis', 'c')).code).toBe(2);
    expect(String(rt.json().error)).toContain('--why');
    expect((await plan('--clip-music', 'assets/band.mp4', '--basis', 'a', '--why', 'one take')).code).toBe(2);
    expect(String(rt.json().error)).toContain('--clip-music all');
    expect((await plan('--clip-music', 'assets/band.mp4', '--basis', 'c', '--why', 'a band plays in the third shot')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'reference', clipMusic: [{ basis: 'in-scene', clip: 'assets/band.mp4', why: 'a band plays in the third shot' }] }, show: [expect.any(String), expect.stringContaining('assets/band.mp4: (c) in-scene')] });
    const generator = keeping(rt);
    const requests: MaterialRequest[] = [{ file: 'assets/band.mp4', prompt: 'a band plays on a small stage', seconds: 2, cast: [] }, { file: 'assets/street.mp4', prompt: 'a street', seconds: 2, cast: [] }];
    const made = await makeMaterials(rt, { requests, dir: '/work/p', generator, music: true, anchor: false });
    expect(made.problems).toEqual([]);
    expect(generator.asked.map((a) => a.prompt)).toEqual(['a band plays on a small stage' + soundTail('ambience'), 'a street' + soundTail('ambience')]);
    expect(made.clipMusic).toEqual(expect.arrayContaining([{ file: 'assets/band.mp4', basis: 'model-native', means: expect.stringContaining('AI video model'), why: '' }]));
    expect(await readModeReceipt(rt, '/work/p/assets/band.mp4')).toEqual({ version: 1, sound: 'ambience', clipMusic: 'model-native' });
    // Once AI production is selected, nothing but the user's own request selects a separate generated bed.
    expect((await plan('--music', 'generated')).code).toBe(2);
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'none', clipMusic: [{ basis: 'model-native' }] } });

  });

  it('proposes the reference\'s own music where nobody speaks over it, free and with whose music it is, records it without breaks, and refuses it under spoken words', async () => {
    const { rt, plan, quotes } = await setup('yes', {}, ['sung']);
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ proposed: { music: 'reference' }, show: [expect.stringContaining('the reference\'s own music')], next: expect.stringContaining('popost video replication sound') });
    expect(quotes()).toBe(0);
    // None where the reference's music can be kept rests on the user's words, and says what can be kept.
    expect((await plan('--music', 'none')).code).toBe(2);
    expect(String(rt.json().error)).toContain('--music reference');
    expect((await plan('--music', 'reference')).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'reference' }, show: [expect.stringContaining('the original\'s music')], note: expect.stringContaining('replication sound') });
    expect(await readMusicPlan(rt, '/work/p')).toEqual({ version: 1, music: 'reference', basis: expect.stringContaining('music yes') });
    expect((await plan('--breaks', 'none')).code).toBe(2);
    expect(String(rt.json().error)).toContain('kept as it is');
    expect(quotes()).toBe(0);
    const spoken = await setup('yes', {}, ['narration', 'sung']);
    expect((await spoken.plan('--music', 'reference', '--asked', 'keep the original music')).code).toBe(2);
    expect(String(spoken.rt.json().error)).toContain('speaks over its music (narration)');
    expect((await spoken.plan()).code).toBe(0);
    expect(spoken.rt.json()).toMatchObject({ proposed: { music: 'none' } });
  });

  it('proposes the user\'s own file first, and prints the plan on record', async () => {
    const { rt, plan, quotes } = await setup('yes');
    await rt.fs.writeFile('/work/p/assets/song.mp3', 'song');
    await rt.fs.writeFile('/work/p/assets/song.mp3.sound.json', '{}');
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ proposed: { music: 'own' } });
    expect(quotes()).toBe(0);
    await writeMusicPlan(rt, '/work/p', { version: 1, music: 'own' });
    expect((await plan()).code).toBe(0);
    expect(rt.json()).toMatchObject({ plan: { music: 'own' }, show: ['Music: the user\'s own file, as the one bed of the video.'] });
  });
});


describe('generated footage narration ownership', () => {
  it('blocks a TTS refill of silent generated clips before synthesis, while preserving native and explicit audio work', async () => {
    const rt = createTestRuntime();
    const fill = { shots: [{ footage: 'assets/clip.mp4', in: 0 }], captions: ['Exact final words'] };
    // Ordinary supplied footage can still use the separate narration workflow.
    expect(await generatedNarrationProblems(rt, fill, '/work/project', { speak: true })).toEqual([]);
    await rt.fs.writeFile('/work/project/assets/clip.mp4.material.json', JSON.stringify({ prompt: 'Product demonstration', sound: 'silent' }));
    expect(await generatedNarrationProblems(rt, fill, '/work/project', { speak: true })).toMatchObject([{ level: 'error', at: 'speak', message: expect.stringContaining('native speech') }]);
    expect(await generatedNarrationProblems(rt, fill, '/work/project', {})).toEqual([]);
    expect(await generatedNarrationProblems(rt, fill, '/work/project', { speak: true, voiceAsked: 'Use my separate voice-over for these clips' })).toMatchObject([{ at: 'speak', level: 'error' }]);
  });
});
