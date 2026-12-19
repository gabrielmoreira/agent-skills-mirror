/**
 * The inputs the user confirms before anything is paid for: what `popost video inputs show` gathers (every prompt as
 * sent, the product and cast pictures, each clip's references, the voice with a free sample, free prices), the gate
 * of the paid commands (exit code 3 until the user confirmed exactly what was shown; a change asks again for what
 * changed), --unattended, and the two ways a model takes prompts. In memory, against the in-memory popost.ai: nothing
 * is paid. The sheet picture is drawn with Chrome (skipped without it).
 */
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { findChromium, launchChromium } from '../../src/render/browser';
import type { TestRuntime } from '../../src/testing/memory';
import { anchorSentence } from '../../src/video/generate/index';
import { readInputs, voicePending } from '../../src/video/inputs/record';
import { recordNarration } from '../../src/video/voice/narration';
import { sheetHtml, writeSheets } from '../../src/video/inputs/sheet';
import { needsDisplay, otherScript, type Summary } from '../../src/video/inputs/summary';
import { productBlock } from '../../src/video/product/sheet';
import { withPromptLang } from '../../src/video/prompt-lang';
import { cli, ok, ORIGIN, tinyPng, type Json, type PopostStub } from '../image-helpers';
import { wav } from './hosted-fake';
import { fact, flask, HOST, P, setup, sheetOf, writeSheet } from './product-fixtures';
import { MODEL } from './video-api-fake';

const VOICE = { id: 'v-anna', name: 'Anna', description: '', language: 'en', official: true, sampleUrl: ORIGIN + '/files/anna.wav', defaultFor: 'female', cloneState: 'ready' };
const LINES = ['Meet the flask that keeps up.', 'Cold for a whole day.'];
const REQUESTS: Json[] = [
  { file: 'assets/hold.mp4', prompt: 'the presenter lifts the flask to the camera', seconds: 5, aspect: '9:16', cast: ['host'], products: ['flask'] },
  { file: 'assets/street.mp4', prompt: 'a wet street at dusk, slow push-in', seconds: 5, aspect: '9:16', cast: [], products: [] },
];

/** The platform's voices on the stub: the catalog, free quotes (2 credits a line) and a preview file. speech: every call that would be paid. */
const voices = (stub: PopostStub, voice: Json = VOICE): void => {
  stub.files.set('anna.wav', wav({ seconds: 1 }));
  stub.set('GET', '/voices', () => ok({ items: [voice], total: 1 }));
  stub.set('POST', '/voices/quote', () => ok({ credits: 2 }));
};

const project = async (env: Record<string, string | undefined> = {}) => {
  const s = await setup(env);
  await writeSheet(s.rt);
  await s.rt.fs.writeFile(P + '/assets/cast/host.png', HOST);
  await s.rt.fs.writeFile(P + '/cast.json', JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter in a grey coat', identity: 'new', image: 'assets/cast/host.png', sha256: sha256(HOST), provenance: 'image_gen' }] }));
  await s.rt.fs.writeFile(P + '/requests.json', JSON.stringify(REQUESTS));
  voices(s.stub);
  await cli(s.rt, 'video', 'inputs', 'voice', P, '--speaker', 'narrator', '--voice', 'popost:default-female', '--language', 'en', ...LINES.flatMap((l) => ['--line', l]));
  return s;
};
const show = (rt: TestRuntime, ...more: string[]) => cli(rt, 'video', 'inputs', 'show', P, '--requests', P + '/requests.json', '--no-anchor', ...more);
const materials = (rt: TestRuntime, ...more: string[]) => cli(rt, 'video', 'materials', P + '/requests.json', '--out', P, '--no-anchor', '--confirm', '--max-credits', '100', ...more);
const summaryOf = async (rt: TestRuntime): Promise<Summary> => JSON.parse(await rt.fs.readText(P + '/production/inputs/summary.json')) as Summary;
const paid = (stub: PopostStub): string[] => stub.requests.filter((r) => r.method === 'POST' && ['/videos/generations', '/voices/speech', '/images/tasks', '/images/generations'].some((p) => r.path.endsWith(p))).map((r) => r.path);

describe('popost video inputs show', () => {
  it('gathers every prompt as sent, the pictures by name, model, spec and credits, and the voice with a free sample, without a paid call', async () => {
    const { rt, stub, api } = await project();
    const shown = await show(rt);
    expect(shown.code).toBe(0);
    expect(shown.data.pending.sort()).toEqual(['clip:assets/hold.mp4', 'clip:assets/street.mp4', 'product:flask', 'voice:narrator']);
    const s = await summaryOf(rt);
    const [hold, street] = s.items;
    // The prompt is the one materials sends: the request's words, the product block of the sheet, the cast sentence.
    expect(hold?.prompt.sent.startsWith('the presenter lifts the flask to the camera Product "flask": @image1 and @image2 are the user\'s own pictures of it.')).toBe(true);
    expect(hold?.prompt.sent).toContain(productBlock((await sheetOf(rt)).products[0]!, [1, 2]));
    expect(hold?.prompt.sent).toContain('The final 1 reference image(s) are the locked cast. host: A fictional presenter in a grey coat');
    expect(hold?.pictures).toEqual([
      { file: 'assets/product/flask-01.png', role: 'product', name: '@image1 flask' }, { file: 'assets/product/flask-02.png', role: 'product', name: '@image2 flask' }, { file: 'assets/cast/host.png', role: 'cast', name: '@image3 host' },
    ]);
    expect(hold).toMatchObject({ kind: 'video', seconds: 5, aspect: '9:16', model: MODEL.id, credits: expect.any(Number), confirmed: false });
    expect(hold?.resolution).toBeTruthy();
    expect(street?.pictures).toEqual([]);
    expect(s.products[0]).toMatchObject({ id: 'flask', pictures: [{ file: 'assets/product/flask-01.png' }, { file: 'assets/product/flask-02.png' }] });
    expect(s.inferred).toContain('Read from your product picture');
    expect(s.cast).toEqual([expect.objectContaining({ id: 'host', picture: 'assets/cast/host.png' })]);
    // The voice: which one, its lines, what it costs, and the platform's own preview to listen to.
    expect(s.voices[0]).toMatchObject({ speaker: 'narrator', id: 'v-anna', name: 'Anna', language: 'en', speed: 1, lines: LINES, credits: 4, sample: { file: 'production/inputs/voice-narrator-sample.wav' } });
    expect((await rt.fs.readFile(P + '/production/inputs/voice-narrator-sample.wav')).length).toBeGreaterThan(44);
    expect(s.totals).toMatchObject({ clips: 2, seconds: 10, pictures: 0, credits: (hold?.credits ?? 0) + (street?.credits ?? 0) + 4, unpriced: 0 });
    const text = await rt.fs.readText(P + '/production/inputs/summary.md');
    for (const part of ['assets/hold.mp4', 'model ' + MODEL.id, '9:16', '5 s', hold?.credits + ' credits', '@image3 host = assets/cast/host.png (cast)', 'Anna (popost:default-female, id v-anna)', '> Meet the flask that keeps up.', 'Listen: production/inputs/voice-narrator-sample.wav']) expect(text).toContain(part);
    // Nothing was made, sent to a model or charged.
    expect(paid(stub)).toEqual([]);
    expect(api.ledger).toEqual([]);
    expect(await rt.fs.stat(P + '/assets/hold.mp4')).toBeNull();
  });

  it('names the cheapest paid sample with its price, and speaks nothing, for a voice without a free preview', async () => {
    const { rt, stub } = await project();
    voices(stub, { ...VOICE, sampleUrl: '' });
    await show(rt);
    const v = (await summaryOf(rt)).voices[0];
    expect(v?.sample).toBeUndefined();
    expect(v?.paidSample).toMatchObject({ text: 'Meet the flask that keeps up.', credits: 2 });
    expect(await rt.fs.readText(P + '/production/inputs/summary.md')).toContain('No free sample. A one-sentence sample ("Meet the flask that keeps up.") would cost 2 credits');
    expect(paid(stub)).toEqual([]);
  });

  it('puts the product, the cast and each clip\'s references on the sheet page', async () => {
    const { rt } = await project();
    await show(rt);
    const s = await summaryOf(rt);
    const data = new Map<string, Uint8Array>([['assets/product/flask-01.png', tinyPng(undefined, 320)], ['assets/product/flask-02.png', tinyPng(undefined, 320)], ['assets/cast/host.png', HOST]]);
    const html = sheetHtml(s, s.items, true, '', data);
    for (const part of ['Product: the picture exactly as it is sent', 'class="tile product"', 'class="tile cast"', 'A fictional presenter in a grey coat', 'narrator: Anna', 'assets/hold.mp4', '@image3 host', 'no picture is sent with it', '5 s · 9:16']) expect(html).toContain(part);
    expect(html.match(/<img /g)?.length).toBe(6);
    expect(html).not.toContain('http');
  });
});

describe('the gate of the paid commands', () => {
  it('refuses with exit code 3 until the user confirmed what was shown, then passes, then asks again for what changed only', async () => {
    const { rt, stub } = await project();
    const early = await materials(rt);
    expect(early.code).toBe(3);
    expect(early.data.confirm).toMatchObject({ reason: 'inputs', pending: ['clip:assets/hold.mp4', 'clip:assets/street.mp4'] });
    expect(early.data.next).toContain('popost video inputs show');
    expect(paid(stub)).toEqual([]);
    await show(rt);
    const shown = await materials(rt);
    expect(shown.code).toBe(3);
    expect(shown.data.confirm.summary).toBe(P + '/production/inputs/summary.md');
    expect(shown.data.next).toContain('popost video inputs confirm ' + P + ' --quote');
    // The answer is the user's, in their words, for exactly what was shown.
    expect((await cli(rt, 'video', 'inputs', 'confirm', P)).code).toBe(2);
    const yes = await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', 'yes, go ahead');
    expect(yes.data).toMatchObject({ ok: true, by: 'user' });
    // One answer: the inferred facts of the product sheet are confirmed with it.
    expect((await sheetOf(rt)).confirmation).toMatchObject({ by: 'user', quote: 'yes, go ahead' });
    const made = await materials(rt);
    expect(made.code).toBe(0);
    expect(made.data.made).toBe(2);

    // A changed request: that clip alone is asked about again.
    await rt.fs.rm(P + '/assets/hold.mp4');
    await rt.fs.rm(P + '/assets/street.mp4');
    await rt.fs.writeFile(P + '/requests.json', JSON.stringify([REQUESTS[0], { ...REQUESTS[1], prompt: 'a dry street at noon' }]));
    const changed = await materials(rt);
    expect(changed.code).toBe(3);
    expect(changed.data.confirm.pending).toEqual(['clip:assets/street.mp4']);
    expect(changed.data.confirm.confirmedBefore).toContain('clip:assets/hold.mp4');
    // An answer for what was shown before the change does not count.
    expect((await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', 'yes')).code).toBe(2);
    expect((await show(rt)).data.pending).toEqual(['clip:assets/street.mp4']);
    await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', 'fine');
    // The inputs are confirmed; what stops the changed clip now is the money rule of the agreed clips, not the inputs.
    expect((await materials(rt)).data.confirm.reason).toBe('unplanned');

    // A changed reference picture: the clip that is sent with it is asked about again, the other is not.
    await rt.fs.rm(P + '/assets/hold.mp4');
    await rt.fs.rm(P + '/assets/street.mp4');
    const other = tinyPng([1, 2, 3], 320);
    await rt.fs.writeFile(P + '/assets/cast/host.png', other);
    await rt.fs.writeFile(P + '/cast.json', JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter in a grey coat', identity: 'new', image: 'assets/cast/host.png', sha256: sha256(other), provenance: 'image_gen' }] }));
    expect((await materials(rt)).data.confirm.pending).toEqual(['clip:assets/hold.mp4']);
  });

  it('holds the paid voice commands to the voice and the lines the user confirmed', async () => {
    const { rt } = await project();
    const ref = wav({ seconds: 2 });
    await rt.fs.writeFile(P + '/assets/voices/narrator.wav', ref);
    await rt.fs.writeFile(P + '/voices.json', JSON.stringify({ version: 1, speakers: [{ id: 'narrator', reference: 'assets/voices/narrator.wav', sha256: sha256(ref), mode: 'audio-first', providerVoice: 'popost:default-female' }] }));
    const speak = (text: string) => cli(rt, 'video', 'voice', 'speak', P, '--speaker', 'narrator', '--text', text, '--out', P + '/assets/line.wav', '--confirm', '--max-credits', '10');
    const early = await speak(LINES[0]!);
    expect(early.code).toBe(3);
    expect(early.data.confirm).toMatchObject({ reason: 'inputs', pending: ['voice:narrator'] });
    await show(rt);
    await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', 'yes');
    expect(await voicePending(rt, P, { speaker: 'narrator', voice: 'popost:default-female', lines: [LINES[0]!] })).toBeUndefined();
    // Another line, or another voice, is not what the user was shown.
    const off = await speak('A line nobody saw.');
    expect(off.code).toBe(3);
    expect(off.data.confirm.why).toContain('not in the voice plan the user was shown');
    expect((await voicePending(rt, P, { voice: 'popost:default-male' }))?.why).toContain('not in the voice plan');
    // A changed plan asks again for the voice, and for nothing else.
    await cli(rt, 'video', 'inputs', 'voice', P, '--speaker', 'narrator', '--voice', 'popost:default-female', '--line', 'A new first line.');
    expect((await voicePending(rt, P, { speaker: 'narrator' }))?.pending).toEqual(['voice:narrator']);
    expect((await show(rt)).data.pending).toEqual(['voice:narrator']);
  });

  it('shows a voice that names the clips\' speaker before it exists, and asks nothing again once it is made', async () => {
    const { rt } = await project();
    await cli(rt, 'video', 'inputs', 'voice', P, '--speaker', 'host', '--voice', 'speaker:host', ...LINES.flatMap((l) => ['--line', l]));
    expect((await show(rt)).data.pending).toContain('voice:host');
    const early = (await summaryOf(rt)).voices.find((v) => v.speaker === 'host');
    expect(early).toMatchObject({ voice: 'speaker:host', name: 'the voice of host in the AI clips', priceNote: expect.stringContaining('popost video voice narrator') });
    await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', 'yes');
    expect(await voicePending(rt, P, { voice: 'speaker:host', lines: [LINES[0]!] })).toBeUndefined();
    // The voice is made from the clips: the plan still names the speaker, so the user is not asked again.
    await recordNarration(rt, P, { speaker: 'host', voice: 'popost:v-anna', from: 'clone', sources: ['assets/hold.mp4'] });
    expect(await voicePending(rt, P, { voice: 'speaker:host', lines: [LINES[0]!] })).toBeUndefined();
    expect((await show(rt)).data.pending).toEqual([]);
    const later = (await summaryOf(rt)).voices.find((v) => v.speaker === 'host');
    expect(later).toMatchObject({ voice: 'speaker:host', id: 'v-anna', credits: 4 });
    expect(later?.name).toContain('Anna (host\'s voice in the AI clips)');
  });

  it('--unattended records who authorised going on without the user, and says so', async () => {
    const { rt } = await project();
    const made = await materials(rt, '--unattended', 'the owner: run the nightly batch without asking');
    expect(made.code).toBe(0);
    expect(made.data.made).toBe(2);
    expect((await readInputs(rt, P)).confirmed).toMatchObject({ by: 'unattended', quote: 'the owner: run the nightly batch without asking' });
    expect((await sheetOf(rt)).confirmation?.by).toBe('unattended');
    // The same through inputs confirm, for the voice of a batch.
    const noted = await cli(rt, 'video', 'inputs', 'confirm', P, '--unattended', 'the owner said so');
    expect(noted.code).toBe(2);
    await show(rt);
    const again = await cli(rt, 'video', 'inputs', 'confirm', P, '--unattended', 'the owner said so');
    expect(again.data).toMatchObject({ by: 'unattended' });
    expect(again.data.note).toContain('did not see these inputs');
  });

  it('the built-in generator, called on its own in a project, makes only a file the user confirmed', async () => {
    const { rt, stub } = await project();
    await rt.fs.writeFile(P + '/request.json', JSON.stringify({ prompt: 'a wet street at dusk', seconds: 5 }));
    const alone = await cli(rt, 'video', 'generate', 'video', P + '/request.json', P + '/assets/other.mp4', '--project', P, '--confirm', '--max-credits', '50');
    expect(alone.code).toBe(3);
    expect(alone.data.confirm).toMatchObject({ reason: 'inputs', pending: ['clip:assets/other.mp4'] });
    expect(paid(stub)).toEqual([]);
  });
});

describe('the language of prompts', () => {
  const zhFlask = flask({ what: fact('一只 Northwind 500 毫升保温钢瓶', 'user') });
  const zhRequests = [{ ...REQUESTS[0], prompt: '主持人把保温瓶举到镜头前' }, { ...REQUESTS[1], prompt: '黄昏时分潮湿的街道，镜头缓慢推进' }];
  const zhProject = async (model: Json = {}) => {
    const s = await project();
    s.stub.set('GET', '/videos/models', () => ok({ models: [{ ...MODEL, ...model }], default: MODEL.id }));
    await writeSheet(s.rt, [zhFlask]);
    await s.rt.fs.writeFile(P + '/requests.json', JSON.stringify(zhRequests));
    return s;
  };

  it('a model that takes the user\'s language is sent Chinese sentences in a Chinese project, and the user reads exactly what is sent', async () => {
    const { rt, stub } = await zhProject();
    await cli(rt, 'video', 'inputs', 'voice', P, '--speaker', 'narrator', '--voice', 'popost:default-female', '--line', '认识一下这只跟得上你的保温瓶。');
    const shown = await show(rt, '--lang', 'zh');
    expect(shown.data).toMatchObject({ lang: 'zh', promptLanguage: 'user' });
    expect(shown.data.displayMissing).toBeUndefined();
    const s = await summaryOf(rt);
    const sent = s.items[0]?.prompt.sent ?? '';
    expect(sent).toContain('主持人把保温瓶举到镜头前 商品“flask”：@image1、@image2是用户自己提供的商品图片。');
    expect(sent).toContain('它上面印的文字，一字不差：“NORTHWIND 500”。');
    expect(sent).toContain('最后 1 张参考图是锁定的出镜人物。host：A fictional presenter in a grey coat');
    for (const english of ['Take the product from', 'Printed on it', 'The same in every frame', 'reference image(s) are the locked cast', 'Sound:', 'No background music']) expect(sent).not.toContain(english);
    expect(s.items[0]?.prompt.display).toBeUndefined();
    // The labels of the summary follow the language too.
    const text = await rt.fs.readText(P + '/production/inputs/summary.md');
    expect(text).toContain('# 生成前请确认的输入内容');
    expect(text).toContain('提示词：');
    // The paid run sends the same sentences: the language is the project's, not the command's.
    await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', '可以');
    expect((await materials(rt)).code).toBe(0);
    const prompts = stub.requests.filter((r) => r.path.endsWith('/videos/generations') && r.method === 'POST').map((r) => String(r.json?.prompt));
    expect(prompts.some((p) => p.includes('商品“flask”：@image1、@image2是用户自己提供的商品图片。'))).toBe(true);
    expect(prompts.join('\n')).not.toContain('Take the product from');
    // A prompt left in English is said: this model is sent what the user reads.
    await rt.fs.writeFile(P + '/requests.json', JSON.stringify([zhRequests[0], REQUESTS[1]]));
    await rt.fs.rm(P + '/assets/street.mp4');
    expect(JSON.stringify((await show(rt)).data.notes)).toContain('assets/street.mp4 is not written in the language of the conversation (zh)');
  });

  it('an English project, and a project without a stored language, are sent the English sentences as before', async () => {
    const plain = await project();
    await show(plain.rt);
    const before = (await summaryOf(plain.rt)).items[0]?.prompt.sent;
    expect(await plain.rt.fs.stat(P + '/production/language.json')).toBeNull();
    const en = await project();
    await show(en.rt, '--lang', 'en');
    expect((await summaryOf(en.rt)).items[0]?.prompt.sent).toBe(before);
    expect(before).toBe('the presenter lifts the flask to the camera ' + productBlock((await sheetOf(plain.rt)).products[0]!, [1, 2]) + ' The final 1 reference image(s) are the locked cast. host: A fictional presenter in a grey coat. Preserve the described identity, face, build, hair and wardrobe. Do not introduce a reference creator or a different actor. Generate the speech, narration, music, ambience and effects required by the prompt together with the video. Preserve native picture/audio synchronization.');
    // Outside a Chinese scope every sentence is the English one, byte for byte; any other language gets English too.
    const p = (await sheetOf(plain.rt)).products[0]!;
    for (const lang of [undefined, 'en', 'ja', 'de']) expect(withPromptLang(lang, 'user', () => [productBlock(p, [1]), anchorSentence(2, 'clip')].join('|'))).toBe([productBlock(p, [1]), anchorSentence(2, 'clip')].join('|'));
    expect(withPromptLang('zh', 'user', () => anchorSentence(2, 'clip'))).toContain('@image2 是同一条视频另一个片段的一帧。');
    expect(withPromptLang('zh', 'en', () => anchorSentence(2, 'clip'))).toBe(anchorSentence(2, 'clip'));
  });

  it('a model that takes English is sent English, and a Chinese user is shown their own language first: missing until written, and again after the prompt changes', async () => {
    const { rt } = await zhProject({ promptLanguage: 'en' });
    await writeSheet(rt);
    await rt.fs.writeFile(P + '/requests.json', JSON.stringify(REQUESTS));
    const shown = await show(rt, '--lang', 'zh');
    expect(shown.data.promptLanguage).toBe('en');
    expect(shown.data.displayMissing).toEqual(['clip:assets/hold.mp4', 'clip:assets/street.mp4', 'voice:narrator']);
    expect(shown.data.next).toContain('popost video inputs translate');
    const first = await summaryOf(rt);
    // The program's own sentences stay English for this model, whatever the user's language.
    expect(first.items[0]?.prompt.sent).toContain('Take the product from them');
    expect(first.items[0]?.prompt).toMatchObject({ displayMissing: true });
    expect(await rt.fs.readText(P + '/production/inputs/summary.md')).toContain('缺少用户语言的版本');
    // The user is not asked before they can read it.
    expect((await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', '可以')).code).toBe(2);
    await rt.fs.writeFile(P + '/zh.json', JSON.stringify({ 'clip:assets/hold.mp4': '主持人把保温瓶举到镜头前。（商品说明：……）', 'voice:narrator': '认识一下这只跟得上你的保温瓶。\n整整一天保持冰凉。' }));
    await cli(rt, 'video', 'inputs', 'translate', P, '--file', P + '/zh.json');
    const one = await cli(rt, 'video', 'inputs', 'translate', P, '--item', 'clip:assets/street.mp4', '--text', '黄昏时分潮湿的街道，镜头缓慢推进');
    expect(one.data.displayMissing).toEqual([]);
    const text = await rt.fs.readText(P + '/production/inputs/summary.md');
    // The user's language first, then the sent text underneath.
    const own = text.indexOf('> 黄昏时分潮湿的街道，镜头缓慢推进');
    const label = text.indexOf('实际发送给模型的原文（prompt）：', own);
    expect(own).toBeGreaterThan(0);
    expect(label).toBeGreaterThan(own);
    expect(text.indexOf('> a wet street at dusk, slow push-in', label)).toBeGreaterThan(label);
    expect(text.indexOf('> a wet street at dusk, slow push-in')).toBeGreaterThan(label);
    expect((await show(rt)).data.displayMissing).toBeUndefined();
    // The answer is bound to the sent text alone: writing a translation did not change what is confirmed.
    const hashes = (await readInputs(rt, P)).shown?.items;
    expect((await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', '可以')).code).toBe(0);
    expect((await readInputs(rt, P)).confirmed?.items).toEqual(hashes);
    // A changed sent prompt: its translation no longer renders it.
    await rt.fs.writeFile(P + '/requests.json', JSON.stringify([REQUESTS[0], { ...REQUESTS[1], prompt: 'a dry street at noon' }]));
    const again = await show(rt);
    expect(again.data.displayMissing).toEqual(['clip:assets/street.mp4']);
    expect((await readInputs(rt, P)).display?.['clip:assets/street.mp4']).toBeUndefined();
    expect((await readInputs(rt, P)).display?.['clip:assets/hold.mp4']?.text).toContain('主持人');
  });

  it('tells when a text needs a second version', () => {
    expect(needsDisplay('a wet street', 'zh', 'en')).toBe(true);
    expect(needsDisplay('a wet street', 'de', 'en')).toBe(true);
    expect(needsDisplay('a wet street', 'en', 'en')).toBe(false);
    expect(needsDisplay('潮湿的街道', 'zh', 'en')).toBe(false);
    expect(needsDisplay('a wet street', 'zh', 'user')).toBe(false);
    expect(otherScript('Meet the flask.', 'zh')).toBe(true);
    expect(otherScript('Meet the flask.', 'de')).toBe(false);
    expect(otherScript('认识一下保温瓶', 'en')).toBe(true);
  });
});

const chrome = findChromium(process.env);
describe.skipIf(!chrome)('the input sheet picture, with Chrome', () => {
  it('draws one JPEG with the product, the cast and each clip', async () => {
    const { rt } = await project();
    await show(rt);
    const s = await summaryOf(rt);
    const drawing: TestRuntime = { ...rt, launchBrowser: () => launchChromium(process.env) };
    const files = await writeSheets(drawing, P, 'production/inputs', s);
    expect(files).toEqual(['production/inputs/input-sheet.jpg']);
    const bytes = await rt.fs.readFile(P + '/production/inputs/input-sheet.jpg');
    expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]);
    expect(bytes.length).toBeGreaterThan(20_000);
  });
});
