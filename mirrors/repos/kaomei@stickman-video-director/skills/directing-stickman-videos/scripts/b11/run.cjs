'use strict'
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const ink=require('./ink.cjs'),{actor,forearm}=require('./cast.cjs')
async function main(){
 const [folder,out,mode]=process.argv.slice(2),p=path.resolve(folder),q=require(path.join(p,'request.json')),frame=require(path.join(p,'scene.cjs'))
 if(q.style!=='B11'||!['16:9','9:16'].includes(q.ratio)||!(q.seconds>0&&q.seconds<=600))throw Error('Check request.json')
 const tall=q.ratio==='9:16', w=tall?1080:1920,h=tall?1920:1080,d=ink.studio(w,tall)
 const ctx={d,actor,forearm,ink,tall,w:w/2,h:h/2},n=Math.round(q.seconds*30)
 function draw(i){d.begin();d.g.save();frame(ctx,i/30,q);d.g.restore()}
 if(mode==='--check'||mode==='--proof'){
  const sheet=require('@napi-rs/canvas').createCanvas(w/4*4,h/4*3),g=sheet.getContext('2d')
  for(let i=0;i<12;i++){draw(Math.floor((i+.48)*n/12));g.drawImage(d.c,i%4*w/4,Math.floor(i/4)*h/4,w/4,h/4)}
  if(mode==='--proof')fs.writeFileSync(path.join(p,'proof.jpg'),sheet.toBuffer('image/jpeg',92))
  return
 }
 const ff=spawn('ffmpeg',['-nostdin','-n','-v','error','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r','30','-i','pipe:0','-an','-c:v','libx264','-threads','4','-crf','15','-preset','veryfast','-pix_fmt','yuv420p',out],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 try{for(let i=0;i<n;i++){draw(i);if(!ff.stdin.write(Buffer.from(d.c.data())))await once(ff.stdin,'drain')}}
 finally{ff.stdin.end()}
 if((await done)[0])throw Error('Video encoding failed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
