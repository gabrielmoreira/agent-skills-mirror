'use strict';
const {spawnSync}=require('node:child_process'),path=require('node:path');
const catalog=require('./field/credits.json');
function mix(duration,cues){
 const samples=new Map(),rate=48000,bus=new Float32Array(Math.round(rate*duration)*2);
 function clip(id){
  if(!Object.hasOwn(catalog,id))throw Error('Unknown recorded effect '+id);
  if(samples.has(id))return samples.get(id);
  const r=spawnSync('ffmpeg',['-v','error','-nostdin','-i',path.join(__dirname,'field',id+'.mp3'),'-f','f32le','-ar','48000','-ac','1','-'],{maxBuffer:4*1024**2});
  if(r.status||!r.stdout?.length)throw Error('Cannot decode '+id);
  const pcm=new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length/4);
  samples.set(id,pcm);return pcm;
 }
 for(const [start,id,gain,pan=0,speed=1,length=0,skip=0,rolloff=16000,room=.18,fadeIn=.002,fadeOut=.027] of cues){
  if(![start,gain,pan,speed,length,skip,rolloff,room,fadeIn,fadeOut].every(Number.isFinite)||start<0||start>=duration||gain<=0||gain>3||Math.abs(pan)>1||speed<.18||speed>3||skip<0||length<0||rolloff<40||rolloff>24000||room<0||room>1||Math.min(fadeIn,fadeOut)<0)throw Error('Bad field cue '+id);
  const audio=clip(id),offset=Math.round(start*rate),n=Math.min((bus.length>>1)-offset,Math.floor((audio.length-1-skip*rate)/speed),Math.round((length||duration)*rate));
  if(n<1)throw Error('Empty cue '+id);
  const k=1-Math.exp(-6.2831853*rolloff/rate);
  let low=0;
  for(let i=0;i<n;i++){
   const p=skip*rate+i*speed,l=Math.floor(p),a=audio[l]+(audio[l+1]-audio[l])*(p-l);
   low+=k*(a-low);
   const v=low*gain*Math.min(1,i/Math.max(1,fadeIn*rate),(n-i)/Math.max(1,fadeOut*rate));
   const j=(offset+i)*2;
   bus[j]+=v*Math.sqrt(1-pan);bus[j+1]+=v*Math.sqrt(1+pan);
   if(room){
    if(j+5301<bus.length){bus[j+3600]+=v*.43*room;bus[j+5301]+=v*.54*room}
    if(j+17001<bus.length){bus[j+10080]+=v*.28*room;bus[j+17001]+=v*.13*room}
   }
  }
 }
 let peak=0;
 for(let j=0;j<bus.length;j++){
  bus[j]=.905*Math.tanh(bus[j]*1.48);
  peak=Math.max(peak,Math.abs(bus[j]))
 }
 if(!peak)throw Error('Empty Foley bus');
 return Buffer.from(bus.buffer)
}
module.exports={mix};
