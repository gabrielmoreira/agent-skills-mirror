'use strict'
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const K='#100e14', W='#fffbe7',PI=Math.PI,TAU=2*PI
const {sin,cos,abs,min,max}=Math
const clamp=v=>min(1,max(0,v)), norm=(a,b,x)=>clamp((x-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k
const ease=(a,b,x)=>{let k=norm(a,b,x);return k*k*(3-2*k)}
const easeOut=(a,b,x)=>1-(1-norm(a,b,x))**3
const pop=(a,b,x)=>{let u=norm(a,b,x)-1;return 1+2.55*u*u*u+1.55*u*u}
const noise=i=>{let n=sin(i*124.65+.3)*2435.345;return n-Math.floor(n)}
function studio(width=1920,tall=false){
 const c=createCanvas(width,tall?1920:width*9/16),g=c.getContext('2d'),S=tall?2:width/960
 const at=(x,y,r,s,fn,sy=s)=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,sy);fn();g.restore()}
 function fade(a,fn){if(a<=0)return;g.save();g.globalAlpha*=min(1,a);fn();g.restore()}
 function paint(f,l=K,d=1.8){if(f){g.fillStyle=f;g.fill()}if(l){g.strokeStyle=l;g.lineWidth=d;g.stroke()}}
 function R(x,y,w,h,f,l=K,d=1.8,r=0){g.beginPath();if(r)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);paint(f,l,d)}
 function O(x,y,a,b,f,l=K,d=1.8){g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);paint(f,l,d)}
 function P(s,f,l=K,d=1.8){let p=new Path2D(s);if(f){g.fillStyle=f;g.fill(p)}if(l){g.lineWidth=d;g.strokeStyle=l;g.stroke(p)}}
 function L(v,l=K,d=1.8,f){g.beginPath();g.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);if(f)g.closePath();paint(f,l,d)}
 const poly=(v,f,l=K,d=1.8)=>L(v,l,d,f)
 function clip(x,y,w,h,fn){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();fn();g.restore()}
 function grad(x,y,X,Y,...cols){let a=g.createLinearGradient(x,y,X,Y);cols.forEach((z,i)=>a.addColorStop(i/(cols.length-1),z));return a}
 function spot(x,y,r,...cols){let a=g.createRadialGradient(x,y,0,x,y,r);cols.forEach((z,i)=>a.addColorStop(i/(cols.length-1),z));return a}
 function glow(x,y,r,col='#ffce6666',s=1){at(x,y,0,1,()=>R(-r,-r,r*2,r*2,spot(0,0,r,col,col.slice(0,7)+'00'),null),s)}
 function light(x,y,r,color='#ffee9c'){glow(x,y,r,color+'33');glow(x,y,r*.52,color+'57');glow(x,y,r*.21,color+'91')}
 function cam(x,y,z,fn,roll=0){at(480,270,roll,z,()=>at(-x,-y,0,1,fn))}
 function begin(){g.setTransform(S,0,0,S,0,0);g.lineCap=g.lineJoin='round';R(-1,-1,962,542,'#1b1823',null)}
 function end(power=.28){fade(power,()=>R(0,0,960,540,spot(480,266,568,'#120a1f00','#10091c09','#0b041247','#070415'),null))}
 function sparkle(x,y,a,s,col=W){if(s<=0)return;at(x,y,a,s,()=>{glow(0,0,29,'#ffea8266');P('M0 -21 Q1 -2 16 0 Q1 1 0 21 Q-1 1 -16 0 Q-1 -1 0 -21Z',col,null)})}
 function hand(x,y,X,Y,bend=25,fingers=0,width=4,rim=null){
  let a=Math.atan2(Y-y,X-x),cx=(X+x)*.5-sin(a)*bend,cy=(Y+y)*.5+cos(a)*bend
  if(rim&&fingers){
   if(!/^#[0-9a-f]{6}$/i.test(rim))throw Error('Use a hex rim on the fingers')
   const k=.78
   const bx=(1-k)*x+k*cx,by=(1-k)*y+k*cy,ex=(1-k)*cx+k*X,ey=(1-k)*cy+k*Y
   g.beginPath();g.moveTo((1-k)*bx+k*ex,(1-k)*by+k*ey);g.quadraticCurveTo(ex,ey,X,Y);paint(null,rim,width+2.5)
   at(X,Y,Math.atan2(Y-cy,X-cx),fingers,()=>{L([8,-7,0,0,11,0],rim,6);L([0,0,8,6],rim,6)})
  }
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,X,Y);paint(null,K,width)
  if(fingers)at(X,Y,Math.atan2(Y-cy,X-cx),fingers,()=>{L([8,-7,0,0,11,0],K,3.25);L([0,0,8,6],K,3.25)})
 }
 function lettering(str,x,y,size,col=W,edge=0,align='center',chalk=false){
  str=String(str).toUpperCase();let step=(chalk?.793:.73)*size
  let measure=s=>Array.from(s).reduce((w,a)=>w+(a==' '?.55:('I!.:'.includes(a)?.49:1))*step,0)
  let w=measure(str)-.14*size
  let b=align==='center'?-w/2:align==='right'?-w:0
  at(x,y,0,1,()=>{
   g.transform(1,0,-.222,1,0,0)
   if(edge)draw(edge)
   draw(0)
   function draw(q){
    let j=b
    Array.from(str).forEach((a,i)=>{
     let coords=abc[a];if(!coords&&a!==' ')throw Error('Unsupported display glyph '+a)
     if(coords)at(j,(noise(i+5)-.5)*size*.045,(noise(i)-.5)*.077,size/10,()=>{for(let seg of coords.split('/')){
      if(chalk&&script62[a]){if(seg===coords.split('/')[0])P(script62[a],null,q?K:col,1.03+q);return}
      if(curves[a]){if(seg===coords.split('/')[0])P(curves[a],null,q?K:col,1.24+q);return}
      let v=[];for(let k=0;k<seg.length;k+=2)v.push(+seg[k]*.91,4.5-Number(seg[k+1]))
      L(v,q?K:col,(chalk?1.03:1.38)+q)
     }})
     j+=measure(a)
    })
   }
  })
 }
 function slug(str,x,y,size=21,accent='#f3b646'){let w=(str.length*.73+.94)*size
  R(x,y,w,1.79*size,'#0b0a11d9',null,0,4);R(x,y,size*.14,1.79*size,accent,null)
  lettering(str,x+size*.49,y+size*.91,size,W,0,'left')}
 return {S,g,c,at,fade,R,O,P,L,poly,clip,grad,spot,glow,light,cam,begin,end,sparkle,hand,txt:lettering,slug}
}
const script62={
 A:'M-.7 4.7 Q.4 -1.5 3.1 -4.6 Q4.9 -2.8 5.6 4.4 M.3 1.3 L5 .9',
 C:'M5.6 -3.4 C.1 -9.1 -2.8 8.9 5.6 3.4',
 D:'M.6 4.4 L.5 -4.4 C7.9 -5.2 7.7 4.8 .6 4.4Z',
 E:'M5.5 -4.2 L.5 -4.5 Q.1 -.4 .3 4.4 L5.7 4 M.3 0 L4.8 -.4',
 H:'M-.1 4.7 L.3 -4.6 M5.5 4.6 L5.2 -4.4 M-.1 .2 Q2.8 .6 5.3 -.2',
 L:'M.5 -4.6 Q-.1 2.6 .4 4.4 L5.2 3.9',
 M:'M-.2 4.6 Q0 -3 .5 -4.3 L3 .7 L5.9 -4.5 Q6.4 .6 6 4.4',
 N:'M.1 4.4 Q-.1 -4 .4 -4.5 Q4.4 3.9 5.5 4.5 L5.9 -4.5',
 O:'M3.3 -4.4 C-.4 -5.4 -1.7 4.4 2.4 4.5 C6.4 4.2 6.5 -4.9 2.8 -4.4',
 P:'M.4 4.6 L.2 -4.2 C7.2 -6.1 7.7 .8 .4 .6',
 R:'M.5 4.5 L.2 -4.3 C7.4 -6 7.3 .7 .4 .3 L5.9 4.4',
 S:'M5.5 -3.5 C1.8 -6.5 -2.1 -1.5 2.2 -.3 C9.4 1.5 3 6.9 -.3 3.1',
 T:'M-.7 -4.5 Q2.5 -4.1 5.9 -4.6 M2.7 -4.2 L2.4 4.6',
 U:'M.2 -4.3 C-1.1 7.5 5.7 7.6 5.4 -4.4',
 Y:'M-.4 -4.5 L2.7 -.4 L5.5 -4.7 M2.7 -.5 L2.3 4.6'
}
const curves={
 '3':'M0 -4 Q6 -5.8 5 -2.3 Q4.7 -.5 1.7 -.25 C8 -1 6 6 0 4.1',
 '5':'M5.4 -4.5 H.7 L.2 -.3 Q5.8 -2 5.5 2 Q5 5.9 0 4',
 '8':'M2.7 -.15 C-1.1 -1 -.35 -4.6 2.7 -4.6 C6 -4.6 6.5 -1.1 2.7 -.15 C-1.5 1 -.7 4.6 2.7 4.6 C6.1 4.6 7.2 1.1 2.7 -.15Z',
 '$':'M5.1 -3 C2 -5.5 -2.8 -1.8 2.6 -.2 C8.4 1.4 3.8 5.5 .1 3 M2.7 -5.1 L2.7 5.1',
 'S':'M5.2 -3.5 C1.7 -6.5 -2.7 -1.8 2.6 -.2 C8.2 1.3 3.5 6.3 .1 3.6'
}
const abc={"0":"190702205062674919","1":"072920/0050","2":"08194968560060","3":"081949685634/3463512001","4":"5059/290363","5":"690905456452412001","6":"5949190702104061644515","7":"096920","8":"1545684919071545635120010215","9":"054566491907154566625120","A":"003960/1555","B":"000949685634/043454624000","C":"6749190702104062","D":"000929486762402000","E":"69090060/0535","F":"000969/0545","G":"67491907021040626333","H":"0900/0565/6960","I":"1910","J":"29696241201002","K":"0900/0369/2460","L":"090060","M":"0009346960","N":"00096069","O":"18070310406167594818","P":"00094968563404","Q":"190702205062674919/3260","R":"00094968563404/3460","S":"68491907154362411001","T":"0969/3930","U":"090220406269","V":"093069","W":"0910365069","X":"0960/0069","Y":"093469/3430","Z":"09690060","$":"68491907154362411001/3930","+":"0565/3832","-":"1565",".":"1110","!":"19131110","?":"071949586734/3130","/":"0069",":":"1615/1211","%":"0069/091928170709/415262604041"}
module.exports={studio,K,W,PI,TAU,sin,cos,abs,min,max,clamp,norm,mix,ease,easeOut,pop,noise}
