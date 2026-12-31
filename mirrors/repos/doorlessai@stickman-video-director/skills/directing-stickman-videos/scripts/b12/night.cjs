'use strict';
// B12 night crew. Local coordinates share the two-bone chains and contacts of the base rig.
const {Path2D}=require('@napi-rs/canvas');
const {sin,cos,PI,atan2}=Math, ink='#0a0a12';
function draw(g,o,t,pass){
 const {a,x,y,s,f,bob,hip,chest,head,arms,phase,gait,gx,gy,angle,mood,blink}=o;
 const {hair,skin,coat,trim,shade,glove}=a;
 function path(d,col,k=ink,w=3.4){
  const p=new Path2D(d);
  if(col){g.fillStyle=col;g.fill(p)}
  if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke(p)}
 }
 function oval(x,y,u,v,c,k=ink,w=3){
  g.beginPath();g.ellipse(x,y,u,v,0,0,2*PI);
  if(c){g.fillStyle=c;g.fill()}if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke()}
 }
 function start(x,y,r=0){g.save();g.translate(x,y);g.rotate(r)}
 function end(){g.restore()}
 function gradient(x1,x2,...colors){
  const m=g.createLinearGradient(x1,0,x2,0);
  colors.forEach((c,i)=>m.addColorStop(i/(colors.length-1),c));return m
 }
 const limb=(A,B,C,w)=>{
  g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);
  g.strokeStyle='#04050f';g.lineWidth=w+3;g.stroke();
  g.strokeStyle='#11111c';g.lineWidth=w;g.stroke()
 };
 function arm(i){
  const {shoulder:A,elbow:B,hand:C,target}=arms[i];
  limb(A,B,C,11);
  start(...C,atan2(C[1]-B[1],C[0]-B[0]));
  path('M-23 -9 L-12 -10 Q-6 -16 5 -15 Q18 -14 20 -6 L21 4 Q20 12 8 13 L-15 10 L-23 10 Z',glove,ink,2.7);
  path('M6 0 Q15 0 20 1 M6 6 L19 7 M-15 -8 L-14 9',null,ink,1.7);
  path(target?'M-12 -8 Q-4 -24 9 -20 Q15 -15 9 -12 L-1 -5':'M-12 -9 Q4 -25 6 -15 L0 -8',glove,ink,2.6);end();
 }
 start(x,y);g.scale(f*s,s);g.lineCap=g.lineJoin='round';
 if(pass==='front'){arm(1);end();return}
 oval(0,0,111,10,'#030514ab',null);
 arm(0);
 for(const u of [1,-1]){
  const st=((phase+(u===1?0:PI))%(2*PI))/PI;
  const lift=st<1?0:sin((st-1)*PI)*66*gait;
  const foot=[u*37+(st<1?.5-st:st-1.5)*125*gait,-8-lift],H=[u*25,hip[1]];
  const knee=[(H[0]+foot[0])/2+lift*.7+Math.max(0,bob)*.87+3,(H[1]+foot[1])/2-9];
  limb(H,knee,foot,12);
  start(...foot,lift*.004);
  path('M-8 -8 L7 -8 Q12 -4 26 0 L27 6 L-9 6Z',ink);end()
 }
 start(...chest);g.transform(1,0,-chest[0]/145,1,0,0);
 // Utility vest, matte canvas, hand-inked seams and snap pockets.
 path('M-55 -4 Q-41 -23 5 -22 Q47 -21 55 -1 L62 150 Q31 161 -67 149Z',gradient(-62,72,shade,coat,coat,'#947455'));
 path('M-36 -4 L-47 143 M21 6 L20 151 M-65 140 Q10 149 59 141 M54 66 L55 86',null,'#171821',2);
 path('M-53 29 L9 37 L9 69 L-54 62Z M-47 93 L7 97 L8 135 L-51 132Z M31 98 L57 94 L58 129 L31 133Z',coat,ink,2.2);
 path('M-55 28 L10 35 L10 47 L-11 52 L-54 43Z M-49 92 L9 95 L8 105 L-18 110 L-49 104Z M30 97 L57 93 L58 103 L43 108 L30 106Z',shade,ink,2);
 for(const [i,j] of [[-13,45],[-17,104],[43,102],[20,72],[20,122]])oval(i,j,2.8,3,'#ae8d5e',ink,1);
 path('M34 54 L34 27 Q38 20 41 27 L42 56 M44 58 L44 33 Q49 25 51 33 L51 56','#be8e58',ink,2);
 path('M28 49 L56 47 L57 77 L28 80Z',coat,ink,2.4);
 path('M-60 2 Q6 -16 58 12 L55 31 Q28 50 -56 25Z','#08051058',null);end();
 start(chest[0]-41,chest[1]-19,.09*sin(5*t)+gait*.13);
 path('M5 0 Q-32 -32 -63 -9 Q-49 -9 -39 -2 Q-62 1 -70 22 Q-36 21 -15 8 L1 13Z',trim);
 path('M-39 -2 L-19 1 L-29 8',null,'#4d2027',2);end();
 start(...chest);
 path('M-56 -19 Q-48 -49 45 -38 Q71 -29 64 -10 Q78 15 58 22 Q21 35 -35 5 Q-51 4 -56 -19Z',trim);
 path('M-35 -8 Q19 22 60 12 Q64 24 34 24Z M4 -10 Q44 3 61 -2 L61 6Z','#46132099',null);
 end();
 start(head[0],head[1]+4,angle);
 // Compact round face. The gaze sits well forward on the skull, under the brim.
 const cheek=gradient(-114,128,'#71646a','#b3a59e',skin,skin,'#ffc997');
 oval(0,0,116,113,cheek,ink,4);
 path('M-115 -34 Q-103 -99 -26 -107 Q84 -121 114 -40 Q61 -66 15 -50 Q-17 -24 -26 5 Q-44 -8 -45 -22 Q-69 -4 -76 38 Q-106 27 -115 -34Z','#24192133',null);
 path('M-113 -1 Q-129 17 -140 25 L-126 27 L-141 48 L-115 41 Q-119 57 -110 68 L-97 51 Q-90 71 -82 75 Q-87 30 -60 6 Q-72 6 -76 -2 Q-54 2 -36 -38 Q-37 -14 -22 -9 Q-22 -38 2 -57 Q1 -37 14 -33 L32 -65 Q75 -77 104 -45 L133 -35 L125 -58 L135 -58 Q103 -125 6 -127 Q-115 -115 -113 -1Z',hair,ink,3.3);
 path('M-129 23 L-112 11 M-95 47 Q-97 25 -88 17 M-64 -26 L-54 -42 M-14 -50 L-9 -64',null,'#99634979',2);
 if(a.hat==='knit'){
  const cap=gradient(-139,138,'#121827',shade,coat,coat,'#947354');
  path('M-126 -7 Q-152 -55 -133 -92 Q-111 -149 -27 -152 Q64 -158 110 -80 L120 -50Z',cap);
  path('M-115 -63 Q-95 -141 -20 -149 M-40 -74 Q-39 -125 -9 -147 M70 -87 Q43 -142 -4 -148',null,'#13152199',2.4);
  path('M-133 -38 Q-45 -108 118 -85 Q130 -81 130 -43 Q14 -69 -129 2 Q-145 -6 -133 -38Z',cap);
  for(let j=-124;j<128;j+=8){let yy=-86+.00094*(j-82)**2;path(`M${j} ${yy+4}l3 28`,null,'#11142063',1.6)}
  path('M-79 -32 L-20 -54 L-17 -44 L-76 -22Z M73 -84 L111 -80 L114 -51 L74 -54Z','#ae8347',ink,1.8);
  path('M83 -67 L104 -65 M94 -76 L95 -57',null,'#f2d695',4)
 }else{
  path('M-120 -8 Q-145 -104 -53 -133 Q29 -169 106 -78 Q21 -81 -117 2 L-196 39 Q-212 20 -120 -8Z',coat);
  path('M-118 -7 Q-27 -56 105 -78 M-58 -34 Q-75 -83 -24 -142',null,ink,2.4)
 }
 const fear=mood==='shock',worry=mood==='worry',focus=mood==='focus';
 for(let j=0;j<2;j++){
  const ox=(j?82:31)+gx*8,oy=(j?9:12)+gy*9;
  const v=j?-1:1,sl=focus?v*5:worry||fear?-v*4:0;
  const by=oy-(fear?34:worry?30:focus?18:24)-gy*4;
  path(`M${ox-14} ${by-sl} q12 ${fear?-9:focus?0:-4} ${j?21:26} ${sl*2}`,null,ink,4.4);
  if(blink)path(`M${ox-8} ${oy} q7 4 15 0`,null,ink,3.6);
  else oval(ox,oy,j?4.8:5.9,fear?13:focus?8:10.5,'#0a090e',null)
 }
 start(46+gx*5,64+gy*3);
 if(fear||mood==='awe'){
  oval(0,0,fear?12:6,fear?15:7,'#211119',ink,2.4);
  if(fear)path('M-7 7Q-2 2 8 8Q1 16 -7 7','#81433d',null)
 }else if(focus){
  path('M-12 -4 Q-8 -9 9 -5 Q15 0 10 5 L-10 4Z','#d3c4ac',ink,2.5);path('M-4 -4L-4 4M3 -4L3 4',null,ink,1.4)
 }else path(`M-11 1 q11 ${worry?-10:mood==='smile'?10:-2} 21 -2`,null,ink,3.2);
 end();end();end()
}
module.exports={draw};
