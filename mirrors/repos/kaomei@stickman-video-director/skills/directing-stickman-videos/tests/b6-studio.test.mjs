import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT,hashFile} from '../scripts/autopilot-core.mjs';
import {installedWorkflow} from '../scripts/b-style-workflow.mjs';
import {styleCheck} from '../scripts/b-style-check.mjs';

for(const ratio of ['16:9','9:16'])test('B6 default Studio • '+ratio,t=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'studio-62-'));
  t.after(()=>fs.rmSync(d,{recursive:true,force:true}));
  const cli=(...a)=>spawnSync(process.execPath,[path.join(ROOT,'scripts/autopilot.mjs'),...a],{cwd:d,encoding:'utf8'});
  const s=styleCheck({style:'B6',ratio});
  assert.equal(s.checks.engine,'b6-studio-62');
  assert.equal(s.checks.captions.lines,1);
  assert.deepEqual(s.references.map(r=>path.basename(r.file)),['rock.mp4','beam.mp4','zip.mp4']);
  assert.ok(s.references.every(r=>r.ratio==='9:16'&&hashFile(r.file)===r.sha256));
  const workflow=installedWorkflow({style:'B6',ratio});
  const ids=workflow.commands.map(c=>c.id);
  for(const [i,v] of ['init','preflight','probe','preview','preview-check-review','approve','render','render-check-review','render-verify'].entries()){
    assert.ok(ids.indexOf(v)>=i);
  }
  assert.equal(workflow.quality_verified,false);
  assert.ok(fs.existsSync(workflow.production.example));
  const project=path.join(d,'test');
  fs.writeFileSync(path.join(d,'script.txt'),'A kite fell.');
  const r=cli('simulate',project,'--style','B6','--script','script.txt','--ratio',ratio);
  assert.equal(r.status,0,r.stderr);
  const p=JSON.parse(fs.readFileSync(path.join(project,'project.json')));
  assert.equal(p.renderer,'b6-studio-62');
  assert.equal(p.test_only,true);
  assert.equal(p.ratio,ratio);
  const route=installedWorkflow({style:'B6',ratio,project});
  assert.ok(route.commands.some(c=>c.id==='preview-verify'&&c.argv.includes('local_preview')));
  assert.ok(!route.commands.some(c=>c.argv.includes('render')||c.argv.includes('approve')));
  assert.throws(()=>installedWorkflow({style:'B6',ratio:ratio==='16:9'?'9:16':'16:9',project}));
  assert.notEqual(cli('render',project).status,0);
  assert.notEqual(cli('preview',project).status,0);
});
