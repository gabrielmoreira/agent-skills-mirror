import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dependencies, prepareNode} from '../scripts/b-setup.mjs';
import {profile, environment} from '../scripts/b-environment.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const canvas='@napi-rs/canvas';
function scratch(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'setup-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('every B route declares only the selected drawing, audio and interpreter dependencies',()=>{
  for(let i=1;i<=15;i++) {
    const spec=dependencies('B'+i);
    assert.deepEqual(spec.node,[6,8,14,15].includes(i)?[]:[11,12,13].includes(i)?[canvas]:[canvas,'sharp']);
    assert.equal(!!spec.pip,[3,6,7,8,9,10,11,12,13,14,15].includes(i));
    assert.equal(!!spec.pip?.some(s=>s.startsWith('skia-python==')),i===15);
    assert.equal(!!spec.pip?.some(s=>s.startsWith('scipy')),[8,11,13,14,15].includes(i));
    assert.ok(!spec.pip?.some(s=>s.startsWith('edge-tts')));
  }
  assert.deepEqual(dependencies('B12').pip,[]);
  assert.match(dependencies('edge').pip[0],/^edge-tts/);
  assert.equal(environment('B7'),environment('B9'));
  assert.equal(environment('B11'),environment('B13'));
  assert.throws(()=>profile('../B15'));
});
test('B6 stays on the pinned studio route unless legacy is explicitly selected',()=>{
  assert.ok(dependencies('B6').pip.some(s=>s.startsWith('wgpu==')));
  assert.ok(dependencies('B6',true).pip.some(s=>s.startsWith('opencv-python-headless')));
  assert.notEqual(environment('B6'),environment('B6',true));
});
test('setup rejects unknown routes and preserves an explicit interpreter without downloading',t=>{
  const home=scratch(t);
  function run(...args) {
    return spawnSync(process.execPath,['scripts/autopilot.mjs','setup','--style',...args],{
      cwd:root,encoding:'utf8',env:{...process.env,HOME:home,USERPROFILE:home,PIP_NO_INDEX:'1',npm_config_offline:'true'}
    });
  }
  for(const args of [['A1'],['B16'],['B15','--engine','legacy']]) {
    const r=run(...args,'--install');
    assert.notEqual(r.status,0);
    assert.match(r.stderr,/B1\.\.B15/);
  }
  const args=['B15','--python',path.join(home,'absent')];
  const check=run(...args);
  assert.notEqual(check.status,0);
  const report=JSON.parse(check.stdout);
  assert.equal(report.ok,false);
  assert.deepEqual(report.installed,[]);
  assert.ok(report.pythonMissing.some(s=>s.includes('skia-python')));
  assert.notEqual(run(...args,'--install').status,0);
  assert.ok(!fs.existsSync(path.join(home,'.local','share','directing-stickman-videos')));
});
test('npm staging refuses to modify linked node_modules',{skip:process.platform==='win32'},t=>{
  const home=scratch(t), shared=scratch(t);
  fs.symlinkSync(shared,path.join(home,'node_modules'),'dir');
  assert.throws(()=>prepareNode(home,['sharp']),{code:'EEXIST'});
  assert.deepEqual(fs.readdirSync(shared),[]);
});
