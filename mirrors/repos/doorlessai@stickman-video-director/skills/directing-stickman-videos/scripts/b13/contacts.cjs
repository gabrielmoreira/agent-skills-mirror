'use strict';
// Actor space for rigging, final canvas pixels for verification. Allow mirror cameras.
function point(m,x,y) {
  return [m.a*x+m.c*y+m.e, m.b*x+m.d*y+m.f];
}
function mount([x,y], angle=0, scale=1) {
  const a=scale*Math.cos(angle), b=scale*Math.sin(angle);
  return {a,b,c:-b,d:a,e:x,f:y};
}
// Locate a rigid prop by a contact inside its own artwork, not the image origin.
function anchor(socket, local, angle=0, scale=1) {
  const m=mount(socket,angle,scale);
  const [dx,dy]=point(m,-local[0],-local[1]);
  m.e=dx; m.f=dy; return m;
}
function apply(ctx,m) {
  ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
}
function check(label,ok) {
  if(!ok)throw Error('B13 '+label);
}
function contact(label,a,b,limit=1) {
  check(label+' missing anchor',[a,b].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)));
  const dist=Math.hypot(a[0]-b[0],a[1]-b[1]);
  check(label+' slipped '+dist.toFixed(2)+'px', dist<=limit);
  return dist;
}
function clear(label,y,bottom,gap) {
  check(label+' overlaps support / crop',[bottom,y,gap].every(Number.isFinite)&&bottom-y>=gap);
  return bottom-y;
}
// A held object may move to the next socket only through an explicit gesture.
// Compare observations from the face, arm and prop painters, after their transforms.
function held(label,{arms,grips,tip,mouth,active,rest,fringe,floor,limit,reach,loops,sockets}) {
  check(label+' arm count',arms.length===grips.length && grips.length===2);
  const wrists=arms.map(({root,end},i)=>{
    check(label+' reach '+i,Math.hypot(end[0]-root[0],end[1]-root[1])<=reach);
    return contact(label+' grip '+i,end,grips[i]);
  });
  check(label+' conflicting pose',!(active&&rest));
  if(rest)check(label+' unresolved release',tip[1]-mouth[1]>32);
  const hem=worn(label+' hanging cloth',loops,sockets,false);
  return {hem,grip:Math.max(...wrists),lip:active?contact(label+' lips',tip,mouth):null,
    floor:clear(label+' cloth',fringe,floor,8),safe:clear(label+' cloth',fringe,limit,6)};
}
// At rest, both ends of a headpiece must be back on their original sockets.
// Use an explicit interval for a deliberate throw. Never keep the last flight offset.
function worn(label,observed,seats,airborne) {
  check(label+' seat count',observed.length===seats.length && seats.length>=2);
  return airborne?null:Math.max(...seats.map((p,i)=>contact(label+' seat '+i,observed[i],p)));
}
module.exports={point,mount,anchor,apply,contact,clear,held,worn};
