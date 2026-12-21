#!/usr/bin/env node
// Local thumbnail workflow. Run from anywhere in the repository.
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
const self=path.dirname(fileURLToPath(import.meta.url))
const kit=path.resolve(self,'../../../docs/thumbnails')
const read=f=>fs.readFileSync(f,'utf8')
const options=Object.fromEntries(['case','reference','topic','evidence','title','brief','image','video','at','out','mode','layouts','hooks','project'].map(k=>[k,{type:'string'}]))
for(const key of ['vertical','jpeg','help'])options[key]={type:'boolean'}
const {values:o}=parseArgs({options})
if(o.help){
 console.log('Adapt a composition to your content: --reference 014 --topic "…" --image clean.jpg --out NEW_FOLDER')
 console.log('thumbnail.mjs  (--case 046 | --topic "…" | --brief brief.json | --project project.json) --out NEW_FOLDER\n[--evidence "…"] [--layouts 1,10,7] [--hooks hooks.json] [--image file.jpg | --video clip.mp4 --at 2,5,8] [--mode code|art] [--vertical] [--jpeg (macOS)]')
 process.exit(0)
}
function invariant(ok,text){if(!ok)throw Error(text)}
const json=f=>JSON.parse(read(f))
const out=path.resolve(o.out||'thumbnail-output')
invariant(!fs.existsSync(out),'Choose a new output directory. Nothing will be overwritten.')
invariant(!(o.image&&o.video),'Choose one image or video')
invariant(!o.mode||['art','code'].includes(o.mode),'--mode code or art')
invariant(!o.jpeg||process.platform==='darwin','--jpeg requires macOS WebKit. Export JPG in the editor on other systems.')
invariant(fs.existsSync(path.join(kit,'cases.js')), 'Run the thumbnail script from a full explainer-video checkout containing docs/thumbnails.')
const load=f=>import(pathToFileURL(path.join(kit,f)).href)
globalThis.ThumbFrames={}
await load('cases.js');await load('recipes.js');await load('engine.js')
const E=globalThis.ThumbEngine
let p, briefOnly=false
const cmd=(exe,args)=>execFileSync(exe,args,{stdio:['ignore','pipe','pipe'],maxBuffer:40*1024*1024})
const local=f=>{const file=path.resolve(f);invariant(fs.statSync(file).isFile(),'Use a local file');return file}
function probe(file){
 const v=JSON.parse(cmd('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-select_streams','v:0','-show_entries','stream=width,height:format=duration','-of','json',file]))
 const {width,height}=v.streams[0]
 return {ratio:width/height,duration:Number(v.format.duration)}
}
const asData=(format,b)=>'data:image/'+format+';base64,'+b.toString('base64')
if(o.project){
 invariant(!['brief','case','reference','topic','image','video','layouts','hooks','mode','evidence','title','at'].some(k=>o[k]),'Open a saved project on its own')
 p=json(o.project)
 invariant(p.bases===undefined||(Array.isArray(p.bases)&&p.bases.length===E.find(p.no)?.plates?.length&&p.bases.every(E.validImage)&&p.art),'Invalid illustrations')
 invariant(p.candidates?.every(c=>c.plate===undefined||(Number.isInteger(c.plate)&&p.bases?.[c.plate])),'Invalid illustration index')
 invariant(p?.version===1&&p?.candidates?.length===3&&p?.frames?.every(E.validImage)&&(!p.art||E.validImage(p.art))&&p.candidates.every(c=>typeof c.hook==='string'&&c.hook.length<=100&&E.layouts[c.layout-1])&&[0,1,2].includes(p.selected),'Invalid project')
}else{
 const brief=o.brief?json(o.brief):{}
 for(const k of ['topic','title','evidence','case','reference'])if(o[k])brief[k]=o[k]
 if(o.layouts)brief.layouts=o.layouts.split(',').map(Number)
 if(o.hooks)brief.hooks=json(o.hooks)
 const item=E.find(brief.case)
 if(brief.reference)invariant((o.image||o.video)&&!brief.case,'A new topic requires your own --image or --video, without --case')
 invariant(item||brief.topic,'Choose a case, brief or topic')
 let frames=[],art='',ratio,frameRatio,times
 if(item&&!o.video&&!o.image){
  if(o.mode==='code'){
   await load('frames/'+item.no+'.js');frames=ThumbFrames[item.no]
  }else if(item.art){
   await load('art/'+item.no+'.js');art=ThumbFrames[item.no+'-art'][0]
  }else{
   briefOnly=true
  }
 }
 if(o.image){
  const file=local(o.image)
  const fmt={'.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp','.png':'png'}[path.extname(file).toLowerCase()]
  invariant(fmt,'Use JPG, PNG or WebP')
  art=asData(fmt,fs.readFileSync(file))
  try{ratio=probe(file).ratio}catch{console.warn('ffprobe unavailable. Assuming a 16:9 image.')}
 }
 if(o.video){
  const file=local(o.video),info=probe(file)
  frameRatio=info.ratio
  times=o.at?o.at.split(',').map(Number):[.23,.50,.76].map(k=>+(info.duration*k).toFixed(3))
  invariant(times.length===3&&times.every(t=>Number.isFinite(t)&&t>=0&&t<info.duration),'--at requires three seconds inside the video')
  frames=times.map(t=>asData('jpeg',cmd('ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file,pipe','-ss',String(t),'-i',file,'-map','0:v:0','-frames:v','1','-q:v','2','-f','image2pipe','-vcodec','mjpeg','pipe:1'])))
  invariant(frames.every(E.validImage),'Empty video frame. Choose other timestamps.')
 }
 p=E.plan(brief,frames,art)
 if(times){const secs=Math.round(probe(local(o.video)).duration);p.time=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');p.times=times;p.capture=true;p.candidates.forEach((c,i)=>{c.frame=i})}
 if(ratio){p.artRatio=ratio;p.candidates.forEach(c=>{c.fullComic??=false;c.fixed=true})}
 if(frameRatio)p.frameRatio=frameRatio
 if(brief.variants){
  invariant(brief.variants.length===3,'Provide three variant settings')
  brief.variants.forEach((v,i)=>{
   const c=p.candidates[i]
   if(v.hook!==undefined){invariant(v.hook===''||p.hooks.includes(v.hook),'Use an approved hook or empty text');c.hook=v.hook;c.followHook=false}
   if(v.color!==undefined){invariant(/^#[a-f0-9]{6}$/i.test(v.color),'Hex colors only');c.color=v.color}
   if(v.frame!==undefined){invariant(v.frame===-1||!!frames[v.frame],'Unknown frame');c.frame=v.frame;c.art=false;delete c.plate;c.fixed=true}
   for(const k of ['zoom','pan','focus'])if(Number.isFinite(v[k]))c[k]=v[k]
   if(typeof v.fullComic==='boolean')c.fullComic=v.fullComic
   if(typeof v.evidence==='string')c.evidence=v.evidence
  })
 }
 if(!briefOnly&&o.mode==='art'&&!art)console.warn('No clean artwork supplied. Exporting local drafts and an artwork prompt. No API calls.')
}
if(o.vertical)p.vertical=true
const svgs=briefOnly?[]:p.candidates.map((_,i)=>E.svg(p,i))
const write=(file,s)=>fs.writeFileSync(path.join(out,file),s,{flag:'wx'})
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.mkdirSync(out)
svgs.forEach((s,i)=>write('ABC'[i]+'.svg',s))
if(!briefOnly)write('project.json',JSON.stringify(p,null,2)+'\n')
write('art-prompt.txt',E.prompt(p)+'\n')
const summary=p.candidates.map((c,i)=>['ABC'[i],E.theme(c.layout).en,c.hook||'(no text)',c.evidence||p.evidence,p.times?.[c.frame]!==undefined?p.times[c.frame]+'s':''].join('  /  ')).join('\n')
write('choices.txt',[p.topic,...p.hooks,'',summary,''].join('\n'))
if(briefOnly){
 console.log('No clean artwork for case '+p.no+'. Saved a text-free artwork brief and five hooks in '+out+'. Supply --image or --video with a new output folder to render.')
 process.exit(0)
}
const entry=pathToFileURL(path.join(kit,'project.html')).href
write('open.html','<!doctype html><meta charset="utf-8"><title>Thumbnail drafts</title><style>body{background:#141416;color:white;font:16px system-ui;margin:3vw}a{color:#ffdd45}section{display:grid;grid-template-columns:repeat(3,1fr);gap:1vw}img{width:100%}pre{white-space:pre-wrap}</style><h2>'+E.esc(p.topic)+'</h2><section>'+Array.from('ABC',s=>'<a href="'+s+'.svg"><img src="'+s+'.svg" alt="'+s+'">'+s+'</a>').join('')+'</section><pre>'+E.esc(summary)+'</pre><a href="'+E.esc(entry)+'">Open a local project</a>  ·  选择工程文件 → project.json')
if(o.jpeg)execFileSync('swift',[path.join(self,'thumbnail-jpeg.swift'),out],{stdio:'inherit',timeout:90000})
console.log('Created '+out+' ('+(p.vertical?'1080x1920':'1280x720')+')')
