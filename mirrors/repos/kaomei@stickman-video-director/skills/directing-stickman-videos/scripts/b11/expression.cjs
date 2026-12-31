'use strict'
const {K,W,abs,clamp,cos,sin,mix}=require('./ink.cjs')
// Optical plane in head coordinates. A glance alone cannot displace the bridge.
function glassesRig(p,eyes){
 const f=p.glasses===true?{}:p.glasses
 if(!f||p.back)return null
 const u=Math.min(1,abs(p.turn||0)),side=(p.turn||0)<0?-1:1
 const x=(eyes[0]+eyes[1])*.5+(f.dx??0), y=(f.dy??0)+.8, r=f.roll??0
 const frame=f.frame??'#39231d', a=f.weight??1.6, c=f.radius??3
 const shift=(eyes[1]-eyes[0])*.5
 const parts=[-1,1].map(q=>{
  const w=Math.max(6.5,Math.min(shift-1.65,(f.half??11.35)*(q===side?1-u*u*.5:1)))
  const X=q*(shift+w),Y=-1
  return {q,x:q*shift,w,edge:X,hinge:[x+X*cos(r)-Y*sin(r),y+Y*cos(r)+X*sin(r)]}
 })
 function draw(d){
  let {R,L,at,P}=d
  for(let {q,hinge:[X,Y]} of parts){
   if(q===side&&u>.49)continue
   let off=clamp(f.off??0)
   L([X,Y,mix(q*57,X+q*8,off),mix(-6,Y-3,off)],frame,a*.82)
  }
  at(x,y,r,1,()=>{
   let [l,h]=parts
   const fade=p.swivel?1-clamp((u-.49)/.36):1
   if(fade<1){
    d.fade(fade,()=>L([l.x+l.w,-2,h.x-h.w,-2],frame,a))
    for(const {q,x:X,w} of parts)d.fade(q===side?fade:1,()=>{
     const half=q===side?w:w+(9-w)*(1-fade)
     if(f.round)d.O(X,-.9,half,Math.min(11,half),f.lens??'#fff7ce11',frame,a)
     else R(X-half,-8,half*2,16,f.lens??'#fff7ce14',frame,a,c)
    })
    return
   }
   L([l.x+l.w,-2,h.x-h.w,-2],frame,a)
   for(let {x:X,w} of parts){
    if(f.round)d.O(X,-.9,w,Math.min(11,w),f.lens??'#fff7ce11',frame,a)
    else R(X-w,-8,w*2,16,f.lens??'#fff7ce14',frame,a,c)
    if(f.glint) d.fade(f.glint,()=>L([X-w+2,0,X-w+6,-6],W,1.5))
   }
  })
 }
 const grip=p.adjust
 if(grip&&!['L','R'].includes(grip.side))throw Error('adjust.side must be L or R')
 function contact(){
  if(!grip)return null
  let j=grip.side,q=j==='R'?1:-1,[X,Y]=parts[q<0?0:1].hinge,t=p.tilt??0
  let k=clamp(grip.reach??1),[ax,ay,ab]=p['arm'+j]??[q*52,132,q*12]
  let hx=X*cos(t)-Y*sin(t),hy=X*sin(t)+Y*cos(t)
  let tx=mix(ax,hx,k)+q*(grip.arc??26)*4*k*(1-k),ty=mix(ay,hy,k)
  return {side:j,q,tx,ty,hx,hy,k,bend:mix(ab??q*12,q*(grip.bend??42),k)}
 }
 return {draw,contact:contact()}
}
// Lower a straight upper lid over the iris. Keep its actual height and highlight underneath.
function eye(d,p,i,u,side){
 const {blink=0,down=0,gaze=0,brow=0,mouth}=p,{P,O,L,at,clip}=d
 const sh=mouth==='shock',o=i?1:-1,b=(i?p.browR:p.browL)??brow
 const lx=gaze*2.7+side*u,ly=down*2.8, lid=clamp((i?p.lidR:p.lidL)??p.lid??0)
 if(blink>.88||mouth==='laugh')P('M-5.5 1 Q0 -3 5.5 1',null,K,2.15)
 else{
  const h=sh?11:7,top=ly-h+2*h*lid
  const dot=()=>{
   if(sh)O(0,0,10,11,W,K,1.5)
   O(lx,ly,sh?2:3.8,(sh?3:6.8)*(1-blink*.88),K,null)
   if(!sh&&blink<.45)O(lx-1.15,ly-2.7,.97,1.45,W,null)
  }
  if(lid>.015){
   clip(-14,top,28,31,dot)
   d.fade(Math.min(lid*6,1),()=>L([lx-(sh?10:5.6),top,lx+(sh?10:5.6),top+.3],K,1.28))
  }else dot()
 }
 at(0,(sh?-16:-15)-3*b,-o*b*.36,1,()=>P('M-8 1 Q0 -3 8 0',null,'#392624',1.6))
}
module.exports={eye,glassesRig}
