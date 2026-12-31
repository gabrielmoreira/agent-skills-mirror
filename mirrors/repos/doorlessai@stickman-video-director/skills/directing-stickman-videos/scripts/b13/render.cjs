'use strict'
const path=require('path'), {once}=require('events')
const {createCanvas}=require('@napi-rs/canvas')
const [project,mode,request]=process.argv.slice(2)
const {seconds,ratio}=JSON.parse(request)
const wide=ratio==='16:9', w=wide?1280:720, h=wide?720:1280, fps=30
const scale=mode==='proof'?1:1.5
const surface=createCanvas(w*scale,h*scale),g=surface.getContext('2d')
const studio=require('./art.cjs')(g)
const paint=require(path.join(project,'scene.cjs'))
function frame(f) {
 const t=f/fps
 g.save();g.resetTransform();g.scale(scale,scale);studio.begin(t,w,h)
 studio.box(0,0,w,h,'#efe2c8')
 g.save();paint(studio,t,{seconds,ratio,fps,f});g.restore()
 studio.finish();g.restore()
}
async function render(){
 if (mode==='proof'){
  const tw=wide?400:234,th=wide?225:416, nx=wide?3:5,ny=wide?4:3
  const out=createCanvas(tw*nx,th*ny), c=out.getContext('2d')
  for(let i=0;i<nx*ny;i++){frame(Math.floor((i+.48)*seconds*fps/(nx*ny)));c.drawImage(surface,(i%nx)*tw,Math.floor(i/nx)*th,tw,th)}
  process.stdout.write(out.toBuffer('image/jpeg',92));return
 }
 for(let f=0;f<fps*seconds;f++){
  frame(f)
  if(!process.stdout.write(Buffer.from(surface.data())))await once(process.stdout,'drain')
 }
 console.error(JSON.stringify({frames:fps*seconds,...studio.checks}))
}
render().catch(e=>{console.error(e);process.exitCode=1})
