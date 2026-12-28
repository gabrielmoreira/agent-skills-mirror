import test from 'node:test';
import assert from 'node:assert/strict';
import {studioRange} from '../scripts/b6-studio.mjs';

test('Studio 62 limits only the requested preview to whole frames', () => {
  const range = n => studioRange('preview', ['scene', '--seconds', n], 4);
  assert.deepEqual(range('1'), {kind:'preview-short',frames:30,end:1});
  assert.deepEqual(range('1.02'), {kind:'preview-short',frames:31,end:31/30});
  const full = {kind:'preview',frames:120,end:4};
  assert.deepEqual(range('4'), full);
  assert.deepEqual(range('20'), full);
  assert.deepEqual(studioRange('preview', ['scene'], 4), full);
  assert.deepEqual(studioRange('render', ['scene'], 4), {...full,kind:'render'});
});

test('Studio 62 refuses ambiguous limits and partial delivery', () => {
  for (const value of ['', '-1', '0', '0.01', 'Infinity', 'NaN', 'no']) {
    assert.throws(() => studioRange('preview', ['--seconds', value], 4), /--seconds/);
  }
  for (const args of [['--seconds'], ['--seconds=1'], ['--seconds','1','--seconds','2']]) {
    assert.throws(() => studioRange('preview', args, 4), /--seconds/);
  }
  assert.throws(() => studioRange('render', ['--seconds','1'], 4), /preview only/);
});
