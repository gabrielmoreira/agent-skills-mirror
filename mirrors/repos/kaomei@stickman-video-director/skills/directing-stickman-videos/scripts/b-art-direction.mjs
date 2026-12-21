import {requiredArt} from './b-required-art.mjs';
// Local preparation only. Never upload references or select a provider here.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {ROOT,hashFile} from './autopilot-core.mjs';
import {verifyReference} from './b-style-check.mjs';
const profiles = JSON.parse(fs.readFileSync(path.join(ROOT,'references/b-style-profiles.json'),'utf8'));

export function artBrief({style,asset,prompt,references=[],suggest=false,maxRefs}) {
  if (!Object.hasOwn(profiles,style)) throw Error('Expected a B style');
  const {asset_prompts: prompts={},artwork=[],repair} = profiles[style];
  if (!Object.hasOwn(prompts,asset)) throw Error(style+' has no such image task. Follow its native workflow.');
  if (typeof prompt!=='string' || !prompt.trim() || prompt.startsWith('--')) throw Error('Describe this shot or asset');
  const anchors = artwork.map(verifyReference);
  const files = references.map(file=>{
    if (!file || file.startsWith('--') || !/\.(png|jpe?g|webp)$/i.test(file) || !fs.statSync(file).isFile())
      throw Error('Expected --reference IMAGE');
    return fs.realpathSync(file);
  });
  const hashes = files.map(hashFile);
  const has = ref=>hashes.includes(ref.sha256);
  if (style==='B8' && asset==='character' && !hashes.some(h=>!anchors.some(r=>r.sha256===h)))
    throw Error('Supply this character’s project turnaround via --reference and verify its identity');
  const required=requiredArt(style,asset,anchors,hashes);
  for (const ref of required) {
    if (has(ref)) continue;
    if (!suggest) throw Error('Missing required --reference '+ref.file);
    files.push(ref.file);
    hashes.push(ref.sha256);
  }
  if (style==='B4' && !anchors.some(has)) throw Error('Choose a relevant B4 drawing via --reference from style-check artwork');
  if(maxRefs!==undefined){
    const n=Number(maxRefs);
    if(!Number.isSafeInteger(n)||n<1)throw Error('Supply --max-refs as a positive integer');
    if(style==='B8'&&asset==='character'&&files.length>n){
      const idx=hashes.indexOf(anchors.find(r=>r.file.endsWith('/olympian-pantheon-board.jpg'))?.sha256);
      if(idx>=0){hashes.splice(idx,1);files.splice(idx,1);}
    }
    if(files.length>n)throw Error('Reference capacity exceeded before upload. Keep each identity and required style reference. Choose a capable provider with authorization.');
  }
  const routing=style==='B8'&&asset==='character'?files.map((file,i)=>{
    const family=anchors.some(a=>a.sha256===hashes[i]);
    const overview=anchors.some(a=>a.sha256===hashes[i]&&a.file.endsWith('/olympian-pantheon-board.jpg'));
    const athena=hashes[i]==='a6cef0b0ce5a24b7a6802c4f4fa16c3152a080f923c00f96499fe08c62c1be3a';
    const poses=hashes[i]==='653ff7ea784e5a4012f06b87797786fc6527b59217b15e4d6d7744a0195a4972';
    return {file,sha256:hashes[i],required:!overview,role:family?'drawing_family.references':'character.references',
      ...(poses?{whole_pose_candidates_ltrb:[[0,0,887,887],[887,0,1774,887]],check:'After removing only paper, inspect hair, staff, fingers, feet, alpha and visible RGB. Bind the exact source crop.'}:{}),
      usage:family?'style only':athena?'identity only, striped backing. Generate a separate whole pose':poses?'closed eyes left, startled right. Inspect each pose before use':'identity. Inspect backing and the whole pose before any approved crop'};

  }):undefined;
  const lock=profiles[style].style_lock;
  const prefix = (lock?fs.readFileSync(verifyReference(lock).file,'utf8').trim()+'\n\n':'')+prompts[asset]+'\n\n'+(profiles[style].asset_study?.[asset] ?? profiles[style].study.art)+'\n\n'
    +(profiles[style].asset_guards?.[asset]?profiles[style].asset_guards[asset]+'\n\n':'');
  const task = prompt.trim();
  const text = task.startsWith(prefix) ? task : prefix+task;
  return {prompt:text, references:files,reference_routing:routing, source_policy:profiles[style].source_policy, output_state:'brief_only', direction:{style,asset,
    prompt_sha256:crypto.createHash('sha256').update(text).digest('hex'),reference_sha256:hashes},
    repair, visual_acceptance:'not_reviewed'};
}
