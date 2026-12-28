import {motionReview} from './b6-camera.mjs';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT,FFMPEG,FFPROBE,probe,run,json,sha,hashFile,save} from './autopilot-core.mjs';
import {testRoot,testState,writeRuntime} from './b-simulation.mjs';
import {resolveCaptionFont} from './b-caption-font.mjs';
import {checkText} from './b-caption-check.mjs';

const base=path.join(ROOT,'assets/b6/studio'), engine='b6-studio-62';
const need=(ok,why)=>{if(!ok)throw Error(why)};
const bound=file=>({file:fs.realpathSync(file),sha256:hashFile(file)});
const guide=path.join(ROOT,'references/b6-studio.md');
const ratios=['9:16','16:9'];
const inside=(dir,name)=>{
  const file=fs.realpathSync(path.join(dir,name));
  need(file.startsWith(dir+path.sep)&&fs.statSync(file).isFile(),'Use local project files only');
  return file;
};
function init(dir,ratio){
  need(ratios.includes(ratio),'Use --ratio 9:16 or 16:9');
  need(!fs.existsSync(dir),'Use a fresh external project');
  fs.mkdirSync(path.dirname(dir),{recursive:true});
  const parent=fs.realpathSync(path.dirname(dir));
  need(parent!==ROOT&&!parent.startsWith(ROOT+path.sep)&&!testRoot(parent),'Use an external directory outside other tests');
  fs.mkdirSync(dir);
  const [width,height]=ratio==='9:16'?[1080,1920]:[1920,1080];
  save(path.join(dir,'project.json'),{style:'B6',renderer:engine,ratio,width,height,duration:0,story:'story.txt',scene:'shots.json',captions:'captions.json',voice:{path:'mix.wav'},formats:{[ratio]:'shots.json'}});
  for(const [name,data] of Object.entries({'story.txt':'','captions.json':'[]','words.json':'[]','shots.json':'{"tracks":{},"shots":[]}'}))
    fs.writeFileSync(path.join(dir,name),data);
  writeRuntime(dir);
  return {dir,project:path.join(dir,'project.json'),engine,ratio,guide,example:path.join(base,ratio==='9:16'?'example-tall.json':'example-wide.json'),next:'Write a new story, mix.wav, words.json, captions.json and shots.json. Set duration in project.json.'};
}
function inputs(dir,p){
  const file=n=>inside(dir,n);
  const test=testState(dir,p.test_only?p:null);
  need(!test||test.ratio===p.ratio&&test.style==='B6','Simulation mismatch');
  need(p.style==='B6'&&p.renderer===engine&&ratios.includes(p.ratio)&&p.width/p.height===Number(p.ratio.split(':')[0])/Number(p.ratio.split(':')[1])&&p.duration>0,'Set B6 duration and native layout');
  const story=test?'test-script.txt':'story.txt';
  need(p.story===story&&p.scene==='shots.json'&&p.formats?.[p.ratio]===p.scene&&p.captions==='captions.json'&&p.voice?.path==='mix.wav','Restore B6 project file names');
  const script=fs.readFileSync(file(story),'utf8').trim();
  const result=checkText(script,json(file('captions.json')),json(file('words.json')),p.duration,1);
  const font=resolveCaptionFont(path.join(base,'src/ArchivoBlack.ttf'),result.cues.map(c=>c.text).join(' '),'B6');
  const files=['project.json',story,'shots.json','mix.wav','captions.json','words.json',...(test?['simulation.json']:[])];
  const inputs=Object.fromEntries(files.map(f=>[f,hashFile(file(f))]));
  const manifest=json(path.join(base,'engine.json'));
  for(const [name,sum] of Object.entries(manifest))need(hashFile(inside(base,name))===sum,'B6 engine file changed: '+name);
  const fingerprint=sha(JSON.stringify([inputs,hashFile(font),manifest]));
  const motion=motionReview(json(file('shots.json')),p.duration);
  const warnings=[...result.warnings,...motion.flags.map(x=>'B6 camera '+x.reason+' '+x.start+'–'+x.end+'s: inspect and reblock unless motivated')];
  return {inputs,font,fingerprint,test_only:!!test,warnings,motion};
}
const checks=['reference_motion','hand_drawn_light','proportions_and_face','full_body_and_feet','camera_depth','contact_and_recovery','captions','sound_and_sync'];
function review(dir,p,state,kind,check){
  const file=n=>inside(dir,n);
  if(kind==='preview'&&!fs.existsSync(path.join(dir,'preview.json'))&&fs.existsSync(path.join(dir,'preview-short.json')))
    throw Error('Short previews cannot enter review. Run preview without --seconds first.');
  const report=bound(file(kind+'.json')),r=json(report.file);
  need(r.fingerprint===state.fingerprint&&r.video_sha256===hashFile(file(kind+'.mp4'))&&r.kind===kind,'Stale B6 render');
  need(r.time_range?.start===0&&r.time_range.end===p.duration,'B6 review requires full playback');
  const video=r.video_sha256, name=kind+'-review.json';
  const shots=json(file('shots.json')).shots;
  const draft={motion_windows:state.motion.flags.map(x=>({...x,status:'pending',note:''})),schema_version:3,ratio:p.ratio,report_sha256:report.sha256,fingerprint:r.fingerprint,
    preview:{...r.time_range,sha256:video},full_playback:{...r.time_range,preview_sha256:video,speed:1,observed:false},
    review:{status:'pending'},checks:checks.map(id=>({id,status:'pending',note:''})),
    shots:shots.map(({start,beat})=>({start,beat,status:'pending',note:''})),remaining_gaps:[]};
  if(!check){
    fs.writeFileSync(path.join(dir,name),JSON.stringify(draft,null,2),{flag:'wx'});
    return {review:path.join(dir,name),next:'Review the current file with sound at 1×. Inspect contact windows and every shot. Record only actual observations.'};
  }
  const rev=bound(file(name)),data=json(rev.file);
  for(const key of ['schema_version','ratio','report_sha256','fingerprint','preview'])
    need(JSON.stringify(data[key])===JSON.stringify(draft[key]),'Stale review '+key);
  need(data.review?.status==='pass'&&data.full_playback?.observed===true&&Object.entries(draft.full_playback).every(([k,v])=>k==='observed'||data.full_playback[k]===v)&&
    Array.isArray(data.remaining_gaps)&&!data.remaining_gaps.length&&!data.supplemental_audit?.known_confirmed_defect,'Playback and review still pending');
  for(const k of ['checks','shots'])need(data[k]?.length===draft[k].length&&draft[k].every((a,i)=>{
    const b=data[k][i]; return b.status==='pass'&&b.note?.trim()&&b.id===a.id&&b.start===a.start&&b.beat===a.beat;
  }),k+' incomplete');
  if(draft.motion_windows.length && r.motion){
    need(draft.motion_windows.every((a,i)=>{
      const b=data.motion_windows?.[i];
      return b?.start===a.start&&b.end===a.end&&b.reason===a.reason&&b.status==='pass'&&b.note?.trim();
    }),'B6 camera windows pending: review each flagged interval at 1× and describe the visible action or revise it');
  }
  return {report,rev,video};
}
export function verifyStudio(dir,p,kind,digest){
  need(['preview','render'].includes(kind),'Invalid B6 report');
  const state=inputs(dir,p);
  const proof=review(dir,p,state,kind,true);
  need(proof.video===digest,'Current B6 review does not cover this output');
  if(kind==='render')authorized(dir,p,state);
}
function authorized(dir,p,state){
  need(!state.test_only,'Test-only preview');
  const approval=json(inside(dir,'approval.json'));
  const sample=review(dir,p,state,'preview',true);
  need(approval.fingerprint===state.fingerprint&&approval.preview===sample.video&&approval.review===sample.rev.sha256&&approval.confirmation?.trim(),'Need approval of the current preview');
}
export function studioRange(command,args,duration){
  const total=Math.round(duration*30);
  let frames=total;
  const flags=args.filter(x=>x==='--seconds'||x.startsWith('--seconds='));
  if(flags.length){
    need(command==='preview'&&flags.length===1&&flags[0]==='--seconds','Use --seconds N once for preview only');
    const seconds=Number(args[args.indexOf('--seconds')+1]);
    need(Number.isFinite(seconds)&&seconds>=1/30,'--seconds must cover at least one frame at 30 fps');
    frames=Math.min(total,Math.round(seconds*30));
  }
  return frames<total?{kind:'preview-short',frames,end:frames/30}:{kind:command,frames,end:duration};
}

export async function studio(command,args,option){
  const local=path.join(os.homedir(),'.local','share','directing-stickman-videos','b6','venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
  const python=option('--python',process.env.B6_PYTHON||(fs.existsSync(local)?local:'python3'));
  const invoke=(argv,font)=>{
    const exporting=argv[0]==='preview'||argv[0]==='render';
    const runner=exporting?path.join(ROOT,'scripts/b6_studio_export.py'):path.join(base,'studio.py');
    const s=spawnSync(python,['-B',runner,...argv],{cwd:base,encoding:'utf8',
      stdio:exporting?['ignore','pipe','inherit']:'pipe',env:{...process.env,PYTHONIOENCODING:'utf-8',B6_FONT:font||''}});
    need(!s.error&&s.status===0,'B6 Studio needs Python 3.12, '+path.join(base,'requirements.txt')+' and WebGPU. '+String(s.error||s.stderr||s.stdout||s.signal||'').slice(-1300));
    return s.stdout.trim();
  };
  if(command==='doctor'){
    need(run(FFMPEG,['-hide_banner','-encoders']).includes('libx264'),'FFmpeg needs libx264');
    run(FFPROBE,['-version']);
    return {engine,guide,...JSON.parse(invoke(['doctor']).split('\n').at(-1))};
  }
  need(args[0]&&!args[0].startsWith('--'),'Project directory required');
  if(command==='init')return init(path.resolve(args[0]),option('--ratio'));
  const source=fs.realpathSync(args[0]),dir=fs.statSync(source).isDirectory()?source:path.dirname(source);
  need(dir!==ROOT&&!dir.startsWith(ROOT+path.sep),'Work outside Skill');
  const p=json(inside(dir,'project.json'));
  need(option('--ratio',p.ratio)===p.ratio,'Author separate B6 projects for each ratio');
  const state=inputs(dir,p);
  const at=n=>path.join(dir,n);
  const fresh=n=>{need(!fs.existsSync(at(n)),'Keep the previous take. Archive '+n+' before repeating');return at(n)};
  const kind=option('--kind','preview');
  need(kind==='preview'||kind==='render','Choose preview or render');
  if(['preflight','validate','draft'].includes(command))
    return {...JSON.parse(invoke(['preflight',dir],state.font)),...state,guide};
  if(command==='probe'){
    const times=option('--times');
    need(times&&times.split(',').every(x=>x.trim()&&+x>=0&&+x<p.duration),'Supply --times in seconds');
    const out=fresh('frames'); fs.mkdirSync(out);
    invoke(['probe',dir,'--times',times,'--out',out],state.font);
    return {out,delivery_ready:false};
  }
  if(command==='review-pack')return review(dir,p,state,kind,false);
  if(command==='check-review'){
    const {report,rev,video}=review(dir,p,state,kind,true);
    const receipt=at(kind+'-receipt.json');
    save(receipt,{sha256:rev.sha256,status:'reviewer_passed_not_automatic_aesthetic_judgment',
      ...(state.test_only?{test_only:true,production_authorized:false,scope:'local_preview',preview_sha256:video,script:bound(inside(dir,p.story))}:{})});
    const index=at(kind+'-index.json');
    save(index,{schema:'b-style-acceptance-index/1',style:'B6',ratio:p.ratio,output_sha256:video,test_only:state.test_only,verdict:'pass',
      reports:[{kind:'motion',review:rev,acceptance:bound(receipt),render_report:report}]});
    return {...bound(index),delivery_ready:false};
  }
  if(command==='approve'){
    const ok=option('--confirmation');
    need(!state.test_only&&ok?.trim()&&!ok.startsWith('--')&&!/^<.*>$/.test(ok.trim()),'Only use an actual user confirmation');
    const sample=review(dir,p,state,'preview',true);
    save(at('approval.json'),{preview:sample.video,review:sample.rev.sha256,fingerprint:state.fingerprint,confirmation:ok});
    return {preview:sample.video,publication_authorized:false};
  }
  need(['preview','render'].includes(command),'See references/b6-studio.md for Studio commands');
  const range=studioRange(command,args,p.duration),partial=range.kind==='preview-short';
  if(command==='render')authorized(dir,p,state);
  const video=range.kind+'.mp4',dest=fresh(video),report=fresh(range.kind+'.json');
  invoke([command,dir,'--out',dest,...(partial?['--frames',String(range.frames)]:[])],state.font);
  const {streams}=probe(dest),v=streams.find(s=>s.codec_type==='video');
  need(v&&Number(v.nb_frames)===range.frames&&v.width/v.height===p.width/p.height&&streams.some(s=>s.codec_type==='audio'&&Math.abs(s.duration-range.end)<.08),'Incorrect picture or audio duration');
  run(FFMPEG,['-v','error','-xerror','-i',dest,'-f','null','-']);
  need(inputs(dir,json(inside(dir,'project.json'))).fingerprint===state.fingerprint,'Inputs changed while rendering');
  const record={...state,video,video_sha256:hashFile(dest),ratio:p.ratio,engine,technical_fixture:false,purpose:partial?'short_preview':'production',technical_status:'pass',
    kind:range.kind,time_range:{start:0,end:range.end},width:v.width,height:v.height,delivery_ready:false};
  save(report,record);
  if(partial)return {...record,report,media:dest,next:'Run preview without --seconds for full review.'};
  return {...record,report,media:dest,next:'Run review-pack, caption-check and style-check with --beats. Playback review is pending.'};
}
