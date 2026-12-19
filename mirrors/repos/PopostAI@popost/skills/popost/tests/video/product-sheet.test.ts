/**
 * The product sheet of a selling video (production/product.json): what `popost video product init|check|confirm`
 * write and refuse, and the block every request that shows the product is sent with. In memory, nothing is paid.
 */
import { describe, expect, it } from 'vitest';
import { sha256 } from '../../src/core/util';
import { mentions, withProducts, type ProductRequest } from '../../src/video/product/requests';
import { confirmLine, inferredFacts, productBlock, productBody, readProductSheet, type Product } from '../../src/video/product/sheet';
import { cli, type Json } from '../image-helpers';
import { BACK, fact, flask, FRONT, LOOKED, messages, P, setup, sheetOf, writeSheet } from './product-fixtures';

describe('the product sheet', () => {
  it('init copies the user\'s pictures unchanged, writes the skeleton, and check lists every fact still to fill', async () => {
    const { rt } = await setup();
    await rt.fs.writeFile('/work/given/front.png', FRONT);
    await rt.fs.writeFile('/work/given/back.png', BACK);
    const made = await cli(rt, 'video', 'product', 'init', '/work/q', '--picture', '/work/given/front.png', '--picture', '/work/given/back.png', '--id', 'flask');
    expect(made.data).toMatchObject({ ok: true, product: 'flask', pictures: ['assets/product/flask-01.png', 'assets/product/flask-02.png'] });
    expect(sha256(await rt.fs.readFile('/work/q/assets/product/flask-02.png'))).toBe(sha256(BACK));
    // A second run with a picture it has keeps one entry.
    await cli(rt, 'video', 'product', 'init', '/work/q', '--picture', '/work/given/front.png', '--id', 'flask');
    const checked = await cli(rt, 'video', 'product', 'check', '/work/q');
    expect(checked.code).toBe(2);
    const wrong = messages(checked.data).join('\n');
    for (const key of ['names', 'constant', 'what.value', 'label.value', 'shape.value', 'size.value', 'sizeAnchor.value', 'colour.value', 'use.value', 'material.value', 'parts.value']) expect(wrong).toContain('products[0].' + key);
    // Nobody has looked at the pictures yet: each is refused until someone says there is no face in it.
    const unseen = (checked.data.problems as Json[]).filter((p) => String(p.at).includes('pictures'));
    expect(unseen.map((p) => p.at)).toEqual(['products[0].pictures[0].face', 'products[0].pictures[1].face']);
    expect(unseen[0].message).toContain('never sent to a video model');
    expect(unseen[0].fix).toContain('--box x,y,width,height');
    expect(unseen[0].fix).toContain('ask the user');
    await cli(rt, 'video', 'product', 'crop', '/work/q', '--picture', 'assets/product/flask-01.png', '--no-face-confirmed', 'agent');
    // The user's own answer needs their words.
    expect((await cli(rt, 'video', 'product', 'crop', '/work/q', '--picture', 'assets/product/flask-02.png', '--no-face-confirmed', 'user')).code).toBe(2);
    await cli(rt, 'video', 'product', 'crop', '/work/q', '--picture', 'assets/product/flask-02.png', '--no-face-confirmed', 'user', '--note', 'no one is in it');
    const looked = await cli(rt, 'video', 'product', 'check', '/work/q');
    expect((looked.data.problems as Json[]).filter((p) => String(p.at).includes('pictures'))).toEqual([]);
    const kept = JSON.parse(await rt.fs.readText('/work/q/production/product.json')) as Json;
    expect(kept.products[0].pictures[1].face).toMatchObject({ none: true, by: 'user', note: 'no one is in it' });
  });

  it('a list that shows the product is refused while a picture of it has not been looked at for a face', async () => {
    const { rt, stub } = await setup();
    await writeSheet(rt, [flask({ pictures: [{ file: 'assets/product/flask-01.png', sha256: sha256(FRONT) }] })]);
    await rt.fs.writeFile(P + '/requests.json', JSON.stringify([{ file: 'assets/hold.mp4', prompt: 'a hand lifts the flask', seconds: 5, cast: [], products: ['flask'] }]));
    const before = stub.requests.length;
    const paid = await cli(rt, 'video', 'materials', P + '/requests.json', '--out', P, '--confirm', '--max-credits', '100');
    expect(paid.code).toBe(2);
    expect(messages(paid.data).join('\n')).toContain('pictures[0].face');
    // Nothing of the picture left the machine: no upload, no quote.
    expect(stub.requests.slice(before).filter((r) => r.path.includes('/videos/uploads') || r.path.includes('/videos/quote'))).toEqual([]);
  });

  it('refuses a picture that is missing, changed or outside the project, a user fact without their words, and names two products share', async () => {
    const { rt } = await setup();
    const problemsOf = async (products: Json[]): Promise<string> => { await writeSheet(rt, products); return (await readProductSheet(rt, P)).problems.filter((p) => p.level === 'error').map((p) => p.at + ' ' + p.message).join('\n'); };
    expect(await problemsOf([flask()])).toBe('');
    expect(await problemsOf([flask({ pictures: [{ file: 'assets/product/none.png', sha256: sha256(FRONT), face: LOOKED }] })])).toContain('does not exist');
    expect(await problemsOf([flask({ pictures: [{ file: '../front.png', sha256: sha256(FRONT), face: LOOKED }] })])).toContain('outside the project');
    expect(await problemsOf([flask({ pictures: [{ file: 'assets/product/flask-01.png', sha256: sha256(BACK), face: LOOKED }] })])).toContain('its bytes changed');
    expect(await problemsOf([flask({ pictures: [] })])).toContain('at least one picture');
    expect(await problemsOf([flask({ what: { value: 'a flask', from: 'user' } })])).toContain('without their words');
    expect(await problemsOf([flask({ size: { value: 'about 24 cm', from: 'picture', quote: 'x' } })])).toContain('carries a quote');
    expect(await problemsOf([flask({ quantity: fact('a few') })])).toContain('quantity starts with how many');
    expect(await problemsOf([flask({ shape: undefined })])).toContain('products[0].shape');
    const twin = flask({ id: 'flask-red', pictures: [{ file: 'assets/product/flask-02.png', sha256: sha256(BACK), face: LOOKED }] });
    const both = await problemsOf([flask({ pictures: [{ file: 'assets/product/flask-01.png', sha256: sha256(FRONT), face: LOOKED }] }), twin]);
    expect(both).toContain('Two products are called "Northwind"');
    await writeSheet(rt, [flask({ size: fact('quite small'), constant: ['no straw'] })]);
    expect((await readProductSheet(rt, P)).problems.map((p) => p.level + ' ' + p.at)).toEqual(['warning products[0].constant[0]', 'warning products[0].size.value']);
  });

  it('builds the same block from the same sheet, names where the pictures are, and says everything as what is there', async () => {
    const { rt } = await setup();
    await writeSheet(rt);
    const p = (await sheetOf(rt)).products[0] as Product;
    const body = productBody(p);
    expect(productBody(JSON.parse(JSON.stringify(p)) as Product)).toBe(body);
    expect(body).toBe('It is a Northwind 500 ml insulated steel flask. Printed on it, exactly: "NORTHWIND 500". Shape: a straight cylinder with a short shoulder and a flat screw cap, about 3.5 times as tall as wide. Size: about 24 cm tall and 7 cm wide; a little longer than an adult hand, held in one hand with the fingers closing round it. Colour and material: matte dark blue body, brushed steel cap and base ring; powder-coated steel, matte. Parts: the cap unscrews anticlockwise and comes off whole; there is no straw or button. How it is used: unscrew the cap, drink from the open neck, screw the cap back on. Count: 1 flask. The same in every frame: the screw cap with its steel loop stays on unless it is being opened; the wordmark runs down the front. Wherever it appears it is this exact item from the first frame to the last, with the same outline, proportions, size against the hand and body, printed text, colours, parts and count.');
    expect(productBlock(p, [2, 3])).toBe('Product "flask": @image2 and @image3 are the user\'s own pictures of it. Take the product from them and nothing else that is in those pictures (a person, a background, text on a screen). ' + body);
    expect(productBlock(p, [1])).toContain('@image1 is the user\'s own picture of it. Take the product from it and');
    expect(productBlock(p, [])).toBe('Product "flask": it is the product in the first frame of this clip. ' + body);
    expect(productBody({ ...p, label: { value: 'none', from: 'picture' } })).toContain('Nothing is printed on it.');
    // Two clips of one product get the same body whatever else each brings.
    const lift: ProductRequest & { prompt: string } = { file: 'assets/a.mp4', prompt: 'a hand lifts the flask', products: ['flask'] };
    const a = withProducts(lift, await sheetOf(rt));
    const b = withProducts({ file: 'assets/b.mp4', prompt: 'the flask on a desk', products: ['flask'], images: ['assets/desk.png'] }, await sheetOf(rt));
    expect(a?.request.images).toEqual(['assets/product/flask-01.png', 'assets/product/flask-02.png']);
    expect(b?.request.images).toEqual(['assets/desk.png', 'assets/product/flask-01.png', 'assets/product/flask-02.png']);
    expect(b?.receipt.products[0]?.references).toEqual([2, 3]);
    expect(a?.request.prompt.endsWith(body) && b?.request.prompt.endsWith(body)).toBe(true);
    expect(withProducts({ file: 'assets/c.mp4', prompt: 'a street', products: [] }, await sheetOf(rt))).toBeUndefined();
    expect(mentions('She holds two Flasks up', p)).toBe('flask');
    expect(mentions('a flashlight on a shelf', p)).toBeUndefined();
  });

  it('marks what was inferred, asks the user in one line, and binds their answer to those facts', async () => {
    const { rt } = await setup();
    await writeSheet(rt);
    const sheet = await sheetOf(rt);
    expect(inferredFacts(sheet).map((f) => f.fact)).toEqual(['label', 'shape', 'size', 'sizeAnchor', 'colour', 'use', 'quantity', 'material', 'parts']);
    expect(confirmLine(sheet)).toContain('use: unscrew the cap, drink from the open neck, screw the cap back on (from how such a product is used)');
    const open = await cli(rt, 'video', 'product', 'check', P);
    expect(open.data).toMatchObject({ ok: true, confirmation: 'open', confirm: confirmLine(sheet), products: [{ id: 'flask', block: productBlock(sheet.products[0] as Product, [1, 2]) }] });
    expect((await cli(rt, 'video', 'product', 'confirm', P)).code).toBe(2);
    expect((await cli(rt, 'video', 'product', 'confirm', P, '--quote', 'yes, that is my flask')).data).toMatchObject({ ok: true, confirmation: 'confirmed', facts: 9 });
    expect((await cli(rt, 'video', 'product', 'check', P)).data.confirmation).toBe('confirmed');
    // A fact edited after the answer is asked about again.
    const edited = JSON.parse(await rt.fs.readText(P + '/production/product.json')) as Json;
    edited.products[0].size.value = 'about 30 cm tall and 7 cm wide';
    await rt.fs.writeFile(P + '/production/product.json', JSON.stringify(edited));
    expect((await cli(rt, 'video', 'product', 'check', P)).data.confirmation).toBe('open');
    expect((await cli(rt, 'video', 'product', 'confirm', P, '--unattended', 'the batch owner asked for no questions')).data.confirmation).toBe('unattended');
    expect(String((await cli(rt, 'video', 'product', 'check', P)).data.note)).toContain('never confirmed by the user');
  });
});
