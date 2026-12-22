import fs from 'node:fs';
import path from 'node:path';
import {AsyncLocalStorage} from 'node:async_hooks';
import {ROOT,hashFile} from './autopilot-core.mjs';
export const b6Mode=new AsyncLocalStorage();
const base='assets/b6/studio/';
export function studioProfile(ratio) {
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,base,'engine.json'),'utf8'));
  const films=[
    ['rock','Gardener • hand-painted space, full-body contact and recovery',[.4,7.3,12.3,18.8]],
    ['beam','Lighthouse • sightline, light and depth',[.27,2,11.27,19.66]],
    ['zip','Zipper • mechanical detail, scale and camera timing',[.13,2,6.8,11.53,17.66,31.8]]
  ];
  const references=films.map(([key,role])=>{
    const file='reference/'+key+'.mp4';
    return {file:base+file,sha256:manifest[file],role,ratio:'9:16'};
  });
  const file=base+'engine.json';
  return {
    engine:'b6-studio-62',guides:['b6-studio.md'],references,
    action:'先排空间转场，明确跟随物和落点。用相机投影核对接触与遮挡。',
    study:{channel:'https://www.youtube.com/@RicksClips3000',appearance:'Painted light, ink edges, expressive round heads and thin limbs. Keep feet and shadows readable.',
      action:'Stage a full-body cause, follow the action across depth, cut for the reaction and hold the result.',
      variants:references.map((ref,i)=>({ratio,source:ref.file,times:films[i][2]}))},
    source_policy:{characters:'Studio 62 native cast and expressions. Choose for the story. Do not import old puppet bindings.',
      code:'Author new JSON shots, camera, shared hand and prop tracks. Do not replay the reference films.',
      check:'Probe the native canvas before and after cuts and contacts. Inspect silhouettes, foot locks, occlusion, ink, captions and the full mix.'},
    performance:{direction:'先看园丁、灯塔和拉链的实际运动。空间转场先确定跟随物，核对脚底与地面的相机投影。按新故事安排全身远景、空间跟拍、接触与反应，脚底接地，手与道具在握持时共用轨迹。按园丁的受力回弹、灯塔的空间追踪、拉链的微观揭示设计镜头，勿复用固定镜数。用 stage.travel 排相机，preflight 查看 motion.flags 和 probe_seconds，先改没有表演支撑的长停顿。新故事先查 scripts/b6_author/kit.py tools 与对应的 race、echo、wish 工程写法，按当前画幅独立设计相机。',
      resources:[{file,sha256:hashFile(path.join(ROOT,file))}]},
    captions:{version:2,lines:1,treatment:'Archivo Black, white with dark ink outline, one semantic line',
      region:[0,.56,1,1],reference_second:ratio==='9:16'?3.3:null,
      renderer:['studio.py','src/ArchivoBlack.ttf'].map(name=>({name:base+name,sha256:manifest[name]}))}
  };
}

export function studioWorkflow(direction,dir,test,existing){
  const {style,ratio,checks,delivery}=direction;
  const auto=[process.execPath,path.join(ROOT,'scripts/autopilot.mjs')];
  const author=path.join(ROOT,'scripts','b6_author');
  const kit={entry:path.join(author,'kit.py'),tools:['stage.py','sound.py'].map(n=>path.join(author,n)),
    examples:['race','echo','wish'].map(name=>({name,source:path.join(author,'examples',name+'.py'),ratio})),
    usage:'Use tools NEW_SOURCE_DIR for new stories. example NAME NEW_TEST_DIR --ratio '+ratio+' --preview is for simulation only. Probe using probe-times.txt.'};
  const at=name=>path.join(dir,name);
  const steps=[],items=[];
  const add=(id,argv,condition)=>steps.push({id,argv,condition});
  add('doctor',[...auto,'doctor','--style','B6']);
  if(!existing)add('init',[...auto,'init',dir,'--style','B6','--ratio',ratio],'Fresh directory. Author a new story, cast, shots, semantic captions and mix first.');
  add('preflight',[...auto,'preflight',dir],'Read motion.flags. Reblock unmotivated holds. Include motion.probe_seconds with contacts and cuts.');
  add('probe',[...auto,'probe',dir,'--times','<CUT_AND_CONTACT_SECONDS_CSV>'],'Inspect both sides of each action before encoding.');
  for(const kind of test?['preview']:['preview','render']){
    const scope=kind==='preview'?'local_preview':'final_delivery';
    const media=at(kind+'.mp4'),report=at(kind+'-completeness.json'),compare=at(kind+'-comparison');
    if(kind==='render')add('approve',[...auto,'approve',dir,'--confirmation','<ACTUAL_USER_CONFIRMATION>'],'Only after genuine approval of this exact preview and authorization to render.');
    add(kind,[...auto,kind,dir]);
    add(kind+'-review-pack',[...auto,'review-pack',dir,'--kind',kind]);
    items.push({phase:kind,created_by:kind+'-review-pack',path:at(kind+'-review.json'),initial_status:'pending'});
    add(kind+'-captions',[...auto,'caption-check','--style',style,'--ratio',ratio,'--script',at(test?'test-script.txt':'story.txt'),'--words',at('words.json'),'--cues',at('captions.json'),'--media',media,'--output',at(kind+'-crops')]);
    add(kind+'-compare',[...auto,'style-check','--style',style,'--ratio',ratio,'--media',media,'--beats','<EVENT_SECONDS_CSV>','--output',compare]);
    add(kind+'-check-review',[...auto,'check-review',dir,'--kind',kind],'Only after actual 1× playback with sound and per-shot review.');
    const complete=[process.execPath,path.join(ROOT,'scripts/b-delivery-completeness.mjs')];
    add(kind+'-completeness',[...complete,'init','--style',style,'--ratio',ratio,'--media',media,'--output',report],'Complete observations and link '+at(kind+'-index.json')+' for '+scope);
    add(kind+'-check',[...complete,'check',report]);
    add(kind+'-verify',[...auto,'verify-delivery','--style',style,'--ratio',ratio,'--project',dir,'--media',media,'--scope',scope,'--report',report,'--comparison',path.join(compare,'review.json')]);
  }
  return {schema:'b-style-installed-workflow/1',style,ratio,engine:checks.engine,read_only:true,status:'guide_only',quality_verified:false,
    direction,guide:direction.documents[0],references:direction.references.map(r=>({path:r.file,role:r.role})),
    production:{kit,documents:direction.documents,authoring:checks.performance.direction,example:path.join(ROOT,base,ratio==='16:9'?'example-wide.json':'example-tall.json')},
    acceptance:{documents:[direction.documents[0],path.join(ROOT,'references/b-delivery-completeness.md')],rule:delivery.note},
    commands:steps,templates:{items},...(test?{simulation:test}:{}),limitations:['One project per canvas. Inspect original-speed playback. Simulations are local previews only.']};
}
