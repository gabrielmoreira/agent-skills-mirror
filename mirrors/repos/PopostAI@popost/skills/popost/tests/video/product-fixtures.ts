/**
 * What the tests of the user's product share: a product sheet of a flask read from two pictures, and a project in
 * memory whose generator is the built-in one, run in this process against the in-memory popost.ai.
 */
import { sha256 } from '../../src/core/util';
import { run } from '../../src/main';
import type { LocalPrograms, Runtime } from '../../src/runtime';
import type { TestRuntime } from '../../src/testing/memory';
import { readProductSheet, type ProductSheet } from '../../src/video/product/sheet';
import { cli, tinyPng, type Json } from '../image-helpers';
import { scene } from './video-api-fake';

export const P = '/work/p';
// Pictures a video model takes as they are (below 300 px they are fitted first: generate/picture-fit.ts).
export const FRONT = tinyPng([20, 90, 160], 320);
export const BACK = tinyPng([160, 90, 20], 320);
export const HOST = tinyPng([180, 140, 120], 320);

/** Someone looked at the picture and saw no person's face in it. */
export const LOOKED = { none: true, by: 'agent' };

export const fact = (value: string, from: 'user' | 'picture' | 'usage' = 'picture') => ({ value, from, ...(from === 'user' ? { quote: 'the user said: ' + value } : {}) });

/** A flask, read from two pictures: its capacity is the user's, the rest inferred. */
export const flask = (more: Json = {}): Json => ({
  id: 'flask', names: ['Northwind', 'flask', 'bottle'],
  pictures: [{ file: 'assets/product/flask-01.png', sha256: sha256(FRONT), face: LOOKED }, { file: 'assets/product/flask-02.png', sha256: sha256(BACK), face: LOOKED }],
  constant: ['the screw cap with its steel loop stays on unless it is being opened', 'the wordmark runs down the front'],
  what: fact('a Northwind 500 ml insulated steel flask', 'user'),
  label: fact('NORTHWIND 500'),
  shape: fact('a straight cylinder with a short shoulder and a flat screw cap, about 3.5 times as tall as wide'),
  size: fact('about 24 cm tall and 7 cm wide'),
  sizeAnchor: fact('a little longer than an adult hand, held in one hand with the fingers closing round it'),
  colour: fact('matte dark blue body, brushed steel cap and base ring'),
  material: fact('powder-coated steel, matte'),
  parts: fact('the cap unscrews anticlockwise and comes off whole; there is no straw or button'),
  use: fact('unscrew the cap, drink from the open neck, screw the cap back on', 'usage'),
  quantity: fact('1 flask'),
  ...more,
});

export const setup = async (env: Record<string, string | undefined> = {}) => {
  const s = await scene(env);
  const none = new Uint8Array();
  let dirs = 0;
  const programs: LocalPrograms = {
    parallelism: 1,
    tempDir: async (prefix) => { const dir = '/tmp/' + prefix + ++dirs; await s.rt.fs.mkdir(dir); return dir; },
    run: async (argv, options = {}) => {
      if (argv.slice(0, 3).join(' ') !== 'popost video generate') return { code: 1, stdout: none, stderr: argv[0] + ' is not run in this test' };
      const out: string[] = [], said: string[] = [];
      const inner: Runtime = { ...s.rt, env: { ...s.rt.env, ...options.env }, stdout: (t) => void out.push(t), stderr: (t) => void said.push(t) };
      const code = await run(argv.slice(1), inner);
      return { code, stdout: new TextEncoder().encode(out.join('')), stderr: said.join('') };
    },
  };
  const rt: TestRuntime = { ...s.rt, programs, env: { ...s.rt.env, POPOST_GEN_CMD: 'popost video generate' } };
  await rt.fs.writeFile(P + '/assets/product/flask-01.png', FRONT);
  await rt.fs.writeFile(P + '/assets/product/flask-02.png', BACK);
  return { ...s, rt };
};

export const writeSheet = (rt: TestRuntime, products: Json[] = [flask()], more: Json = {}) => rt.fs.writeFile(P + '/production/product.json', JSON.stringify({ version: 1, products, ...more }));
export const list = (rt: TestRuntime, requests: Json[]) => rt.fs.writeFile(P + '/requests.json', JSON.stringify(requests));
export const check = (rt: TestRuntime) => cli(rt, 'video', 'materials', P + '/requests.json', '--out', P, '--check');
export const messages = (data: Json, level = 'error'): string[] => (data.problems as Json[]).filter((p) => p.level === level).map((p) => p.at + ' ' + p.message + ' ' + p.fix);
export const sheetOf = async (rt: TestRuntime): Promise<ProductSheet> => (await readProductSheet(rt, P)).sheet as ProductSheet;
