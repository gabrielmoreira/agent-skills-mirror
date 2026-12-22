// Studio 62 only. Read native tracks as data, never execute project code.
// Sample at the renderer's frame times. Cuts are not counted as travel.
function sample(x,t,tracks,seen=new Set()){
  if(typeof x==='string'&&x.startsWith('@')){
    const k=x.slice(1);
    if(seen.has(k)||!Object.hasOwn(tracks,k))throw Error('Invalid camera track '+k);
    return sample(tracks[k],t,tracks,new Set([...seen,k]));
  }
  if(Array.isArray(x))return x.map(a=>sample(a,t,tracks,seen));
  if(typeof x==='number')return x;
  if(x?.base!==undefined){
    const a=sample(x.base,t,tracks,seen),b=sample(x.offset,t,tracks,seen);
    return a.map((n,i)=>n+b[i]);
  }
  const keys=x?.keys;
  if(!Array.isArray(keys)||!keys.length)throw Error('Invalid B6 camera value');
  let i=0,j=keys.length;
  while(i<j){const mid=(i+j)>>1;if(keys[mid][0]<=t)i=mid+1;else j=mid;}
  if(!i)return keys[0][1];
  const [a,u]=keys[i-1];
  if(i===keys.length||x.ease==='hold')return u;
  const [b,v]=keys[i],r=(t-a)/(b-a);
  const f=({linear:r,smooth:r*r*(3-2*r),in:r*r,out:1-(1-r)**2})[x.ease??'smooth'];
  return Array.isArray(u)?u.map((n,k)=>n+(v[k]-n)*f):u+(v-u)*f;
}
const round=n=>Math.round(n*1000)/1000;
export function motionReview({tracks={},shots},duration){
  const spans=[],flags=[],times=new Set();
  let chain=null;
  function endChain(){
    if(chain&&chain.end-chain.start>=3.5&&chain.count>=2)flags.push({...chain,reason:'repeated-frontality'});
    chain=null;
  }
  for(const [i,s] of shots.entries()){
    const c=s.camera,start=s.start,end=shots[i+1]?.start??duration;
    let prev=null,peak=0,at=start,rest=0,longest=0,until=start,travel=0,turn=0,zoom=0,dolly=0;
    for(let n=Math.ceil(start*30);n/30<end;n++){
      const t=n/30;
      const [aim,w,d,az,el]=[c.aim??[0,0,1],c.span??3,c.distance??6,c.azimuth??0,c.elevation??.1].map(x=>sample(x,t,tracks));
      if(prev){
        const a=Math.hypot(...aim.map((v,k)=>v-prev.aim[k]))/((w+prev.w)/2);
        const b=Math.hypot(az-prev.az,el-prev.el),z=Math.abs(Math.log(w/prev.w)),l=Math.abs(Math.log(d/prev.d));
        travel+=a;turn+=b;zoom+=z;dolly+=l;
        const speed=30*(a+b+z+l);
        if(speed>peak){peak=speed;at=t;}
        rest=speed<.085?rest+1:0;
        if(rest>longest){longest=rest;until=t;}
      }
      prev={aim,w,d,az,el};
    }
    if(peak>0)times.add(round(at));
    const quiet=travel<.12&&turn<.075&&dolly<.15&&zoom<.18;
    if(quiet){
      chain??={start:round(start),count:0};
      chain.count++;chain.end=round(end);
    }else endChain();
    if(longest>=45){
      const from=until-longest/30;
      flags.push({start:round(from),end:round(until),reason:'held-frame'});
      times.add(round((from+until)/2));
    }
    spans.push({start:round(start),end:round(end),aimWidths:round(travel),turnDegrees:round(turn*180/Math.PI),
      logSpanTravel:round(zoom),logDistanceTravel:round(dolly),peakAt:round(at),holdSeconds:round(longest/30)});
  }
  endChain();
  let axis=[];
  for(const shot of [...spans,null]){
    if(shot&&shot.turnDegrees<4&&shot.aimWidths<.22&&shot.logSpanTravel>=.18&&shot.logSpanTravel<.38)axis.push(shot);
    else{
      if(axis.length>=2&&axis.at(-1).end-axis[0].start>=3.4)
        flags.push({start:axis[0].start,end:axis.at(-1).end,reason:'same-axis-push'});
      axis=[];
    }
  }
  if(duration>=6&&spans.length&&!spans.some(s=>s.aimWidths>=.35||s.turnDegrees>=12||s.logDistanceTravel>=.35))
    flags.push({start:0,end:duration,reason:'check-depth-and-zoom-only'});
  return {shots:spans,flags,probe_seconds:[...times].sort((a,b)=>a-b),
    guidance:'Inspect peaks, holds and cut continuity at 1×. Show the cause, carry a visible subject through depth, reveal the result, then settle. Deliberate stillness needs visible action or a reaction. Metrics alone never certify direction.'};
}
