import { describe, expect, it } from 'vitest';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { selectHostedVoice } from '../../src/video/voice/hosted';
import { estimatedSpeechSeconds, wordTimesPlan } from '../../src/video/voice/word-times';

const male = { id: '40ae377c-7f86-4a57-ab15-aa2bd917cf37', name: 'Default male', description: '', language: 'zh', official: true, sampleUrl: 'https://audio.example.test/sample.wav', defaultFor: 'male' as const, cloneState: 'ready' };
const female = { ...male, id: 'c47caa4e-9388-4b87-aad6-5e131d7f8660', name: 'Default female', defaultFor: 'female' as const };
const twin = { ...male, id: '11111111-2222-4333-8444-555555555555', name: 'Default male (free)', defaultFor: null, freeDefaultFor: 'male' as const, creditsPer1k: 0, wordTimes: false, speedControl: false };

const setup = (o: { voices?: unknown[]; balance?: number; env?: Record<string, string> } = {}) => {
  const quoted: number[] = [];
  const rt = createTestRuntime({
    env: { POPOST_API_KEY: 'test-platform-credential', POPOST_BASE_URL: 'https://platform.example.test/api/open/v1', ...o.env },
    fetchHandler: async (request) => {
      const url = new URL(request.url);
      const ok = (data: unknown) => Response.json({ success: true, data, error: null });
      if (url.pathname.endsWith('/voices')) return ok({ items: o.voices ?? [male, female, twin], total: 3 });
      if (url.pathname.endsWith('/transcriptions/quote')) { const { seconds } = (await request.json()) as { seconds: number }; quoted.push(seconds); return ok({ credits: Math.max(1, Math.ceil(seconds * 0.022)) }); }
      if (url.pathname.endsWith('/voices/quote')) { const { voiceId } = (await request.json()) as { voiceId: string }; return ok({ credits: voiceId === twin.id ? 0 : 3 }); }
      if (url.pathname.endsWith('/me')) return ok({ credits: { balance: o.balance ?? 100 } });
      throw new Error('Unexpected test request ' + url.pathname);
    },
  });
  return { rt, quoted };
};

describe('the free voice of a default comes first, for every account', () => {
  it('default-male speaks with the free voice the platform marks; paid-male and an id keep their voice', async () => {
    const { rt } = setup();
    expect((await selectHostedVoice(rt, 'popost:default-male')).id).toBe(twin.id);
    expect((await selectHostedVoice(rt)).id).toBe(twin.id);
    expect((await selectHostedVoice(rt, 'paid-male')).id).toBe(male.id);
    expect((await selectHostedVoice(rt, 'popost:' + male.id)).id).toBe(male.id);
    // No free voice is marked for the female default: it stays the default voice.
    expect((await selectHostedVoice(rt, 'default-female')).id).toBe(female.id);
    expect((await selectHostedVoice(rt, 'paid-female')).id).toBe(female.id);
  });

  it('a marked voice that is no longer free is not the default', async () => {
    const { rt } = setup({ voices: [male, female, { ...twin, creditsPer1k: 2 }] });
    expect((await selectHostedVoice(rt, 'default-male')).id).toBe(male.id);
  });
});

describe('word times of a voice that gives none', () => {
  const lines = ['大家好，今天给大家看一个开源项目', '它能复刻任何一条爆款视频'];

  it('needs nothing for a voice that times its words', async () => {
    const { rt, quoted } = setup();
    expect(await wordTimesPlan(rt, lines, 'paid-male')).toEqual({ items: [], hear: true });
    expect(quoted).toEqual([]);
  });

  it('is priced as its own item when only popost.ai can hear the voice and the balance covers it', async () => {
    const { rt, quoted } = setup({ balance: 50 });
    const plan = await wordTimesPlan(rt, lines, 'default-male');
    const seconds = estimatedSpeechSeconds(lines);
    expect(quoted).toEqual([seconds]);
    expect(plan.hear).toBe(true);
    expect(plan.items).toEqual([expect.objectContaining({ kind: 'transcription', seconds, credits: Math.max(1, Math.ceil(seconds * 0.022)) })]);
    expect(plan.items[0]?.what).toMatch(/timing the words.*Default male \(free\).*transcriber prepare.*--no-word-times/);
  });

  it('never stops a free voice-over: a short balance or a decline leaves the captions spread, with the way to make them exact', async () => {
    const poor = await wordTimesPlan(setup({ balance: 0 }).rt, lines, 'default-male');
    expect(poor).toMatchObject({ items: [], hear: false });
    expect(poor.note).toMatch(/balance \(0\) does not cover.*spread over each line.*transcriber prepare/);
    const declined = await wordTimesPlan(setup().rt, lines, 'default-male', { declined: true });
    expect(declined).toMatchObject({ items: [], hear: false });
    expect(declined.note).toMatch(/declined with --no-word-times/);
  });

  it('costs nothing when a transcriber of this machine hears it', async () => {
    const { rt, quoted } = setup({ env: { POPOST_ASR_CMD: 'my-asr' } });
    const plan = await wordTimesPlan(rt, lines, 'default-male');
    expect(plan).toMatchObject({ items: [], hear: true });
    expect(plan.note).toMatch(/on this machine hears it, at no charge/);
    expect(quoted).toEqual([]);
  });

  it('voice quote says where the recording of a free voice of the user goes, and names the paid voice that stays', async () => {
    const mine = { ...male, id: '22222222-3333-4444-8555-666666666666', name: 'My voice', official: false, defaultFor: null };
    const own = { ...twin, id: '33333333-4444-4555-8666-777777777777', name: 'My voice (free)', official: false, freeDefaultFor: null, paidVoiceId: mine.id, sharedWith: ['Service A', 'Service B'] };
    const { rt } = setup({ voices: [male, female, twin, mine, own] });
    expect((await runCli(rt, ['video', 'voice', 'quote', '--voice', own.id, '--text', 'Hello'])).code).toBe(0);
    const shared = rt.json() as { recording: string };
    expect(shared.recording).toMatch(/sends their recording.*Service A, Service B.*improve its models.*before anything is spoken/);
    expect(shared.recording).toContain(mine.id);
    expect((await runCli(rt, ['video', 'voice', 'quote', '--voice', 'default-male', '--text', 'Hello'])).code).toBe(0);
    expect((rt.json() as Record<string, unknown>).recording).toBeUndefined();
    expect((await runCli(rt, ['video', 'voice', 'list'])).code).toBe(0);
    expect((rt.json() as { notes: string[] }).notes[0]).toMatch(/"sharedWith".*say so to the user/);
  });
  it('voice quote says the voice is free, what timing its words costs and what to recommend for another speed', async () => {
    const { rt } = setup({ balance: 50 });
    expect((await runCli(rt, ['video', 'voice', 'quote', '--voice', 'default-male', '--text', lines.join('')])).code).toBe(0);
    const free = rt.json() as { voice: string; credits: number; free: boolean; wordTimes: { credits: number; by: string }; speed: string };
    expect(free).toMatchObject({ ok: true, voice: twin.id, credits: 0, free: true });
    expect(free.wordTimes.credits).toBeGreaterThan(0);
    expect(free.wordTimes.by).toMatch(/popost\.ai transcription.*show the user this price/);
    expect(free.speed).toMatch(/no speed setting.*paid-male/);
    expect((await runCli(rt, ['video', 'voice', 'quote', '--voice', 'paid-male', '--text', 'Hello'])).code).toBe(0);
    const paid = rt.json() as Record<string, unknown>;
    expect(paid).toMatchObject({ ok: true, voice: male.id, credits: 3 });
    expect(paid.free ?? paid.wordTimes ?? paid.speed).toBeUndefined();
  });
});
