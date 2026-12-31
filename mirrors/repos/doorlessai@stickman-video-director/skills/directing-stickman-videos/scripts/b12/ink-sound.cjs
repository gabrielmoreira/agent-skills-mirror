'use strict'
// Stereo Foley for ink boards. One seeded render per board, no files or external services.
const {spawnSync}=require('node:child_process'),path=require('node:path')
const credits=require('./field/credits.json')
const S=48000,sec=t=>Math.round(t*S),gain=db=>10**(db/20)
const {sin,cos,PI,exp,min,max,abs}=Math
const ensure=(v,msg)=>{if(!v)throw Error(msg)}
function ff(args,input){
 const p=spawnSync('ffmpeg',args,{input,maxBuffer:8*1024*1024})
 ensure(p.status===0,'Foley processing failed '+(p.error?.message||p.stderr.toString().slice(-350)))
 return p
}
// Cascaded two-pole high and low cuts.
function band(src,hp,lp){
 const v=src.slice()
 for(const [freq,high] of [[hp,true],[lp,false]]){
  const a=2*PI*freq/S,c=cos(a),alpha=sin(a)/Math.SQRT2,inv=1/(1+alpha)
  const b=(1+(high?c:-c))*.5*inv,u=high?-2:2,k=2*c*inv,m=(alpha-1)*inv
  let x1=0,x2=0,y1=0,y2=0
  for(let i=0;i<v.length;i++){
   const x=v[i],y=b*(x+u*x1+x2)+k*y1+m*y2
   v[i]=y;x2=x1;x1=x;y2=y1;y1=y
  }
 }
 return v
}
function level(x,cap=Infinity){
 let p=0,r=0
 for(const v of x){p=max(p,abs(v));r+=v*v}
 return max(1e-9,Math.sqrt(r/x.length),p/cap)
}
// Two narrow passes keep close breathing distinct from broadband wind and water.
function formant(src,hp,lp){
 const mid=Math.sqrt(hp*lp),w=2*PI*mid/S,alpha=sin(w)*(lp-hp)/(2*mid)
 const a=alpha/(1+alpha),b=2*cos(w)/(1+alpha),c=(alpha-1)/(1+alpha),y=src.slice()
 for(let pass=0;pass<2;pass++){
  let x1=0,x2=0,y1=0,y2=0
  for(let i=0;i<y.length;i++){
   const x=y[i],v=a*(x-x2)+b*y1+c*y2
   y[i]=v;x2=x1;x1=x;y2=y1;y1=v
  }
 }
 return y
}
function colors(x,parts,breath=false){
 const buf=new Float32Array(x.length)
 for(const [hp,lp,g] of parts){
  const a=(breath?formant:band)(x,hp,lp),k=g/level(a)
  for(let i=0;i<a.length;i++)buf[i]+=k*a[i]
 }
 return buf
}
function measure(mix){
 const p=ff(['-hide_banner','-nostats','-f','f32le','-ar','48000','-ac','2','-i','-','-af',
  'loudnorm=I=-16:TP=-1.8:LRA=11:print_format=json','-f','null','-'],Buffer.from(mix.buffer))
 const s=p.stderr.toString()
 return Number(JSON.parse(s.slice(s.lastIndexOf('{'),s.lastIndexOf('}')+1)).input_i)
}
function master(mix){
 const z=new Float32Array(mix.length)
 for(let i=0;i<mix.length;i++)mix[i]*=min(1,((mix.length>>1)-1-(i>>1))/(S*.026))
 let db=-16-measure(mix)
 ensure(Number.isFinite(db)&&db<45,'Unusable Foley level')
 for(let pass=0;pass<4;pass++){
  const k=gain(db)
  for(let i=0;i<z.length;i++){
   const v=mix[i]*k,a=abs(v)
   z[i]=a<.48?v:Math.sign(v)*(.48+.154*Math.tanh((a-.48)/.154))
  }
  const err=-16-measure(z)
  if(abs(err)<.04)return Buffer.from(z.buffer)
  ensure(Number.isFinite(err),'Bad master')
  db+=err
 }
 return Buffer.from(z.buffer)
}
function mix(seconds,events){
 let seed=4823
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const noise=n=>Float32Array.from({length:n},()=>random()+random()+random()+random()-2)
 const frames=sec(seconds),out=new Float32Array(frames*2),bank=new Map()
 function source(id){
  ensure(Object.hasOwn(credits,id)&&credits[id].license==='CC0-1.0','Unknown field effect '+id)
  if(!bank.has(id)){
   const pcm=ff(['-v','error','-nostdin','-i',path.join(__dirname,'field',id+'.mp3'),'-ar','48000','-ac','1','-f','f32le','-']).stdout
   bank.set(id,new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4))
  }
  return bank.get(id)
 }
 function generator(id,n,f){
  const v=new Float32Array(n),d=n/S
  if(id==='pulse'||id==='glass'||id==='drop'){
   for(let i=0;i<n;i++){
    const t=i/S,u=i/n
    if(id==='pulse'){
     const ph=2*PI*(.38*f*t+.62*f*.037*(1-exp(-t/.037)))
     v[i]=(sin(ph)+.28*sin(2.008*ph)+.14*sin(3.034*ph))*exp(-3.7*u)
    }else if(id==='drop'){
     v[i]=sin(2*PI*f*(t-.005*(1-exp(-t/.007))))*exp(-15*u)
    }else{
     for(const [k,h,g] of [[5,1,1],[7,1.786,.76],[8,2.92,.62],[12,4.38,.24]])v[i]+=exp(-k*u)*sin(2*PI*f*h*t)*g
    }
   }
   return v
  }
  const x=noise(n)
  let ph=0,w=0
  if(id==='rasp'){
   for(let i=0;i<n;i++){
    if(i%2527===0)w=random()-.5
    ph=(ph+f*(.95+.07*sin(13*i/S)+.26*w-.12*i/n)/S)%1
    x[i]=exp(-ph*8)-.19+.26*x[i]
   }
  }
  const bands={inhale:[[481,744,.69],[1163,1797,1],[2595,4010,.44]],exhale:[[321,496,.69],[785,1214,1],[1655,2559,.44]],
   rasp:[[70,210,1],[300,490,.87],[680,1050,.47],[1300,1800,.17]],drag:[[530,1420,1],[2510,3770,.58],[4070,6670,.38]],
   rush:[[58,312,1],[370,1330,.35]],surf:[[54,275,1],[360,2200,.68],[2400,7200,.27]]}
  ensure(Object.hasOwn(bands,id),'Unknown texture')
  const y=colors(x,bands[id],id==='inhale'||id==='exhale')
  for(let i=0;i<n;i++){
   const u=i/n,t=i/S
   if(id==='rasp')y[i]*=sin(PI*u)**1.33*(.72+.18*sin(41*t))
   else if(id==='drag'){
    if(i%369===0)w=random()
    y[i]*=w*w*(.66+.34*sin(2*PI*(41*t+129*t*t)))
   }else if(id==='rush')y[i]*=sin(PI*u**.76)**2.7*(.92+.12*cos(101*t))
   else if(id==='surf')y[i]*=(.37+.58*sin(PI*u)**2)*(.88+.12*sin(5*t))
   else y[i]*=(u<.1 ? 10*u : u<.6 ? 1-.36*(u-.1) : u<.77 ? .82-.46*(u-.6)/.17 : .36*(1-u)/.23)*(.93+.061*sin(t*66)+.046*cos(t*113))
  }
  return y
 }
 ensure(Array.isArray(events)&&events.length>0,'Missing Foley events')
 const synth=['pulse','glass','drop','inhale','exhale','rasp','drag','rush','surf']
 for(const [start,id,db,pan=0,duration=0,opt={}] of events){
  const breath=id==='inhale'||id==='exhale'
  const {speed=1,skip=0,hp=id==='pulse'?27:50,lp=11500,attack=breath ? .013 : .003,release=.043,room=breath ? .06 : .16,hz=id==='glass'?660:id==='drop'?1180:98}=opt
  ensure([start,db,pan,duration,speed,skip,hp,lp,attack,release,room,hz].every(Number.isFinite)&&start>=0&&start<seconds&&abs(pan)<=1&&
   duration>=0&&duration<=120&&speed>=.18&&speed<=3&&skip>=0&&hp>=20&&hp<lp&&lp<23000&&min(attack,release)>0&&
   room>=0&&room<=1&&hz>=20&&hz<=3500&&db>=-72&&db<=0,'Invalid Foley event '+id)
  const begin=sec(start),n=min(frames-begin,sec(duration||seconds))
  let v
  if(synth.includes(id)){
   ensure(duration>0&&skip===0&&speed===1,'Give '+id+' a length, no skip or speed')
   v=generator(id,n,hz)
  }else{
   const a=source(id),i0=sec(skip),len=min(n,Math.floor((a.length-1-i0)/speed))
   ensure(len>1,'Empty field cue '+id)
   v=new Float32Array(len)
   for(let i=0;i<len;i++){
    const k=i0+i*speed,j=Math.floor(k)
    v[i]=a[j]+(a[j+1]-a[j])*(k-j)
   }
  }
  v=band(v,hp,lp)
  const k=gain(db-(breath?3:0))/level(v,5.2)
  for(let i=0;i<v.length;i++)v[i]*=k*sin(.5*PI*min(1,i/(S*attack),(v.length-1-i)/(S*release)))**2
  function send(x,delay,g,p){
   const at=begin+sec(delay),len=min(frames-at,x.length)
   const l=g*cos((p+1)*PI/4),r=g*sin((p+1)*PI/4)
   for(let i=0;i<len;i++){out[2*(at+i)]+=x[i]*l;out[2*(at+i)+1]+=x[i]*r}
  }
  send(v,0,1,pan)
  if(room){
   const rv=band(v,94,2950)
   for(const [a,b,c] of [[.023,.72,-.69],[.044,.63,.83],[.087,.5,-.36],[.123,.25,.56],[.168,.22,-.85],[.215,.11,.14]])send(rv,a,room*b,c)
  }
 }
 return master(out)
}
module.exports={mix}
