import fs from 'node:fs'
import {pythonFor} from './b-environment.mjs';
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
const scripts=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(scripts)
const [cmd,...args]=process.argv.slice(2)
const opt=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined
const style=opt('--style')?.toUpperCase()
const styles={B11:'scene.cjs',B12:'story.b12.json',B13:'scene.cjs',B14:'film.ngi',B15:'scene.py'}
function must(test,msg){if(!test)throw Error(msg)}
const read=f=>fs.readFileSync(f,'utf8')
function output(obj){console.log(JSON.stringify(obj,null,2))}
function execute(program,params,quiet=false){
 return execFileSync(program,params,{encoding:'utf8',stdio:quiet?['ignore','pipe','inherit']:'inherit',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}})
}
function validate(r){
 must(r.style===style,'Project style mismatch')
 must(['16:9','9:16'].includes(r.ratio),'Choose 16:9 or 9:16')
 must(typeof r.story==='string' && r.story.trim(),'A nonempty script is required')
 must(Number.isFinite(r.seconds)&&r.seconds>=1&&r.seconds<=(style==='B12'?120:600)&&Number.isInteger(30*r.seconds),'Check seconds and frame boundaries')
}
export function run(){
 const python=opt('--python')||pythonFor(style)
 const id=style.toLowerCase(),dir=path.join(scripts,id),voice=style!=='B12'
 const engine=path.join(dir,'run.py'),guide=path.join(root,'references',id+'-run.md')
 must(fs.existsSync(engine)&&fs.existsSync(guide),'Incomplete installation')
 if(cmd==='doctor'){
  execute('ffmpeg',['-version'],true);execute('ffprobe',['-version'],true)
  if(['B11','B12','B13'].includes(style))createRequire(import.meta.url)('@napi-rs/canvas').createCanvas(4,4)
  if(voice){
   const font=({B11:'Poppins-Bold',B13:'ArchivoBlack'})[style]||'ComicNeue-Bold'
   const fp=path.join(root,'assets','fonts',font+'.ttf')
   execute(python,['-c','import numpy,scipy.signal,sys;from PIL import ImageFont;ImageFont.truetype(sys.argv[1],52).getlength("Caption")',fp])
  }else execute(python,['--version'],true)
  if(style==='B14')execute(python,['-c','import cv2'])
  if(style==='B15')execute(python,['-c','import skia'])
  return output({style,ok:true,voice,systemSpeech:fs.existsSync('/usr/bin/say')})
 }
 if(cmd==='style-check'||cmd==='study'){
  const ratio=opt('--ratio')
  if(ratio)must(['16:9','9:16'].includes(ratio),'Invalid aspect')
  const example=path.join(dir,'example')
  must(fs.existsSync(path.join(example,styles[style])),'Missing example')
  return output({style,guide,example,ratio,workflow:path.join(root,'references/b-plus.md'),author:styles[style],spoken:voice})
 }
 const folder=opt('--project')||(args[0]&&!args[0].startsWith('-')?args[0]:null)
 must(folder,'Provide a project directory')
 const project=path.resolve(folder),file=name=>path.join(project,name)
 const request=file('request.json')
 if(cmd==='simulate'){
  const text=opt('--script')?read(opt('--script')).trim():opt('--request')
  const r={style,ratio:opt('--ratio'),seconds:Number(opt('--seconds')),story:text}
  validate(r)
  fs.mkdirSync(project,{recursive:false})
  fs.writeFileSync(request,JSON.stringify(r,null,2)+'\n',{flag:'wx'})
  fs.writeFileSync(file('test-script.txt'),text+'\n',{flag:'wx'})
  return output({request,guide,next:'Author '+styles[style]+' for this specific script.'})
 }
 const r=JSON.parse(read(request));validate(r)
 if(opt('--ratio'))must(opt('--ratio')===r.ratio,'Aspect mismatch')
 if(cmd==='verify'){
  const s=JSON.parse(execute('ffprobe',['-v','error','-show_streams','-of','json',file('final.mp4')],true)).streams
  const v=s.find(x=>x.codec_type==='video'),a=s.find(x=>x.codec_type==='audio')
  const [w,h]=r.ratio==='9:16'?[1080,1920]:[1920,1080]
  must(v?.width===w&&v.height===h&&v.codec_name==='h264'&&v.r_frame_rate==='30/1'&&Number(v.nb_frames)===30*r.seconds,'Video mismatch')
  must(a?.codec_name==='aac'&&a.channels===2&&Number(a.sample_rate)===48000&&Math.abs(Number(a.duration)-r.seconds)<.05,'Audio mismatch')
  if(voice){
   const blocks=read(file('final.srt')).trim().split(/\r?\n\s*\r?\n/).map(b=>b.split(/\r?\n/).slice(2).join(' '))
   const speech=JSON.parse(read(file('speech.json')))
   must(blocks.length===speech.length&&blocks.every((t,i)=>speech[i].text===t&&speech[i].start<speech[i].caption_end&&speech[i].caption_end<=(speech[i+1]?.start??r.seconds))&&blocks.join(' ').replace(/\s+/g,' ')===r.story.trim().replace(/\s+/g,' '),'Caption mismatch')
  }
  return output({style,frames:v.nb_frames,channels:a.channels,streams:'ok',visualReviewRequired:true})
 }
 must(['render','check','finish'].includes(cmd),'Choose doctor, study, style-check, simulate, check, render, finish or verify')
 must(args.includes('--trusted-code'),'Inspect the authored scene and use --trusted-code before execution')
 const proof=cmd==='check'
 const out=file(voice?'picture.mp4':'final.mp4')
 if(!proof)must(!fs.existsSync(file('final.mp4')),'Keep existing final')
 if(cmd!=='finish'){
  must(proof||!fs.existsSync(out),'Keep existing picture. Use finish if ready.')
  const params=[engine,'--project',project,'--output',proof&&['B12','B13'].includes(style)?file('proof.jpg'):out]
  if(proof)params.push(style==='B15'?'--check':'--proof')
  execute(python,params)
  if(proof||!voice)return
 }
 must(voice&&fs.existsSync(out),'A speaking project with picture.mp4 is required')
 if(args.includes('--local-voice'))execute(python,[path.join(scripts,'b-voice.py'),project])
 execute(python,[path.join(scripts,'b-finish.py'),'--project',project])
}
