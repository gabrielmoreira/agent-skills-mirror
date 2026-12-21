import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {alignPhrases,speechTimeline} from '../scripts/b-speech-timing.mjs';
import {artBrief} from '../scripts/b-art-direction.mjs';
import {recordArt,verifyArt} from '../scripts/b-art-result.mjs';
import {cutoutOuterBackground} from '../scripts/b-cutout.mjs';
import {loadB5Host} from '../scripts/b5-caption-rig-kit.mjs';
import {createCanvas} from '@napi-rs/canvas';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('Unicode, percentages, real boundary splits and one rounding step',()=>{
 const lines=['天黑了。','电量25%。','A white-gloved hand','night-shift'].map(text=>({text}));
 const words=['天黑','了','电量','25%','A','white','gloved','hand','night-shift'].map((word,i)=>({word,start:i+.8671,end:i+1.8671}));
 words[1].end+=.0008;
 const r=speechTimeline(lines,words,21.765792);
 assert.equal(r.shots.at(-1).end,21.765792);
 assert.deepEqual(r.captions.map(c=>c.start),[.867,2.867,4.867,8.867]);
 assert.equal(r.captions[0].end,r.captions[1].start);
 assert.throws(()=>alignPhrases(lines,words.slice(0,-1)));
 assert.throws(()=>alignPhrases(lines.slice(0,-1),words));
 assert.throws(()=>alignPhrases([{text:'天'},{text:'黑'}],words.slice(0,1)));
 words[1].end+=.05; assert.throws(()=>speechTimeline(lines,words,21.765792));
});
test('B8 routing removes optional overview only',()=>{
 const dir=path.join(root,'assets/b8/olympian-pantheon-v1');
 const pics=fs.readdirSync(dir,{recursive:true}).filter(f=>/athena-palace-sheet\.jpg|olympian-pantheon-board\.jpg|poseidon.*\.jpg/.test(f));
 const refs=['athena','olympian','poseidon'].map(a=>path.join(dir,pics.find(x=>path.basename(x).startsWith(a))));
 const spec={style:'B8',asset:'character',prompt:'two figures',references:refs,suggest:true};
 assert.equal(artBrief(spec).references.length,4);
 const r=artBrief({...spec,maxRefs:3});assert.equal(r.references.length,3);
 assert.equal(r.reference_routing.filter(x=>x.role==='character.references').length,2);
 assert.throws(()=>artBrief({...spec,maxRefs:2}),/capacity/);
});
test('B8 exact prepared prop, host tool alias and filename/source proof',async t=>{
 const project=fs.mkdtempSync(path.join(os.tmpdir(),'b8-adapter-'));
 t.after(()=>fs.rmSync(project,{recursive:true,force:true}));
 const style='B8',asset='prop',spec={style,asset,project,receipt:'receipt.json'};
 const c=createCanvas(120,100),ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,120,100);ctx.fillStyle='#391c10';ctx.fillRect(11,21,36,35);
 const image=path.join(project,'unit.png'),prepared=path.join(project,'out.png'),brief=path.join(project,'brief.json');
 fs.writeFileSync(image,c.toBuffer('image/png'));
 await cutoutOuterBackground(fs.readFileSync(image),prepared,{asset,style,evidence:true});
 fs.writeFileSync(brief,JSON.stringify(artBrief({style,asset,prompt:'unit test only',suggest:true})));
 const args={...spec,image,prepared,brief,tool:'image-generator'};
 assert.throws(()=>recordArt(args),/artifact ID/);
 const externalUse=path.join(project,'external.json');
 fs.writeFileSync(externalUse,JSON.stringify({authorization_ref:'TEST fixture only',uploaded_reference_count:9,cost_usd:null}));
 const data={...args,resultId:'technical-fixture-only',model:'offline-test-only',externalUse};
 assert.throws(()=>recordArt(data),/reference count/);
 fs.writeFileSync(externalUse,JSON.stringify({authorization_ref:'TEST fixture only',uploaded_reference_count:0,cost_usd:null}));
 recordArt(data);
 execFileSync('python3',['-B','-c',`import sys,json
from pathlib import Path
import b8_art_source as art
base=Path(sys.argv[1])
stamp=json.loads((base/'receipt.json').read_text())
asset=dict(kind='prop',path='out.png',sha256=stamp['prepared']['sha256'])
plan=dict(assets=dict(prop=asset),characters=[],shots=[dict(id='probe',characters=[],layers=[dict(asset='prop')])])
asset['art_source']=art.binding(base,plan,'prop','receipt.json')
assert len(asset['art_source']['crop'])==4 and not art.errors(plan,base,production=True)
plan['shots'][0].update(characters=['test'],keypose_assets=['prop'])
assert art.errors(plan,base,production=True)
plan['shots'][0].update(characters=[],keypose_assets=[])
asset['art_source']['crop'][0]+=1
assert art.errors(plan,base,production=True)`,project],{cwd:path.join(root,'scripts')});
 assert.equal(verifyArt({...spec,image:prepared}).visual_acceptance,'not_reviewed');
 fs.appendFileSync(prepared,'tamper');assert.throws(()=>verifyArt({...spec,image:prepared}));
});
test('B5 head preloading, blanks and masks',async()=>{
 const c=createCanvas(120,120),ctx=c.getContext('2d');
 await assert.rejects(loadB5Host({closed:c.toBuffer('image/png'),masked:true}));
 ctx.fillRect(10,10,100,100);const closed=c.toBuffer('image/png');
 await assert.rejects(loadB5Host({closed}),/mouth/);
 const host=await loadB5Host({closed,masked:true});assert.equal(host.closed,host.open);
 const q=await loadB5Host({closed,mouth:{x:.41,y:.68,width:.09}});assert.equal(q.mid.width,q.closed.width);
});

