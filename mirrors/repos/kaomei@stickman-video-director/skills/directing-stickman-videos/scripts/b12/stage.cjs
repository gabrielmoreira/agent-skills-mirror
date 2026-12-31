'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process');
const {once}=require('node:events'),{createHash}=require('node:crypto');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const legacy=require('./actors.cjs'),ink=require('./ink.cjs'),finish=require('./paper.cjs');
const draw=(g,o,t,pass)=>(o.a.rig==='ink'?ink:legacy).draw(g,o,t,pass);
function pose(a,t,at,items){
 const o=legacy.pose(a,t,at,items);
 return a.rig==='ink'?ink.fit(o,t,at):o;
}
const {mix}=require('./sound.cjs');
const ensure=(ok,m)=>{if(!ok)throw Error(m)};
const fps=30,hash=b=>createHash('sha256').update(b).digest('hex');
const color=v=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v);
function track(rows,n,max,start=0){
 let last=-1;
 ensure(Array.isArray(rows)&&rows.length&&rows[0][0]===start,'Missing initial pose at '+start);
 for(const row of rows){
  ensure(Array.isArray(row)&&row.length===n+1&&row.every(Number.isFinite)&&row[0]>last&&row[0]<=max,'Invalid keyframe '+row);
  last=row[0];
 }
}
function read(rows,t,smoothPath=false){
 const end=rows.findIndex(r=>r[0]>t);
 if(end<=0)return rows[end===0?0:rows.length-1].slice(1);
 const a=rows[end-1],b=rows[end],u=(t-a[0])/(b[0]-a[0]);
 // Positions in continuous flight use slope-limited Hermite tangents.
 // A held key, a reversal or a shot boundary retains a zero tangent.
 const tangent=(k,i)=>{
  if(k<=0||k===rows.length-1)return 0;
  const p=rows[k-1],q=rows[k],r=rows[k+1];
  const l=(q[i]-p[i])/(q[0]-p[0]),h=(r[i]-q[i])/(r[0]-q[0]);
  return l*h>0?2*l*h/(l+h):0;
 };
 return b.slice(1).map((v,i)=>{
  const base=a[i+1]+(v-a[i+1])*u*u*(3-2*u);
  if(!smoothPath||i>1)return base;
  return base+u*(1-u)*(b[0]-a[0])*((1-u)*tangent(end-1,i+1)-u*tangent(end,i+1));
 });
}
async function build(b,dir){
 const modern=b.version===2;
 if(modern)b={...b,cast:b.cast.map(ink.actor)};
 ensure((modern||b.version===1)&&b.mode==='wordless'&&typeof b.script==='string'&&b.script.trim()&&color(b.sky),'Expected v1 or v2 wordless script with sky color');
 const n=b.seconds*fps;
 ensure(Number.isInteger(n)&&n>=30&&n<=3600,'Use 1–120s in full frames');
 const textures=new Map();
 async function art(f){
  if(textures.has(f))return;
  ensure(typeof f==='string'&&/^[\w-]+\.(svg|png|webp|jpg)$/i.test(f),'Use local artwork filenames');
  const p=path.join(dir,f),st=fs.lstatSync(p);
  ensure(st.isFile()&&st.size<20000000,'Use regular local artwork under 20 MB');
  const buf=fs.readFileSync(p);
  if(/\.svg$/i.test(f)||buf.toString('utf8',0,256).includes('<svg')){
   const text=buf.toString();
   ensure(!/<!doctype|<!entity|<script|<image|<foreignObject|@import|href\s*=\s*["'](?!#)|url\(\s*(?!#)/i.test(text),'Use self-contained SVG paths only');
  }
  const img=await loadImage(buf);
  ensure(img.width>0&&img.height>0,'Unreadable artwork '+f);textures.set(f,img);
 }
 const ids=new Set();
 for(const a of b.cast){
  ensure(/^[a-z]\w*$/i.test(a.id)&&!ids.has(a.id)&&[1,-1].includes(a.face)&&a.size>=.2&&a.size<=2,'Invalid cast');
  ids.add(a.id);
  ensure(['skin','hair','trim','shade','glove','coat'].every(k=>color(a[k]))&&(modern?
   a.rig==='ink'&&['knit','goggles'].includes(a.hat)&&color(a.capColor)&&[undefined,'rescue','patch'].includes(a.badge):
   a.rig==='night'?['knit','cap'].includes(a.hat):a.rig==null&&['bun','spectacles','cap','crop'].includes(a.hat)),'Invalid character palette or silhouette');
  if(modern&&a.air){
   track(a.air,2,b.seconds);ensure(a.air.every(([,light,wind])=>light>=0&&light<=1&&Math.abs(wind)<=1),'Bad rim light or wind');
  }
  for(const [key,num] of Object.entries({move:4,near:2,far:2,eyes:3,walk:1}))track(a[key],num,b.seconds);
  ensure(a.mood[0][0]===0&&a.mood.every(([t,m],i)=>t>=0&&t<b.seconds&&(!i||t>a.mood[i-1][0])&&['calm','worry','focus','shock','awe','smile','joy'].includes(m)),'Invalid mood');
 }
 ensure(new Set(b.layers.map(l=>l.d)).size>=2,'Need distinct plane depths');
 ensure(ids.size&&b.shots.length&&b.layers.length>=2&&b.shots[0][0][0]===0,'Missing cast, shots or planes');
 b.shots.forEach((shot,i)=>{
  const start=shot[0][0];
  ensure(!i||start>b.shots[i-1].at(-1)[0],'Overlapping camera shots');
  track(shot,3,b.seconds,start);
  ensure(shot.every(k=>k[3]>=.25&&k[3]<=6),'Invalid camera zoom');
 });
 for(const a of b.layers){
  ensure([a.d,a.x,a.y,a.w,a.h].every(Number.isFinite)&&a.w>0&&a.h>0&&a.d>=0&&a.d<4&&b.shots.every(shot=>shot.every(k=>1+a.d*(k[3]-1)>0)),'Invalid plane');
  if(a.blend)ensure(modern&&['screen','multiply'].includes(a.blend),'Invalid layer blend');
  if(a.offset)track(a.offset,2,b.seconds);
  if(a.motion){
   track(a.motion,5,b.seconds);
   ensure(a.motion.every(r=>r[4]>0&&r[5]>=0&&r[5]<=1),'Invalid layer scale or alpha')
  }
  if(a.pin)ensure(a.pin.length===2&&a.pin.every(Number.isFinite),'Bad layer pivot');
  if(a.clip)ensure(a.clip.length===4&&a.clip.every(Number.isFinite)&&a.clip[2]>0&&a.clip[3]>0,'Bad action mask');
  await art(a.src);
 }
 for(const p of b.items){
  ensure(/^[a-z]\w*$/i.test(p.id)&&!ids.has(p.id)&&p.w>0&&p.h>0,'Invalid prop id or size');ids.add(p.id);
  track(p.track,5,b.seconds);
  await art(p.src); if(p.wing)await art(p.wing);
  for(const [id,side,from,to,dx,dy] of p.hold||[]){
   ensure(b.cast.some(a=>a.id===id)&&['near','far'].includes(side)&&[from,to,dx,dy].every(Number.isFinite)&&from>=0&&from<to&&to<=b.seconds&&Math.abs(dx)<=p.w/2&&Math.abs(dy)<=p.h/2,'Invalid hand contact');
  }
  if(p.beam)ensure(modern&&p.light&&p.beam.length===4&&p.beam.every(Number.isFinite)&&p.beam[2]>0&&p.beam[3]>0,'Bad beam');
  if(p.light)ensure(color(p.light),'Bad light color');
 }
 if(b.field)ensure(!b.sfx?.length,'Choose the recorded or the synthesized cue list');
 if(modern)ensure(b.foley?.length&&!b.field&&!b.sfx,'Use a motivated Foley track for board v2');
 const audio=modern?require('./ink-sound.cjs').mix(b.seconds,b.foley):b.field?require('./foley.cjs').mix(b.seconds,b.field):mix(b.seconds,b.sfx);
 const tall=b.ratio==='9:16',W=tall?1080:1920,H=tall?1920:1080;
 const canvas=createCanvas(W,H),g=canvas.getContext('2d');
 const vig=g.createRadialGradient(W/2,H/2,420,W/2,H/2,1140);
 vig.addColorStop(0,'#150c2400');vig.addColorStop(1,'#09122a61');
 const grain=createCanvas(480,270),gc=grain.getContext('2d'),im=gc.createImageData(480,270);
 let seed=2;
 for(let i=0;i<im.data.length;i+=4){
  seed=seed*48271%2147483647;
  im.data[i]=im.data[i+1]=im.data[i+2]=seed%2?255:0;im.data[i+3]=seed%12;
 }
 gc.putImageData(im,0,0);
 const grade=modern?finish.paper(g):null;
 function state(frame){
  const t=frame/fps,at=r=>read(r,t),items=Object.create(null);
  for(const spec of b.items){
   const [x,y,r,flap,glow]=read(spec.track,t,spec.smoothPath);
   items[spec.id]={spec,x,y,r,flap,glow};
  }
  const actors=b.cast.map(a=>pose(a,t,at,items));
  const shot=b.shots.findLast(r=>r[0][0]<=t);
  return {frame,t,at,items,actors,cam:at(shot)};
 }
 function audit(){
  const last=Object.create(null),counts=Object.create(null),both=Object.create(null),vis=Object.create(null);
  let reach=0,jump=0,fast=0,minGap=Infinity,gripError=0;
  for(let k=0;k<n;k++){
   const {actors,items,cam:[X,Y,z]}=state(k);
   const owners=Object.create(null);
   for(const o of actors){
    if(modern){
     const [a,b]=o.arms.map(h=>h.world);
     minGap=Math.min(minGap,Math.hypot(a[0]-b[0],a[1]-b[1])/o.s);
     ensure(minGap>=25,'Overlapping hands '+o.a.id+' at '+k);
    }
    for(const [i,h] of o.arms.entries()){
     const name=o.a.id+i;
     ensure(h.len<=244,'Unreachable hand '+name+' at '+k+' ('+h.len.toFixed(1)+')');
     reach=Math.max(reach,h.len);
     const prev=last[name];
     if(prev){
      const travel=Math.hypot(h.world[0]-prev.world[0],h.world[1]-prev.world[1]);
      if(prev.target!==h.target){
       jump=Math.max(jump,travel);ensure(travel<15,'Contact discontinuity '+name+' frame '+k+' Δ'+travel.toFixed(2));
      }
      fast=Math.max(fast,travel);
     }
     last[name]=h;
     if(h.target){
      if(modern){
       const p=items[h.target],t=k/fps;
       const [,,,,dx,dy]=p.spec.hold.find(([id,side,a,b])=>id===o.a.id&&side===(i?'near':'far')&&a<=t&&t<b);
       const c=Math.cos(p.r),s=Math.sin(p.r);
       gripError=Math.max(gripError,Math.hypot(h.world[0]-p.x-dx*c+dy*s,h.world[1]-p.y-dx*s-dy*c));
       ensure(gripError<.01,'Loose grip '+h.target+' at '+k);
      }
      const key=o.a.id+'_'+h.target;counts[key]=(counts[key]||0)+1;
      (owners[h.target]??=new Set()).add(o.a.id);
     }
    }
   }
   for(const [id,set] of Object.entries(owners))if(set.size>1)both[id]=(both[id]||0)+1;
   for(const item of Object.values(items)){
    const id=item.spec.id;
    if(Math.abs(item.x-X)*z<W/2.4&&Math.abs(item.y-Y)*z<H/2.4)vis[id]=(vis[id]||0)+1;
   }
  }
  for(const p of b.items)ensure(vis[p.id],'Unseen object '+p.id);
  return {...(modern?{rig:'ink',minWristGap:+minGap.toFixed(2),maxGripError:+gripError.toFixed(4),cues:b.foley.length}:{}),frames:n,actors:b.cast.map(a=>a.id),planes:b.layers.length,shots:b.shots.length,handFrames:counts,
   jointFrames:both,visibleCenters:vis,maxReach:+reach.toFixed(2),maxSwitchDelta:+jump.toFixed(3),maxHandStep:+fast.toFixed(2)};
 }
 function paint(k){
  const {actors,items,t,at,cam:[X,Y,z]}=state(k);
  g.fillStyle=b.sky;g.fillRect(0,0,W,H);
  function plane(d){
   g.save();g.translate(W/2,H/2);
   const scale=1.2*(1+d*(z-1));g.scale(scale,scale);g.translate(-800-(X-800)*d,-450-(Y-450)*d);
  }
  function layer(a){
   plane(a.d);const [dx,dy]=a.offset?at(a.offset):[0,0];
   if(a.clip){g.beginPath();g.rect(...a.clip);g.clip()}
   if(a.motion){
    const [x,y,angle,scale,opacity]=read(a.motion,t,true),[u,v]=a.pin||[0,0];
    if(opacity===0){g.restore();return}
    g.translate(x+u,y+v);g.rotate(angle);g.scale(scale,scale);g.translate(-u,-v);g.globalAlpha=opacity
   }
   if(a.blend)g.globalCompositeOperation=a.blend;
   g.drawImage(textures.get(a.src),a.x+dx,a.y+dy,a.w,a.h);g.restore();
  }
  for(const a of b.layers)if(!a.front)layer(a);
  plane(1);for(const o of actors)draw(g,o,t,'body');
  for(const {spec:p,x,y,r,flap} of Object.values(items)){
   g.save();g.translate(x,y);g.rotate(r);
   g.drawImage(textures.get(p.src),-p.w/2,-p.h/2,p.w,p.h);
   if(p.wing){
    g.rotate(flap);g.drawImage(textures.get(p.wing),-p.w/2,-p.h/2,p.w,p.h);
   }
   g.restore();
  }
  for(const o of actors)draw(g,o,t,'front');
  for(const item of Object.values(items)){
   const {spec:p,x,y,glow}=item;if(!p.light||glow<=0)continue;
   if(p.beam){finish.beam(g,item);continue}
   g.save();g.globalCompositeOperation='screen';g.globalAlpha=Math.min(1,glow);
   const size=p.w*2.55,grad=g.createRadialGradient(x,y,0,x,y,size);
   for(const [off,a] of [[0,'fe'],[.055,'de'],[.18,'73'],[.50,'26'],[1,'00']])grad.addColorStop(off,p.light+a);
   g.fillStyle=grad;g.fillRect(x-size,y-size,size*2,size*2);g.restore();
  }
  g.restore();for(const a of b.layers)if(a.front)layer(a);
  g.fillStyle=vig;g.fillRect(0,0,W,H);g.drawImage(grain,0,0,W,H);if(grade)grade();
  return canvas;
 }
 return {W,H,state,audit,paint,n,audio};
}
async function encode(play,dest){
 const tmp=fs.mkdtempSync(path.join(path.dirname(dest),'.b12-'));
 const out=path.join(tmp,'film.mp4');
 const enc=spawn('ffmpeg',['-v','error','-nostdin','-f','rawvideo','-pix_fmt','rgba','-s',play.W+'x'+play.H,'-framerate','30','-i','pipe:0',
  '-f','f32le','-ar','48000','-ac','2','-i','pipe:3','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-threads','4','-preset','fast','-crf','15',
  '-c:a','aac','-b:a','192k','-f','mp4','-movflags','+faststart','-n',out],{stdio:['pipe','ignore','inherit','pipe']});
 const done=once(enc,'close');let fail=null;
 enc.stdio[3].on('error',e=>fail=e);enc.stdin.on('error',e=>fail=e);
 enc.stdio[3].end(play.audio);
 try{
  for(let i=0;i<play.n;i++){
   const buf=Buffer.from(play.paint(i).data());
   if(!enc.stdin.write(buf))await once(enc.stdin,'drain');
  }
  enc.stdin.end();
  const [rc]=await done;
  ensure(!rc&&!fail,'Encoding failed '+rc);
 }catch(e){enc.kill();throw e}
 const result=spawnSync('ffprobe',['-v','error','-show_streams','-of','json',out],{encoding:'utf8'});
 const streams=JSON.parse(result.stdout).streams;
 ensure(streams[0].nb_frames==play.n&&streams[1].codec_name==='aac','Encoded stream check failed');
 try{fs.linkSync(out,dest)}catch(e){
  if(!['EPERM','ENOTSUP','EOPNOTSUPP','EXDEV'].includes(e.code))throw e;
  fs.copyFileSync(out,dest,fs.constants.COPYFILE_EXCL);
 }
 fs.unlinkSync(out);fs.rmdirSync(tmp);
}
async function study(){
 const a={id:'test',face:1,size:1,hat:'crop',hair:'#522622',skin:'#ffe1bb',trim:'#ff7500',shade:'#123456',glove:'#323652',coat:'#6592ab',
 move:[[0,800,772,0,0],[1,830,772,7,3]],eyes:[[0,0,0,0]],walk:[[0,0]],near:[[0,-67,-128]],far:[[0,90,-154]],mood:[[0,'calm']]};
 function frame(t){
  const c=createCanvas(1600,900),g=c.getContext('2d'),o=pose(a,t,k=>read(k,t),{});
  draw(g,o,t,'body');draw(g,o,t,'front');return hash(c.data());
 }
 const first=frame(0);ensure(first===frame(0)&&first!==frame(1),'Pose replay failed');
 Object.assign(a,ink.actor({hat:'knit'}));
 const coat=frame(0);ensure(coat===frame(0)&&coat!==first&&coat!==frame(1),'Ink replay failed');
 a.hat='goggles';a.braid=true;
 ensure(frame(0)!==coat,'Missing silhouette change');
 return {style:'B12',repeated:true,pose:first,ink:coat};
}
module.exports={build,encode,study};
