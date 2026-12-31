'use strict'
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const {sin,cos,PI}=Math
let seed=1904
const rng=()=>((seed=seed*16807%2147483647)/2147483647)
const c=(x=0,a=0,b=1)=>Math.min(1,Math.max(0,(x-a)/(b-a))),e=(x,a,b)=>{let u=c(x,a,b);return u*u*(3-2*u)}
function brush(g){
 const ink='#141524'
 g.lineCap=g.lineJoin='round'
 function p(s,f,k=ink,w=3){
  let q=new Path2D(s)
  if(f){g.fillStyle=f;g.fill(q)} if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke(q)}
 }
 function oval(x,y,a,b,f,k,w=2,r=0){
  g.beginPath();g.ellipse(x,y,a,b,r,0,2*PI);if(f){g.fillStyle=f;g.fill()}if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke()}
 }
 const line=(s,k=ink,w=2)=>p(s,null,k,w)
 const rect=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)}
 const ramp=(gd,a)=>{a.forEach((v,i)=>gd.addColorStop(i/(a.length-1),v));return gd}
 const grad=(a,b,...colors)=>ramp(g.createLinearGradient(0,a,0,b),colors)
 function halo(x,y,r,f,end=f.slice(0,7)+'00'){const b=ramp(g.createRadialGradient(x,y,0,x,y,r),[f,end]);rect(x-r,y-r,2*r,2*r,b)}
 const begin=(x=0,y=0,r=0,a=1,b=a)=>{g.save();g.translate(x,y);g.rotate(r);g.scale(a,b)}
 const end=()=>g.restore()
 const cut=s=>{g.clip(new Path2D(s))}
 return {oval,line,p,rect,ramp,grad,halo,begin,end,cut}
}
module.exports={brush,createCanvas,Path2D,rng,c,e}
