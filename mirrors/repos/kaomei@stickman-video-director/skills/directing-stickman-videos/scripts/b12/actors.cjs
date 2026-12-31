'use strict';
const {Path2D}=require('@napi-rs/canvas');
const {sin,cos,sqrt,hypot,PI}=Math,ink='#171424',edge='#0e1220';
// Local origin at the planted feet. Contact targets are converted from the action plane.
function pose(a,time,at,items){
 const [x,y,lean,dip]=at(a.move), s=a.size,f=a.face;
 const point=([X,Y])=>[(X-x)/(s*f),(Y-y)/s];
 const world=([X,Y])=>[x+X*s*f,y+Y*s];
 let distance=0;
 for(let i=1;i<a.move.length;i++){
  const [t,X]=a.move[i], [t0,X0]=a.move[i-1];
  if(time<t0)break;
  distance+=Math.abs((time<t?x:X)-X0)/s;
 }
 const phase=distance*PI/125;
 const gait=at(a.walk)[0];
 const bob=dip-12*gait*sin(phase)**2;
 const hip=[0,-196+bob], chest=[lean,-338+bob];
 const head=[lean*1.2+4,-471+bob];
 const arms=[];
 for(const [i,key] of ['far','near'].entries()){
  const u=i?-1:1, shoulder=[chest[0]+u*48,chest[1]+8];
  let [hx,hy]=at(a[key]);
  hx+=u*gait*80*sin(phase);hy+=bob-gait*56*Math.abs(sin(phase));
  let target=null;
  for(const [id,p] of Object.entries(items)){
   for(const [who,side,start,end,dx,dy] of p.spec.hold||[]){
    if(who!==a.id||key!==side||time<start||time>=end)continue;
    if(target)throw Error('Two objects assigned to one hand');
    const {x:X,y:Y,r}=p;
    [hx,hy]=point([X+dx*cos(r)-dy*sin(r),Y+dy*cos(r)+dx*sin(r)]);
    target=id;
   }
  }
  const dx=hx-shoulder[0],dy=hy-shoulder[1],len=hypot(dx,dy);
  const h=Math.min(100,sqrt(Math.max(0,118**2-len**2/4)))/Math.max(.1,len);
  const elbow=[shoulder[0]+dx/2-dy*h,shoulder[1]+dy/2+dx*h];
  arms.push({shoulder,elbow,hand:[hx,hy],len,target,world:world([hx,hy])});
 }
 const [gx,gy,angle]=at(a.eyes);
 return {a,x,y,s,f,gait,phase,bob,hip,chest,head,arms,gx,gy,angle,
  mood:a.mood.filter(m=>m[0]<=time).at(-1)[1],
  blink:(a.blink||[]).some(t=>time>=t&&time<t+.105)};
}
function draw(g,o,time,pass){
 if(o.a.rig==='night')return require('./night.cjs').draw(g,o,time,pass);
 const {a,x,y,s,f,bob,hip,chest,head,arms,phase,gait,gx,gy,angle,mood,blink}=o;
 const {hair,skin,coat,trim,shade,glove,hat}=a;
 const fill=(c,k=ink,w=3.3)=>{if(c){g.fillStyle=c;g.fill()}if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke()}};
 const p=(d,c,k=ink,w=3.3)=>{const q=new Path2D(d);if(c){g.fillStyle=c;g.fill(q)}if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke(q)}};
 const ell=(x,y,r,h,c,k=ink,w=3.3)=>{g.beginPath();g.ellipse(x,y,r,h,0,0,2*PI);fill(c,k,w)};
 const line=(a,b,c,w)=>{g.beginPath();g.moveTo(...a);g.lineTo(...b);fill(null,c,w)};
 const start=(x,y,r=0)=>{g.save();g.translate(x,y);g.rotate(r)},end=()=>g.restore();
 g.save();g.translate(x,y);g.scale(s*f,s);g.lineCap='round';g.lineJoin='round';
 function limb(A,B,C,w){
  for(const [c,r] of [[edge,w+4],['#222333',w]]){
   g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);fill(null,c,r);
  }
 }
 function arm(i){
  const {shoulder:A,elbow:B,hand:C,target}=arms[i];
  limb(A,B,C,13);
  start(...A,Math.atan2(B[1]-A[1],B[0]-A[0])-PI/2);
  p('M-18 3 Q-18 -19 0 -18 Q18 -18 19 3 L15 46 L-16 46Z',i?coat:shade);
  p('M-15 34 L16 34',null,trim,5);end();
  start(...C,Math.atan2(C[1]-B[1],C[0]-B[0]));
  p('M-25 -12 L-12 -14 L-12 14 L-25 12Z',trim);
  p('M-13 -10 Q-9 -17 1 -15 Q19 -15 21 -3 Q23 12 5 15 L-12 11Z',glove);
  p('M-9 -7 Q-9 -22 3 -19 Q10 -17 5 -9',glove,ink,2.7);
  p('M12 2 l7 -1 M11 8 l6 -1',null,ink,1.8);
  end();
 }
 if(pass==='front'){arm(1);g.restore();return}
 ell(0,-1,123,13,'#18152766',null);
 arm(0);
 for(const u of [1,-1]){
  // A planted half-cycle moves backwards at the exact root travel speed.
  const t=((phase+(u<0?PI:0))%(PI*2))/PI;
  const stride=t<1?(.5-t)*125:(t-1.5)*125;
  const lift=t<1?0:Math.sin((t-1)*PI)*66;
  const foot=[u*34+stride*gait,-16-lift*gait],H=[u*29,hip[1]];
  const knee=[(H[0]+foot[0])/2+10+(lift*.75+15)*gait+bob*.54,(H[1]+foot[1])/2-9];
  limb(H,knee,foot,16);
  start(...foot,gait*lift*.004);
  p('M-16 -29 L13 -29 L14 -8 Q41 -5 38 12 L-18 12Z',u===1?shade:'#33283a');
  p('M-17 10 L38 10 L39 16 L-17 16Z',edge);
  p('M-15 -22 L13 -22',null,trim,4);end();
 }
 // Tail and torso are independent from head attitude.
 start(...chest);
 start(-36,-29,.11*sin(4*time)-.14*gait);
 p('M-5 2 Q-73 -55 -140 -15 L-119 -9 L-133 9 Q-63 -12 -8 31 Z',trim);
 p('M-24 3 Q-74 -4 -90 21 L-78 20 L-83 34 Q-55 17 -4 27Z',trim);end();
 g.transform(1,0,-chest[0]/150,1,0,0);
 p('M-61 5 Q-45 -26 0 -28 Q45 -26 56 3 L70 156 Q20 177 -76 157Z',coat);
 p('M-61 5 Q-52 98 -18 165 L-74 156Z',shade,null);
 p('M-73 146 Q-8 159 68 146 M17 0 L20 154',null,ink,2.5);
 p('M-47 86 L-2 90 L-6 134 L-48 128Z',shade,ink,2);
 p('M-47 86 L-3 89 L-11 101 L-49 97Z',coat,ink,2);
 for(let i=0;i<4;i++)ell(30,42+i*30,4,4,'#f9be69',ink,1.7);
 p('M-55 0 Q25 39 59 81 L61 99 Q14 55 -61 18Z','#683e36');
 p('M-28 15 L-5 27 L-12 42 L-36 28Z','#dfa45b',ink,2);
 p('M-54 -34 Q5 -12 53 -32 Q72 -23 58 4 Q-8 26 -62 -3 Q-74 -17 -54 -34Z',trim);
 p('M-50 -8 Q1 9 42 -7',null,'#281e3644',4);end();
 start(...head,angle);
 const senior=hat==='spectacles';
 if(hat==='bun'){
  ell(-104,-86,60,56,hair);
  p('M-161 -83 Q-160 -149 -92 -145 Q-134 -158 -153 -137 M-154 -102 Q-189 -96 -172 -63',hair);
  p('M-142 -101 Q-133 -124 -111 -124 M-148 -87 Q-143 -101 -134 -104',null,'#ffffff24',5);
  p('M-130 -59 Q-102 -108 -67 -112 L-62 -85 L-114 -42Z',trim);
 }
 p('M-107 -14 C-112 -134 86 -159 119 -29 C150 102 26 131 -48 94 Q-120 63 -107 -14Z',skin,ink,4);
 p('M-97 0 Q-76 107 50 100 Q-49 135 -97 41Z','#65213820',null);
 if(senior){
  p('M-98 33 Q-139 25 -140 -11 L-127 -3 Q-148 -37 -126 -59 Q-112 -93 -76 -91 Q-52 -90 -45 -66 Q-72 -57 -66 -25 L-82 9Z',hair);
  p('M-69 30 Q-35 75 -6 42 Q26 24 65 41 Q97 62 117 21 Q115 80 90 105 L86 95 L63 131 L54 117 Q-48 165 -82 55Z',hair);
  p('M-41 83 Q-20 111 8 105 M74 81 L64 100',null,'#726570',2);
  p('M-56 -90 Q-6 -165 66 -129 Q42 -128 27 -117 Q67 -128 81 -104 Q44 -114 11 -91 Q-12 -80 -56 -90Z',hair);
 }else{
  p('M-101 62 Q-141 41 -143 -3 L-128 5 Q-153 -48 -105 -90 L-131 -83 Q-92 -128 -52 -118 Q-17 -152 55 -115 L46 -133 Q105 -115 116 -63 L122 -74 Q134 -43 116 -29 Q84 -40 73 -69 Q56 -32 23 -31 Q39 -47 34 -64 Q13 -27 -33 -23 L-21 -41 Q-54 -29 -54 18 L-73 10 L-76 74Z',hair);
  p('M-101 -61 Q-59 -106 -20 -100 M-69 -68 Q-30 -99 12 -96 M68 -95 Q92 -85 93 -65',null,'#ffd29827',5);
  p('M-47 -35 l13 -13 M-39 -31 l13 -13',null,'#f6b24d',5);
 }
 if(hat==='cap'){
  p('M-117 -50 Q-113 -151 3 -142 Q93 -144 119 -61 L36 -73Z',trim);
  p('M13 -75 Q120 -89 155 -53 Q168 -33 119 -48 L40 -55Z',shade);
 }
 ell(-74,22,17,19,skin,ink,3);
 p('M-83 25 Q-80 14 -70 21',null,'#b06d5b',2.7);
 if(!senior)ell(-84,40,6,6,'#ebae49',ink,2);
 const anxious=mood==='worry'||mood==='shock',happy=mood==='joy',wide=mood==='shock'||mood==='awe';
 for(const [i,u] of [[0,-1],[1,1]]){
  const ex=i?85:11,ey=i?9:10;
  if(senior)ell(ex,ey,31,33,'#86bdcb35','#37313b',4);
  if(blink||happy)p('M'+(ex-10)+' '+ey+' q10 '+(happy?-13:4)+' 20 0',null,ink,4);
  else{
   const ox=ex+gx*7,oy=ey+gy*6;
   ell(ox,oy,wide?8:7,wide?16:13,edge,null);ell(ox+2,oy-5,2.1,3,'#fff6e2',null);
  }
  const by=ey-(senior?42:26)-(wide?12:0);
  start(ex,by,(anxious?.38:mood==='focus'?-.29:.04)*u);
  p('M-14 0 Q0 -6 13 0',null,senior?'#87756d':ink,senior?8:4.5);end();
  if(!senior){
   ell(ex-8,ey+25,18,8,'#e9685938',null);
   for(const j of [-1,0,1])ell(ex-8+7*j,ey+23+(j===0?5:0),1.8,1.7,'#9a5246',null);
  }
 }
 if(senior)p('M43 7 Q49 0 54 7 M-20 0 L-66 -11',null,'#363040',4);
 start(47,55);
 if(wide)ell(0,1,8,12,'#5e3138',ink,3);
 else if(happy)p('M-18 -5 Q-1 3 20 -6 Q3 25 -18 -5Z','#974c49');
 else p('M-14 0 Q0 '+(anxious?-10:mood==='smile'?17:-1)+' 14 0',null,ink,4);
 end();
 if(senior)p('M43 34 Q64 22 87 44 Q70 55 47 42 Q25 57 5 45 Q19 24 43 34Z',hair,ink,2);
 p('M76 -89 Q116 -66 118 -29',null,'#ffe5a046',5);
 end();g.restore();
}
module.exports={pose,draw};
