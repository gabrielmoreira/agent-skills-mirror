// Keep display text intact and match spoken content across Edge boundary splits.
export function tokens(text) {
 return String(text).normalize('NFKC').toLowerCase().replace(/[’‘']/gu,'').match(/[\p{L}\p{M}\p{N}]+|[%+−=$€£¥]/gu)??[];
}
const key=text=>tokens(text).join('');
export function alignPhrases(lines,words) {
 if(!lines?.length||!words?.length)throw Error('Missing semantic phrases or word alignment');
 const events=words.map((w,i)=>({w,i,k:key(w.word??w.text??'')})).filter(e=>e.k);
 let cursor=0;
 const ranges=lines.map(({text},i)=>{
   const goal=key(text), first=events[cursor];
   let got='';
   const fail=reason=>{throw Error('Cue '+(i+1)+' ('+String(text).slice(0,64)+'): '+reason+' near event '+((events[cursor]?.i??words.length)+1)+'. Check wording, numbers or phrase boundaries. Reuse audio with --realign.')};
   if(!goal)fail('no spoken content');
   while(got!==goal){
     const e=events[cursor];
     if(!e)fail('word alignment incomplete');
     got+=e.k;
     if(!goal.startsWith(got))fail(got.startsWith(goal)?'cuts through an aligned word':'Word alignment belongs to another script');
     cursor++;
   }
   const last=events[cursor-1];
   return {first:first.i,last:last.i,start:first.w.start,end:last.w.end};
 });
 if(cursor!==events.length)throw Error('Word alignment belongs to another script; extra words at event '+(events[cursor].i+1));
 return ranges;
}
export function shiftBounds(raw,shift,duration) {
 if(!(Number.isFinite(duration)&&duration>0&&Number.isFinite(shift)))throw Error('Invalid narration duration or offset');
 return raw.map(({word,offsetSec,durSec},index)=>{
  if(!Number.isFinite(offsetSec)||!Number.isFinite(durSec)||durSec<0)throw Error('Invalid word event '+index);
  const a=offsetSec+shift;
  return {index,word,clean:key(word),start:Math.max(0,a),end:Math.min(duration,a+durSec)};
 });
}
export function speechTimeline(lines,words,duration) {
 if(!(duration>0&&Number.isFinite(duration)))throw Error('Invalid audio duration');
 let prev=0;
 for(const w of words){
   if(!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.start<prev||w.end<w.start||w.end>duration+1e-6)
    throw Error('Check word boundary order and audio duration near '+w.word);
   prev=w.start;
 }
 const ranges=alignPhrases(lines,words);
 const ms=t=>Math.min(Math.floor(duration*1000+1e-8),Math.round(t*1000))/1000;
 const shots=new Map();
 const captions=ranges.map(({start:a,end:b},i)=>{
   const next=ranges[i+1]?.start;
   if(next!==undefined && b>next+.00100001)throw Error('Real word overlap after cue '+(i+1)+'; inspect source timestamps');
   const start=ms(a),end=ms(next===undefined?Math.max(b,Math.min(duration-.12,b+.18)):Math.min(next,(b+next)/2));
   const line=lines[i],shot=Number(line.shot??i+1);
   if(end<=start||!Number.isInteger(shot)||(i&&shot<Number(lines[i-1].shot??i)))throw Error('Invalid duration or shot order at cue '+(i+1));
   if(!shots.has(shot))shots.set(shot,{shot,start,end});
   else shots.get(shot).end=end;
   return {start,end,text:String(line.caption||line.text).trim(),shot};
 });
 const items=[...shots.values()];
 const cut=i=>ms((items[i-1].end+items[i].start)/2);
 return {duration,words,captions,shots:items.map(({shot},i)=>({shot,start:i?cut(i):0,end:i+1<items.length?cut(i+1):duration}))};
}
