import { describe, expect, it } from 'vitest';
import { createTestRuntime, runCli } from '../../src/testing/memory';
import { hostedSpeaker, hostedSpeech, selectHostedVoice, speechPrice } from '../../src/video/voice/hosted';
import { NOTHING, Wallet } from '../../src/video/wallet';

const male = { id: '40ae377c-7f86-4a57-ab15-aa2bd917cf37', name: 'Default male', description: '', language: 'zh', official: true, sampleUrl: 'https://audio.example.test/sample.wav', defaultFor: 'male' as const, cloneState: 'ready' };
const female = { ...male, id: 'c47caa4e-9388-4b87-aad6-5e131d7f8660', name: 'Default female', defaultFor: 'female' as const };
const wav = () => {
  const bytes = new Uint8Array(46); const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => [...value].forEach((c, i) => bytes[at + i] = c.charCodeAt(0));
  text(0,'RIFF'); view.setUint32(4,38,true); text(8,'WAVEfmt '); view.setUint32(16,16,true);
  view.setUint16(20,1,true); view.setUint16(22,1,true); view.setUint32(24,24000,true); view.setUint32(28,48000,true);
  view.setUint16(32,2,true); view.setUint16(34,16,true); text(36,'data'); view.setUint32(40,2,true); return bytes;
};
const setup = (more: Record<string, string> = {}) => {
  const requests: Request[] = []; const operationKeys: string[] = [];
  const rt = createTestRuntime({ env: { POPOST_API_KEY: 'test-platform-credential', POPOST_BASE_URL: 'https://platform.example.test/api/open/v1', ...more },
    fetchHandler: async request => {
      requests.push(request.clone()); const url = new URL(request.url);
      const ok = (data: unknown) => Response.json({success:true,data,error:null});
      if(url.hostname === 'audio.example.test') { expect(request.headers.get('authorization')).toBeNull(); return new Response(wav(),{headers:{'content-type':'audio/wav'}}); }
      if(url.pathname.endsWith('/voices')) return ok({items:[male,female],total:2});
      if(url.pathname.endsWith('/quote')) return ok({credits:1});
      if(url.pathname.endsWith('/speech')) { const body = await request.json() as {operationKey:string; maxCredits:number;voiceId:string}; operationKeys.push(body.operationKey); expect(body.maxCredits).toBe(1); expect(body.voiceId).toBe(male.id); return ok({audioUrl:'https://audio.example.test/result.wav',chargedCredits:1}); }
      throw new Error('Unexpected test request');
    } });
  return {rt,requests,operationKeys};
};
describe('hosted voice identity and spending', () => {
  it('reads configured male and female defaults from the live catalog without synthesis', async () => {
    const {rt,requests,operationKeys} = setup();
    expect((await selectHostedVoice(rt,'popost:default-male')).id).toBe(male.id);
    expect((await selectHostedVoice(rt,'default-female')).id).toBe(female.id);
    await expect(selectHostedVoice(rt,'missing-id')).rejects.toThrow('unavailable');
    expect(requests.every(request => request.method === 'GET')).toBe(true); expect(operationKeys).toEqual([]);
    expect((await runCli(rt,['video','voice','list','--scope','official'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ok:true,total:2});
  });
  it('speaks nothing a command did not confirm, and keeps to the ceiling of the whole command', async () => {
    const missing = setup(); await expect(hostedSpeaker(missing.rt, NOTHING()).speak('Hello','/work/no.wav')).rejects.toThrow('no spending was confirmed for this command; nothing was charged');
    expect(missing.operationKeys).toHaveLength(0);
    const {rt,operationKeys} = setup(); const speaker = hostedSpeaker(rt, new Wallet(1));
    await speaker.speak('First','/work/first.wav');
    await expect(speaker.speak('Second','/work/second.wav')).rejects.toThrow('0 of the --max-credits 1 of this command are left');
    expect(operationKeys).toHaveLength(1); expect(await rt.fs.stat('/work/second.wav')).toBeNull();
  });
  it('keeps a stable operation key for retries and records real downloaded bytes', async () => {
    // Without the machine's cache of spoken lines, so that the second call reaches the platform as a retry would.
    const {rt,operationKeys} = setup({ POPOST_VIDEO_CACHE: 'off' });
    await hostedSpeech(rt,male,'Hello','/work/line.wav',new Wallet(5));
    await hostedSpeech(rt,male,'Hello','/work/line.wav',new Wallet(5));
    expect(operationKeys[0]).toBe(operationKeys[1]);
    expect(await rt.fs.readFile('/work/line.wav')).toEqual(wav());
    expect(JSON.parse(await rt.fs.readText('/work/line.wav.voice.json'))).toMatchObject({voiceId:male.id,text:'Hello',operationKey:operationKeys[0],tool:'popost-hosted-voice'});
    await hostedSpeech(rt,male,'New words','/work/line.wav',new Wallet(5));
    expect(operationKeys[2]).not.toBe(operationKeys[0]);
  });
});

describe('lines spoken before, side by side and once', () => {
  const paths = (requests: Request[], end: string) => requests.filter((r) => new URL(r.url).pathname.endsWith(end));
  it('writes a line this machine has spoken in the same voice and speed from its cache: nothing sent or charged', async () => {
    const {rt,requests,operationKeys} = setup();
    expect(await hostedSpeech(rt,male,'Hello','/work/a.wav',new Wallet(5))).toBe(1);
    const quotes = paths(requests,'/quote').length;
    // No spending confirmed, and none needed: the line is not spoken again.
    expect(await hostedSpeech(rt,male,'Hello','/work/b.wav',new Wallet(0))).toBe(0);
    expect([operationKeys.length, paths(requests,'/quote').length]).toEqual([1, quotes]);
    expect(await rt.fs.readFile('/work/b.wav')).toEqual(await rt.fs.readFile('/work/a.wav'));
    expect(JSON.parse(await rt.fs.readText('/work/b.wav.voice.json'))).toMatchObject({voiceId:male.id,text:'Hello',operationKey:operationKeys[0],tool:'popost-hosted-voice'});
    // Another speed is another line.
    await hostedSpeech(rt,male,'Hello','/work/c.wav',new Wallet(5),1.2);
    expect(operationKeys).toHaveLength(2);
  });
  it('looks the voice up once for all its lines, and prices a line spoken before at nothing', async () => {
    const {rt,requests} = setup();
    const speaker = hostedSpeaker(rt,new Wallet(10));
    for (const [i,text] of ['One','Two','Three'].entries()) await speaker.speak(text,'/work/l'+i+'.wav',{voice:'popost:default-male'});
    expect(paths(requests,'/voices')).toHaveLength(1);
    expect((await speechPrice(rt,['Two','Four'],'popost:default-male')).map((i) => i.credits)).toEqual([0, 1]);
  });
  it('speaks a line asked for twice at the same time once', async () => {
    const {rt,operationKeys} = setup();
    const charged = await Promise.all([hostedSpeech(rt,male,'Twice','/work/x.wav',new Wallet(5)), hostedSpeech(rt,male,'Twice','/work/y.wav',new Wallet(5))]);
    expect(charged.sort()).toEqual([0, 1]);
    expect(operationKeys).toHaveLength(1);
    expect(await rt.fs.readFile('/work/y.wav')).toEqual(await rt.fs.readFile('/work/x.wav'));
  });
  it('keeps lines spoken side by side within the ceiling of the command', async () => {
    const {rt,operationKeys} = setup();
    const wallet = new Wallet(2);
    const done = await Promise.allSettled(['A line','B line','C line'].map((t,i) => hostedSpeech(rt,male,t,'/work/s'+i+'.wav',wallet)));
    expect(done.filter((d) => d.status === 'fulfilled')).toHaveLength(2);
    expect(String((done.find((d) => d.status === 'rejected') as PromiseRejectedResult).reason)).toContain('0 of the --max-credits 2 of this command are left');
    expect([operationKeys.length, wallet.spent]).toEqual([2, 2]);
  });
});

describe('a free voice the platform cannot speak alike, or at all', () => {
  const free = { ...male, id: '11111111-2222-4333-8444-555555555555', name: 'Free male', defaultFor: null, creditsPer1k: 0, wordTimes: false };
  const platform = (answer: (n: number) => Response) => {
    let asked = 0;
    const rt = createTestRuntime({ env: { POPOST_API_KEY: 'test-platform-credential', POPOST_BASE_URL: 'https://platform.example.test/api/open/v1' },
      fetchHandler: async (request) => {
        const url = new URL(request.url);
        if (url.hostname === 'audio.example.test') return new Response(wav(), { headers: { 'content-type': 'audio/wav' } });
        if (url.pathname.endsWith('/quote')) return Response.json({ success: true, data: { credits: 0 }, error: null });
        return answer((asked += 1));
      } });
    return { rt, asked: () => asked };
  };
  const spoken = (variant: string) => Response.json({ success: true, data: { audioUrl: 'https://audio.example.test/line.wav', chargedCredits: 0, words: null, variant }, error: null });

  it('says once that lines were spoken by different engines, also when they come from the cache', async () => {
    const { rt } = platform((n) => spoken(n === 1 ? 'a' : 'b'));
    await hostedSpeech(rt, free, 'One', '/work/1.wav', new Wallet(0));
    expect(rt.err.join('')).not.toMatch(/same engine/);
    await hostedSpeech(rt, free, 'Two', '/work/2.wav', new Wallet(0));
    await hostedSpeech(rt, free, 'Three', '/work/3.wav', new Wallet(0));
    await hostedSpeech(rt, free, 'Two', '/work/4.wav', new Wallet(0));
    expect(rt.err.join('').match(/same engine/g)).toHaveLength(1);
  });
  it('asks once when every free voice is busy, and hands the choice to the user', async () => {
    const { rt, asked } = platform(() => Response.json({ success: false, data: null, error: { code: 'UPSTREAM_ERROR', message: 'busy', details: { reason: 'free_voice_busy', pricingUrl: 'https://example.test/en/pricing' } } }, { status: 503 }));
    await expect(hostedSpeech(rt, free, 'One', '/work/1.wav', new Wallet(0))).rejects.toThrow(/Every free voice is busy.*they choose.*paid-male.*example\.test\/en\/pricing.*own speech API key.*mimo\.mi\.com.*POPOST_TTS_CMD.*own recording/);
    expect(asked()).toBe(1);
  });
});
