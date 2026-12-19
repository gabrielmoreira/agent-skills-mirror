/**
 * The product in `popost video materials`: what `--check` refuses in a project with a product sheet, and what a paid
 * run sends to the video endpoints (the user's pictures as uploads, the same block in every product clip). In memory:
 * the built-in generator runs in this process against the in-memory popost.ai, nothing is fetched and nothing is paid.
 */
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import type { TestRuntime } from '../../src/testing/memory';
import { productBlock, productBody, type Product } from '../../src/video/product/sheet';
import { cli, ok, tinyPng, type Json } from '../image-helpers';
import { BACK, check, flask, FRONT, HOST, list, messages, P, setup, sheetOf, writeSheet } from './product-fixtures';
import { MODEL } from './video-api-fake';

describe('materials --check with a product sheet', () => {
  const HOLD = { file: 'assets/hold.mp4', prompt: 'a hand lifts the flask from a desk and turns it to the camera', seconds: 5, cast: [] };

  it('passes a list that declares the product on every request, and refuses one that names it without the sheet', async () => {
    const { rt } = await setup();
    await writeSheet(rt);
    await list(rt, [{ ...HOLD, products: ['flask'] }, { file: 'assets/street.mp4', prompt: 'a wet street at dusk', seconds: 5, cast: [], products: [] }]);
    const good = await check(rt);
    expect(good.code).toBe(0);
    expect(messages(good.data)).toEqual([]);
    // What was inferred is still to confirm: said, and not yet a stop.
    expect(messages(good.data, 'warning').join('\n')).toContain('has not confirmed what was read from the product picture');

    await list(rt, [HOLD, { file: 'assets/street.mp4', prompt: 'a wet street at dusk', seconds: 5, cast: [] }]);
    const bad = await check(rt);
    expect(bad.code).toBe(2);
    const wrong = messages(bad.data);
    expect(wrong[0]).toContain('[0].products This request says "flask" (the product "flask") and does not reference the product sheet');
    expect(wrong[0]).toContain('Add "products": ["<id>"]');
    expect(wrong[1]).toContain('[1].products The project has a product sheet, and this request does not say whether it shows the product');

    // A note or a spoken line may name the product without showing it: only the prompt is read for its names.
    await list(rt, [{ file: 'assets/talk.mp4', prompt: 'a presenter talks to the camera', note: 'the Northwind flask script, beats 0-3', seconds: 5, cast: [], products: [] }]);
    expect((await check(rt)).data.problems.filter((p: Json) => String(p.at).startsWith('['))).toEqual([]);
    await list(rt, [{ ...HOLD, products: ['thermos'] }]);
    expect(messages((await check(rt)).data)[0]).toContain('"products" lists ids of the product sheet');
    await list(rt, [{ ...HOLD, products: [] }]);
    const quiet = await check(rt);
    expect([quiet.code, messages(quiet.data, 'warning')[0]]).toEqual([0, expect.stringContaining('does not list the product "flask"')]);
  });

  it('refuses products without a sheet, and any product request while the sheet has errors', async () => {
    const { rt } = await setup();
    await list(rt, [{ ...HOLD, products: ['flask'] }]);
    expect(messages((await check(rt)).data)[0]).toContain('the project has no product sheet');
    await list(rt, [HOLD]);
    expect((await check(rt)).data).toMatchObject({ ok: true, problems: [] });
    // No sheet, and the list or the files read like a product: said once, and not a stop (only the request tells).
    await rt.fs.writeFile(P + '/assets/product.jpg', FRONT);
    await list(rt, [{ ...HOLD, prompt: 'a hand turns the bottle to show its label' }]);
    const hint = await check(rt);
    expect([hint.code, messages(hint.data, 'warning')]).toEqual([0, [expect.stringContaining('reads as if it shows a product ([0] says "bottle" and assets/ has product.jpg), and the project has no product sheet')]]);
    await rt.fs.rm(P + '/assets/product.jpg');
    await writeSheet(rt, [flask({ shape: undefined })]);
    await list(rt, [{ ...HOLD, products: ['flask'] }]);
    const broken = messages((await check(rt)).data).join('\n');
    expect(broken).toContain('production/product.json: products[0].shape');
    expect(broken).toContain('nothing that shows the product is made');
  });

  it('holds the list to the model: no reference pictures, fewer than the product has, and the order in which room is made', async () => {
    const { rt, stub } = await setup();
    await writeSheet(rt);
    await rt.fs.writeFile(P + '/assets/cast/host.png', HOST);
    await rt.fs.writeFile(P + '/cast.json', JSON.stringify({ version: 1, roles: [{ id: 'host', description: 'A fictional presenter', identity: 'new', image: 'assets/cast/host.png', sha256: sha256(HOST), provenance: 'image_gen' }] }));
    await rt.fs.writeFile(P + '/assets/desk.png', HOST);
    const models = (more: Json) => stub.set('GET', '/videos/models', () => ok({ models: [{ ...MODEL, ...more }], default: 'video-a' }));
    await list(rt, [{ file: 'assets/talk.mp4', prompt: 'the presenter holds the flask up', seconds: 5, cast: ['host'], products: ['flask'], images: ['assets/desk.png'] }]);
    models({ maxReferenceImages: 4 });
    expect((await check(rt)).code).toBe(0);
    models({ maxReferenceImages: 3 });
    const over = messages((await check(rt)).data)[0];
    expect(over).toContain('[0].images The video model in use (video-a) takes 3 reference pictures; this request has 4: 2 of the product, 1 of the cast and 1 of its own. The product\'s pictures always go.');
    expect(over).toContain('remove pictures from "images" (1), then show fewer people');
    models({ maxReferenceImages: 1 });
    const few = messages((await check(rt)).data)[0];
    expect(few).toContain('takes 1 reference picture, and the user gave 2 of the product (flask): every one of them goes');
    expect(few).toContain('never choose for them');
    models({ maxReferenceImages: 0 });
    const none = messages((await check(rt)).data)[0];
    expect(none).toContain('takes no reference pictures, so it cannot be shown the product');
    expect(none).toContain('a clip whose "firstFrame" is the user\'s picture or a still composed from it');
    // A generator of the user's own: the limit is not known, and the list says so.
    const own = await check({ ...rt, env: { ...rt.env, POPOST_GEN_CMD: 'my-tool' } });
    expect([own.code, messages(own.data, 'warning').join('\n')]).toEqual([0, expect.stringContaining('could not be read (the generator is a tool of your own)')]);
  });

  it('lets a clip start from a frame only when the frame is the real product, and warns about a generated frame and a long busy clip', async () => {
    const { rt, stub } = await setup();
    await rt.fs.writeFile(P + '/assets/drawn.png', HOST);
    await rt.fs.writeFile(P + '/assets/product/on-desk.png', HOST);
    await writeSheet(rt, [flask({ stills: [{ file: 'assets/product/on-desk.png', sha256: sha256(HOST), made: 'the user\'s front picture placed on a desk ground, product pixels unchanged' }] })]);
    const from = (firstFrame: string): Json => ({ file: 'assets/open.mp4', prompt: 'the flask stands on a desk, the camera pushes in', seconds: 5, cast: [], products: ['flask'], firstFrame });
    await rt.fs.writeFile(P + '/assets/other.png', tinyPng([1, 2, 3], 320));
    await list(rt, [from('assets/other.png')]);
    expect(messages((await check(rt)).data)[0]).toContain('neither one of the user\'s pictures nor a still composed from one');
    for (const frame of ['assets/product/flask-01.png', 'assets/product/on-desk.png', 'assets/drawn.png']) {
      await list(rt, [from(frame)]);
      // drawn.png has the bytes of the registered still: it is the same picture under another name.
      expect((await check(rt)).code).toBe(0);
    }
    stub.set('GET', '/videos/models', () => ok({ models: [{ ...MODEL, frames: false }], default: 'video-a' }));
    expect(messages((await check(rt)).data)[0]).toContain('takes no first frame');
    expect(JSON.stringify((await check(rt)).data.problems)).toContain('ask the user whether to use a model that popost video generate --models lists with \\"frames\\": true (set POPOST_VIDEO_MODEL only to a model the user names)');
    stub.set('GET', '/videos/models', () => ok({ models: [MODEL], default: 'video-a' }));
    await list(rt, [
      { file: 'assets/a.mp4', prompt: 'a hand lifts the flask, then unscrews the cap, then drinks', seconds: 12, cast: [], products: ['flask'] },
      { file: 'assets/b.mp4', prompt: 'the hand puts the flask down', seconds: 5, cast: [], products: ['flask'], continues: 'assets/a.mp4' },
    ]);
    const advice = await check(rt);
    expect(advice.code).toBe(0);
    const said = messages(advice.data, 'warning').join('\n');
    expect(said).toContain('[0].prompt This 12 s clip handles the product (flask) in 3 or more actions');
    expect(said).toContain('[1].continues This clip shows the product (flask) and starts from the last frame of "assets/a.mp4", a generated frame');
  });
});

describe('a paid run with a product sheet', () => {
  const requests = [
    { file: 'assets/hold.mp4', prompt: 'a hand lifts the flask from a desk and turns it to the camera', seconds: 5, cast: [], products: ['flask'] },
    { file: 'assets/pour.mp4', prompt: 'the cap of the flask is unscrewed and steam rises', seconds: 5, cast: [], products: ['flask'] },
    { file: 'assets/street.mp4', prompt: 'a wet street at dusk', seconds: 5, cast: [], products: [] },
  ];
  const materials = (rt: TestRuntime, ...more: string[]) => cli(rt, 'video', 'materials', P + '/requests.json', '--out', P, ...more);
  /** These runs are about the reference pictures: the inputs gate (inputs.test.ts) is passed as a batch nobody watches. */
  const SEEN = ['--unattended', 'a test of the reference order'];

  it('prices the list, stops before paying until the inferred facts are confirmed, then sends every product clip with the user\'s pictures and the same block', async () => {
    const { rt, stub, api } = await setup();
    await writeSheet(rt);
    await list(rt, requests);
    const priced = await materials(rt, '--no-anchor');
    expect(priced.code).toBe(3);
    expect(messages(priced.data, 'warning').join('\n')).toContain('has not confirmed');
    // Pricing uploads the references (a quote names them); the stopped run sends nothing more and pays nothing.
    const before = stub.requests.length;
    const stopped = await materials(rt, '--no-anchor', '--confirm', '--max-credits', '100');
    expect([stopped.code, api.balance, stub.calls('POST', '/videos/generations').length, stub.requests.length - before]).toEqual([3, 500, 0, 1]);
    expect(stopped.data.confirm.reason).toBe('inputs');
    expect(stopped.data.next).toContain('Nothing was made or charged');

    // One answer for the inputs and for what was read from the product picture.
    await cli(rt, 'video', 'inputs', 'show', P, '--requests', P + '/requests.json', '--no-anchor');
    await cli(rt, 'video', 'inputs', 'confirm', P, '--quote', 'yes');
    expect((await sheetOf(rt)).confirmation).toMatchObject({ by: 'user', quote: 'yes' });
    const made = await materials(rt, '--no-anchor', '--confirm', '--max-credits', '100');
    expect(made.data).toMatchObject({ ok: true, made: 3, chargedCredits: 75 });
    // The user's two pictures were uploaded as they are, once each by content, and each product clip references both.
    const uploaded = stub.calls('POST', '/videos/uploads').map((q) => q.json?.sha256);
    expect(new Set(uploaded)).toEqual(new Set([sha256(FRONT), sha256(BACK)]));
    const sent = stub.calls('POST', '/videos/generations').map((q) => q.json as Json);
    const body = productBody((await sheetOf(rt)).products[0] as Product);
    const block = productBlock((await sheetOf(rt)).products[0] as Product, [1, 2]);
    const product = sent.filter((b) => String(b.prompt).includes('flask'));
    expect(product.length).toBe(2);
    for (const b of product) {
      expect(b.references.images.length).toBe(2);
      expect(String(b.prompt)).toContain(block);
    }
    expect(product.map((b) => String(b.prompt).split(body).length - 1)).toEqual([1, 1]);
    const street = sent.find((b) => String(b.prompt).startsWith('a wet street')) as Json;
    expect([street.references, String(street.prompt).includes('Product "')]).toEqual([undefined, false]);
    // Each product clip keeps what it was sent with; the clip without the product has no receipt.
    const receipt = JSON.parse(await rt.fs.readText(P + '/assets/hold.mp4.product.json')) as Json;
    expect(receipt.products[0]).toMatchObject({ id: 'flask', references: [1, 2], block, pictures: [{ file: 'assets/product/flask-01.png', sha256: sha256(FRONT) }, { file: 'assets/product/flask-02.png', sha256: sha256(BACK) }] });
    expect(await rt.fs.stat(P + '/assets/street.mp4.product.json')).toBeNull();
    // A sheet that changed since: the clip made before it is not passed off as made with it.
    const edited = JSON.parse(await rt.fs.readText(P + '/production/product.json')) as Json;
    edited.products[0].colour = { value: 'matte dark green body, brushed steel cap', from: 'user', quote: 'it is the green one' };
    await rt.fs.writeFile(P + '/production/product.json', JSON.stringify(edited));
    await cli(rt, 'video', 'product', 'confirm', P, '--quote', 'yes');
    const again = await materials(rt, '--no-anchor', '--confirm', '--max-credits', '100');
    expect(JSON.stringify(again.data.materials)).toContain('was not made with the product sheet as it stands');
    expect(api.balance).toBe(425);
  });

  it('keeps the product\'s pictures ahead of the cast\'s and the anchor: the anchor is left out with a note when the model has no room, and never speaks for the product', async () => {
    const { rt, stub } = await setup();
    await writeSheet(rt, [flask()], {});
    await cli(rt, 'video', 'product', 'confirm', P, '--quote', 'yes');
    await rt.fs.writeFile(P + '/assets/place.png', HOST);
    await list(rt, requests.slice(0, 2));
    const roomy = await materials(rt, '--anchor-image', P + '/assets/place.png', '--confirm', '--max-credits', '100', ...SEEN);
    expect(roomy.data).toMatchObject({ ok: true, made: 2 });
    const first = stub.calls('POST', '/videos/generations')[0]?.json as Json;
    expect(first.references.images.length).toBe(3);
    expect(String(first.prompt)).toContain('@image3 shows who or what stays the same');
    expect(String(first.prompt)).toContain('The product follows its own pictures named above, not @image3.');

    const tight = await setup();
    await writeSheet(tight.rt, [flask()], {});
    await cli(tight.rt, 'video', 'product', 'confirm', P, '--quote', 'yes');
    await tight.rt.fs.writeFile(P + '/assets/place.png', HOST);
    await list(tight.rt, requests.slice(0, 2));
    tight.stub.set('GET', '/videos/models', () => ok({ models: [{ ...MODEL, maxReferenceImages: 2 }], default: 'video-a' }));
    const full = await materials(tight.rt, '--anchor-image', P + '/assets/place.png', '--confirm', '--max-credits', '100', ...SEEN);
    expect(full.data).toMatchObject({ ok: true, made: 2 });
    expect((full.data.notes as string[]).join('\n')).toContain('assets/hold.mp4: made without the anchor picture: the video model takes 2 reference pictures');
    for (const q of tight.stub.calls('POST', '/videos/generations')) {
      expect((q.json as Json).references.images.length).toBe(2);
      expect(String((q.json as Json).prompt)).not.toContain('stays the same');
    }
    // The product's own picture given as the anchor is not sent twice.
    const same = await setup();
    await writeSheet(same.rt, [flask()], {});
    await cli(same.rt, 'video', 'product', 'confirm', P, '--quote', 'yes');
    await list(same.rt, requests.slice(0, 2));
    await same.rt.fs.writeFile('/work/given-front.png', FRONT);
    await materials(same.rt, '--anchor-image', '/work/given-front.png', '--confirm', '--max-credits', '100', ...SEEN);
    expect(same.stub.calls('POST', '/videos/generations').map((q) => (q.json as Json).references.images.length)).toEqual([2, 2]);
  });
});
