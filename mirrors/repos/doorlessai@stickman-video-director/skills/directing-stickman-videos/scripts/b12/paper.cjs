'use strict'
const {createCanvas,brush}=require('./brush.cjs')
// Film space. The tooth is stable across camera moves and across processes.
function paper(g){
 const sheet=createCanvas(1280,720),ctx=sheet.getContext('2d'),img=ctx.createImageData(1280,720)
 let r=1904
 for(let i=0;i<img.data.length;i+=4){
  r=r*16807%2147483647
  img.data[i]=img.data[i+1]=img.data[i+2]=r%231;img.data[i+3]=245
 }
 ctx.putImageData(img,0,0)
 const edge=g.createRadialGradient(g.canvas.width/2,g.canvas.height/2,344,g.canvas.width/2,g.canvas.height/2,1160)
 edge.addColorStop(0,'#16152a00');edge.addColorStop(1,'#0c10274a')
 return ()=>{
  g.save();g.fillStyle=edge;g.fillRect(0,0,g.canvas.width,g.canvas.height)
  g.globalAlpha=.146;g.globalCompositeOperation='overlay';g.drawImage(sheet,0,0,g.canvas.width,g.canvas.height);g.restore()
 }
}
// Prop space. Use the same transform as the grip, never a separately keyed light.
function beam(g,{spec:p,x,y,r,glow}){
 const [u,v,length,radius]=p.beam, {begin,end,halo,oval,p:fill,ramp}=brush(g)
 begin(x,y,r);g.translate(u,v);g.globalCompositeOperation='screen';g.globalAlpha=Math.min(1,glow)
 for(const [angle,a] of [[.31,'92'],[.207,'57']]){
  const h=length*angle
  fill('M0 '+(-radius)+' L'+length+' '+(-h)+' L'+length+' '+h+' L0 '+radius+'Z',
   ramp(g.createLinearGradient(0,0,length,0),[p.light+a,p.light+'3d',p.light+'00']),null)
 }
 halo(0,0,radius*4.8,p.light+'b8');oval(0,0,radius*.31,radius,p.light)
 end()
}
module.exports={paper,beam}
