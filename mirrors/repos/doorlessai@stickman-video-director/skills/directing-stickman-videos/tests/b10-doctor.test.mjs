import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT} from '../scripts/autopilot-core.mjs';

function doctor(t, missing, style='B10', python='python3') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b10-check-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  for (const name of missing) fs.writeFileSync(path.join(dir, name+'.py'), 'raise ImportError("test")');
  const p = spawnSync(process.execPath, [path.join(ROOT,'scripts/autopilot.mjs'),
    'doctor','--style',style,'--python',python],
    {cwd:dir, encoding:'utf8', env:{...process.env, PYTHONPATH:dir}});
  assert.ok(p.stdout, p.stderr);
  return {status:p.status,...JSON.parse(p.stdout)};
}

test('B10 checks both drawing dependencies and loads its actual captions', t => {
  for (const [module, check] of [['PIL','b10_pillow'], ['numpy','b10_numpy']]) {
    const r = doctor(t, [module]);
    assert.equal(r.status, 1);
    assert.equal(r.checks.b10_python, true);
    assert.equal(r.checks[check], false);
    if (module==='PIL') assert.equal(r.checks.b10_captions, false);
  }
});

test('B10 honors the selected interpreter and leaves other doctor checks alone', t => {
  const r = doctor(t, [], 'B10', 'missing-b10-interpreter-for-test');
  assert.equal(r.status, 1);
  assert.equal(r.checks.b10_python, false);
  const common = doctor(t, ['PIL','numpy'], 'B1');
  assert.equal(common.b10, undefined);
  assert.equal(common.checks.b10_python, undefined);
  assert.equal(common.status, 0);
});

test('B10 picture production does not require SciPy', t => {
  const r = doctor(t, ['scipy']);
  assert.equal(r.status, 0);
  assert.equal(r.checks.b10_captions, true);
  assert.equal(r.b10.scipy_audio, false);
});
