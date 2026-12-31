'use strict'
const fs=require('node:fs'),p=require('node:path'),{build,encode,study}=require('./stage.cjs')
const {createCanvas}=require('@napi-rs/canvas')
async function main(){
 const [dir,out,action]=process.argv.slice(2)
 if(dir==='study')return console.log(JSON.stringify(await study()))
 const read=name=>JSON.parse(fs.readFileSync(p.join(dir,name),'utf8'))
 const req=read('request.json'),b=read('story.b12.json')
 if(b.version!==2||!['9:16','16:9'].includes(b.ratio)||req.style!=='B12'||b.ratio!==req.ratio||req.seconds!==b.seconds||b.script!==req.story)throw Error('Supply a matching ink story board')
 const play=await build(b,dir)
 const audit=play.audit()
 fs.writeFileSync(p.join(dir,'audit.json'),JSON.stringify(audit,null,2))
 if(action==='proof'){
   const w=play.W/5,h=play.H/5,cols=play.W>play.H?3:5
   const sheet=createCanvas(w*cols,h*Math.ceil(b.shots.length/cols)),g=sheet.getContext('2d')
   b.shots.forEach((s,i)=>g.drawImage(play.paint(Math.floor((s[0][0]+s.at(-1)[0])*15)),i%cols*w,Math.floor(i/cols)*h,w,h))
   fs.writeFileSync(out,sheet.toBuffer('image/jpeg',90));return
 }
 await encode(play,out)
}
main().catch(e=>{console.error(e);process.exitCode=1})
