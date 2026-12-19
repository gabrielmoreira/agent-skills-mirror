/**
 * The product check: the sheet that puts the user's picture beside frames of a clip, the verdict bound to the clip's
 * bytes, and what stands between a project and its delivery. The sheets need ffmpeg (skipped without it); the rules
 * of delivery are held without it.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { createDiskRuntime } from '../../src/testing/disk';
import { runCli } from '../../src/testing/memory';
import { hasFfmpeg, probe, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { defaultSeconds, deliveryProblems, REVIEW_FILE, type ReviewLine } from '../../src/video/product/review';
import { tinyPng, type Json } from '../image-helpers';

const rt = await createDiskRuntime();
afterAll(() => rt.cleanup());
const ffmpeg = await hasFfmpeg(rt);
const PICTURE = tinyPng([20, 90, 160], 8);
const fact = (value: string) => ({ value, from: 'user', quote: value });

const project = async (name: string): Promise<string> => {
  const dir = rt.path.join(rt.cwd, name);
  await rt.fs.writeFile(rt.path.join(dir, 'assets/product/flask-01.png'), PICTURE);
  await rt.fs.writeFile(rt.path.join(dir, 'production/product.json'), JSON.stringify({ version: 1, products: [{
    id: 'flask', names: ['flask'], pictures: [{ file: 'assets/product/flask-01.png', sha256: sha256(PICTURE), face: { none: true, by: 'agent' } }], constant: ['the cap stays on'],
    what: fact('a steel flask'), label: fact('NORTHWIND'), shape: fact('a straight cylinder'), size: fact('24 cm tall'), sizeAnchor: fact('longer than a hand'), colour: fact('dark blue'), use: fact('unscrew and drink'), quantity: fact('1 flask'),
  }] }));
  return dir;
};
const clip = async (file: string, colour: string, seconds: number): Promise<void> => {
  await rt.fs.mkdir(rt.path.dirname(file));
  await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=' + colour + ':s=90x160:r=24:d=' + seconds, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', file]);
};
const cli = async (...argv: string[]): Promise<{ code: number; data: Json }> => {
  const r = await runCli(rt, ['video', 'product', ...argv]);
  return { code: r.code, data: JSON.parse(r.stdout) as Json };
};

describe.skipIf(!ffmpeg)('a crop of the user\'s picture as the picture that is sent', () => {
  it('keeps the original with its hash, sends the crop, and refuses a box that does not fit', async () => {
    const dir = await project('crop');
    const shot = rt.path.join(dir, 'assets/product/shot.png');
    await runFfmpegOk(rt, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=s=400x300', '-frames:v', '1', shot]);
    await rt.fs.writeFile(rt.path.join(dir, 'production/product.json'), JSON.stringify({ version: 1, products: [{ id: 'flask', names: ['flask'], pictures: [{ file: 'assets/product/shot.png', sha256: sha256(await rt.fs.readFile(shot)) }], constant: ['the cap stays on'],
      what: fact('a steel flask'), label: fact('NORTHWIND'), shape: fact('a straight cylinder'), size: fact('24 cm tall'), sizeAnchor: fact('longer than a hand'), colour: fact('dark blue'), use: fact('unscrew and drink'), quantity: fact('1 flask') }], confirmation: { by: 'user', quote: 'yes', facts: 'x', at: 'now' } }));
    expect((await cli('crop', dir, '--picture', 'assets/product/shot.png', '--box', '300,200,200,200', '--no-face-confirmed', 'agent')).code).toBe(2);
    expect((await cli('crop', dir, '--picture', 'assets/product/shot.png', '--box', '0,0,20,20', '--no-face-confirmed', 'agent')).code).toBe(2);
    const made = await cli('crop', dir, '--picture', 'assets/product/shot.png', '--box', '100,50,200,220', '--no-face-confirmed', 'agent');
    expect(made.data).toMatchObject({ ok: true, picture: 'assets/product/flask-01.crop.png', original: 'assets/product/shot.png', crop: { x: 100, y: 50, width: 200, height: 220 } });
    const sheet = JSON.parse(await rt.fs.readText(rt.path.join(dir, 'production/product.json'))) as Json;
    const picture = sheet.products[0].pictures[0];
    expect(picture.original).toEqual({ file: 'assets/product/shot.png', sha256: sha256(await rt.fs.readFile(shot)) });
    expect(picture.sha256).toBe(sha256(await rt.fs.readFile(rt.path.join(dir, picture.file))));
    expect(await probe(rt, rt.path.join(dir, picture.file))).toMatchObject({ width: 200, height: 220 });
    // The picture that is sent changed, so an earlier answer of the user no longer stands.
    expect(sheet.confirmation).toBeUndefined();
    expect((await cli('check', dir)).data.products[0].pictures).toEqual(['assets/product/flask-01.crop.png']);
    // Cropping again starts from the user's original, named by either file.
    const again = await cli('crop', dir, '--picture', 'assets/product/flask-01.crop.png', '--box', '0,0,400,300', '--no-face-confirmed', 'agent');
    expect(again.data).toMatchObject({ original: 'assets/product/shot.png', crop: { width: 400, height: 300 } });
    // An original that changed is refused like any picture that changed.
    await rt.fs.writeFile(shot, PICTURE);
    expect(JSON.stringify((await cli('check', dir)).data.problems)).toContain('original of the cropped picture');
  });
});

describe('what stands between a project and its delivery', () => {
  const line = (more: Partial<ReviewLine>): ReviewLine => ({ file: 'assets/hold.mp4', products: ['flask'], status: 'unchecked', used: true, ...more });

  it('takes the opening, the middle and the end of a file', () => {
    expect(defaultSeconds(10)).toEqual([0.8, 5, 9.2]);
  });

  it('lets only a passed check through: unchecked, pending, failed and unseen files that the video uses all stop it', () => {
    expect(deliveryProblems([line({ status: 'passed' }), line({ status: 'failed', used: false })])).toEqual([]);
    const text = (status: ReviewLine['status']): string => { const p = deliveryProblems([line({ status, sheets: ['review/product/hold.jpg'], note: 'white tube at 6 s' })])[0]; return p?.level + ' ' + p?.message + ' ' + p?.fix; };
    expect(text('unchecked')).toContain('error This file shows the product and has no product check for its bytes as they are');
    expect(text('pending')).toContain('no verdict was given');
    expect(text('failed')).toContain('is not delivered, with or without a note');
    expect(text('failed')).toContain('replace the shot with one composed from the real picture');
    expect(text('unseen')).toContain('cannot look at pictures. It has not passed');
    expect(text('unseen')).toContain('--by user');
  });
});

describe.skipIf(!ffmpeg)('popost video product sheet and review', () => {
  it('puts the user\'s picture beside frames of the clip, binds the verdict to its bytes, and holds delivery to it', async () => {
    const dir = await project('checked');
    const hold = rt.path.join(dir, 'assets/hold.mp4');
    await clip(hold, 'gray', 2);
    await rt.fs.writeFile(rt.path.join(dir, 'materials.json'), JSON.stringify({ 'assets/hold.mp4': 'a hand lifts the flask' }));
    await rt.fs.writeFile(hold + '.product.json', JSON.stringify({ version: 1, products: [{ id: 'flask', pictures: [], references: [1], block: 'x' }] }));

    const blocked = await cli('check', dir, '--deliver');
    expect([blocked.code, blocked.data.review[0]]).toMatchObject([2, { file: 'assets/hold.mp4', status: 'unchecked', used: true }]);
    // A verdict needs the sheet of these very bytes first.
    expect(String((await cli('review', dir, '--file', 'assets/hold.mp4', '--passed', '--note', 'looked')).data.error)).toContain('No check sheet was built');

    const built = await cli('sheet', dir, '--file', 'assets/hold.mp4');
    expect(built.data).toMatchObject({ ok: true, file: 'assets/hold.mp4', products: ['flask'], sheets: [{ pictures: ['assets/product/flask-01.png'], seconds: [0.16, 1, 1.84] }], receipt: 'sent with 1 picture(s) of flask' });
    expect((built.data.compare as string[]).join(' ')).toContain('printed text, letter by letter');
    // One picture and three frames, each 560 high in an 8 px frame: the picture is square, the frames 9:16.
    const sheet = await probe(rt, built.data.sheets[0].file as string);
    expect([sheet.width, sheet.height]).toEqual([560 + 16 + 3 * (316 + 16), 576]);
    expect((await cli('check', dir, '--deliver')).data.review[0].status).toBe('pending');

    expect((await cli('review', dir, '--file', 'assets/hold.mp4', '--passed', '--failed', '--note', 'x')).code).toBe(2);
    const failed = await cli('review', dir, '--file', 'assets/hold.mp4', '--failed', '--note', 'the cap is a pump at 1.0 s');
    expect(failed.data).toMatchObject({ ok: true, status: 'failed', open: 1 });
    expect(String(failed.data.next)).toContain('Make the clip again within the agreed repair allowance');
    expect((await cli('check', dir, '--deliver')).code).toBe(2);
    const unseen = await cli('review', dir, '--file', 'assets/hold.mp4', '--unseen', '--note', 'this agent reads no pictures');
    expect(String(unseen.data.next)).toContain('Tell the user so in plain words');
    expect((await cli('review', dir, '--file', 'assets/hold.mp4', '--passed', '--by', 'user', '--note', 'the user: yes, that is my flask in all three')).data).toMatchObject({ status: 'passed', by: 'user', open: 0 });
    expect((await cli('check', dir, '--deliver')).code).toBe(0);

    // The clip is made again: the verdict was for the other bytes.
    await clip(hold, 'white', 2);
    expect((await cli('check', dir, '--deliver')).data.review[0].status).toBe('unchecked');
    // The finished video is checked like a clip, at the seconds of its product shots.
    const final = rt.path.join(rt.cwd, 'final-checked.mp4');
    await clip(final, 'blue', 3);
    await cli('sheet', dir, '--file', 'assets/hold.mp4');
    await cli('review', dir, '--file', 'assets/hold.mp4', '--passed', '--note', 'same flask in all three frames');
    expect((await cli('check', dir, '--deliver', '--final', final)).code).toBe(2);
    const whole = await cli('sheet', dir, '--file', final, '--at', '0.2,0.6,1,1.4,1.8,2.2,2.6');
    expect(whole.data.sheets.map((s: Json) => s.seconds.length)).toEqual([4, 3]);
    await cli('review', dir, '--file', final, '--passed', '--note', 'same flask at every product shot');
    expect((await cli('check', dir, '--deliver', '--final', final)).code).toBe(0);
    const record = JSON.parse(await rt.fs.readText(rt.path.join(dir, REVIEW_FILE))) as Json;
    expect(Object.keys(record.files)).toEqual(['assets/hold.mp4', final]);
    // A failed clip the video no longer uses does not stop delivery.
    await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({ materials: [{ id: 'other', kind: 'video', file: 'assets/other.mp4' }] }));
    await clip(hold, 'red', 2);
    expect((await cli('check', dir, '--deliver')).data).toMatchObject({ ok: true, review: [{ file: 'assets/hold.mp4', status: 'unchecked', used: false }] });
  });
});
