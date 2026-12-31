'use strict';
// Seeded, non-musical Foley. Cue format [seconds, sound, gain, pan, length].
const rate=48000, {sin,exp,PI}=Math;
const types=['step','clack','tick','spring','air','flap','spark','rumble','wind','cloth','click'];
function mix(length,cues){
 const frames=Math.round(length*rate),out=new Float32Array(frames*2);
 let seed=985;
 const noise=()=>((seed=seed*16807%2147483647)/1073741824-1);
 for(const [start,type,gain,pan,duration] of cues){
  if(!types.includes(type)||![start,gain,pan,duration].every(Number.isFinite)||start<0||start>=length||Math.abs(pan)>1||gain<=0||gain>2||duration<=0)
    throw Error('Invalid Foley cue '+type);
  let low=0,mid=0,phase=0,second=0;
  const offset=Math.round(start*rate);
  for(let i=offset;i<Math.min(frames,offset+rate*duration);i++){
   const t=(i-offset)/rate,u=t/duration,n=noise(),tau=t*2*PI;
   low+=.024*(n-low);mid+=.34*(n-mid);
   const impact=exp(-u*8),sw=sin(u*PI)**2;
   let v;
   switch(type){
    case 'wind':v=(low+.04*mid)*(.82+.18*sin(t*1.31)+.12*sin(t*.74))*Math.min(1,t*3,(duration-t)*2);break;
    case 'rumble':v=low*sw+sin(tau*50)*.06*sw;break;
    case 'step':v=(.37*sin(tau*(128-80*u))+low*2.2+mid*.47)*impact+.11*mid*exp(-Math.abs(t-.087)*40);break;
    case 'clack':v=(sin(tau*376)*.33+sin(tau*630)*.11+mid*.55+low)*impact;break;
    case 'tick':case 'click':v=(sin(tau*(type==='tick'?2377:1431))*.34+mid*.7)*impact;break;
    case 'spring':v=sw*(sin(tau*(397+180*u))*.22+mid*.33)*(.45+.55*sin(tau*(15+9*u)));break;
    case 'cloth':v=sw*(mid*.29+low);break;
    case 'flap':v=sw*(mid*.28+low*2+sin(tau*(130-56*u))*.1);break;
    case 'air':v=sw*(low*2+.28*mid+.045*sin(tau*(260+u*76)));break;
    case 'spark':phase+=2*PI*(550+1250*u+80*sin(23*t))/rate;second+=2*PI*(2430-620*u)/rate;
     v=(sin(phase)*.16+sin(second)*.045+mid*.11)*sw*(.78+.22*cosine(t*125));break;
   }
   const val=v*gain*Math.min(1,t*1200,(duration-t)*250);
   out[i*2]+=val*(1-pan*.6);out[i*2+1]+=val*(1+pan*.6);
  }
 }
 let max=0;for(const v of out)max=Math.max(max,Math.abs(v));
 if(!max)throw Error('Empty sound');
 for(let i=0;i<out.length;i++)out[i]=Math.tanh(1.28*out[i]/max)*.88;
 return Buffer.from(out.buffer);
}
const cosine=Math.cos;
module.exports={mix};
