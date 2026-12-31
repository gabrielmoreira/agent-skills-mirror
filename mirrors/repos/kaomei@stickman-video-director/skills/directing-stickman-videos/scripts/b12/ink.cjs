'use strict'
// B12 ink rig, expressed in foot-local units. Foot plant, gaze timing and hand contact targets stay in the scene's coordinates.
const {Path2D}=require('@napi-rs/canvas')
const {cos,sin,atan2,hypot,PI}=Math,K='#110f19'
const clamp=x=>Math.min(1,Math.max(0,x))
function fit(o,t,at){
 // Direct both idle wrists in the new, longer silhouette. Held targets always come from the prop.
 const inhale=1.5*sin(4.9*t)+1.1*sin(7.4*t)+2.4*sin(9*t)*(o.mood==='shock'?1:0)
 o.bob+=inhale
 o.since=t-o.a.mood.findLast(m=>m[0]<=t)[0]
 ;[o.light,o.wind]=o.a.air?at(o.a.air):[0,0]

 const {x,y,s,f,chest:[tilt],bob}=o
 o.hip=[0,-279+bob]
 o.chest=[tilt,-421+bob];o.head=[tilt*1.18+3,-519+bob]
 for(const [i,h] of o.arms.entries()){
  const sign=i?-1:1
  const A=[tilt+sign*(i?36:43),-407+bob]
  let [X,Y]=h.hand
  if(!h.target){
   const coords=at(i?o.a.near:o.a.far)
   X=coords[0]+tilt*(i?.21:.47);Y=coords[1]+bob-35*o.gait*Math.abs(sin(o.phase))
   X+=sign*o.gait*58*sin(o.phase)
  }
  const dx=X-A[0],dy=Y-A[1],len=hypot(dx,dy)
  // The outer elbow must keep its silhouette when the near arm is pulling.
  if(len<1)throw Error("Wrist inside shoulder "+o.a.id)
  const ext=clamp((dx-4)/99)
  const k=i?Math.min(24+63*ext,Math.sqrt(Math.max(4,113**2-len*len*.25))):-Math.min(33,21+Math.abs(dx)*.25)
  const B=[A[0]+dx*.51-dy*k/len,A[1]+dy*.54+dx*k/len]
  Object.assign(h,{shoulder:A,elbow:B,hand:[X,Y],len,world:[x+X*s*f,y+Y*s]})
 }
 return o
}
function draw(g,o,t,pass){
 const light=o.light
 const gust=.18*sin(t*4.41)+.047*cos(t*13)+.25*light+.48*o.wind
 const {a,x,y,s,f,chest,head,arms,hip,bob,gx,gy,angle,mood,blink}=o
 const d=(cmd,c,k=K,w=2.45)=>{
  const q=new Path2D(cmd)
  if(c){g.fillStyle=c;g.fill(q)}
  if(k){g.lineWidth=w;g.strokeStyle=k;g.stroke(q)}
 }
 const hatch=(p,c,w=1.25)=>d(p,null,c,w)
 const spot=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,r,0,2*PI);g.fill()}
 function start(x,y,r=0){g.save();g.translate(x,y);g.rotate(r)}
 function limb(a,b,c,w,leg=false){
  const [x,y]=a,[u,v]=b,[p,q]=c
  const line=`M${x} ${y} Q${(x+u)*.5+1.2} ${(y+v)*.5} ${u} ${v} Q${(u+p)*.5-1.4} ${(v+q)*.5} ${p} ${q}`
  hatch(line,'#b4a4ac59',w+1.55);hatch(line,'#0c0912',w)
  hatch(`M${x+1.6} ${y+1} Q${(x+u)*.5+2.9} ${(y+v)*.5} ${u+1.8} ${v-1} L${p+1.5} ${q-15}`,'#63535e83',leg?1.35:1)
 }
 function arm(i){
  const {shoulder:A,elbow:B,hand:C,target}=arms[i]
  limb(A,B,C,7.5)
  start(...C,atan2(C[1]-B[1],C[0]-B[0]))
  if(target){
   d('M-16 -8 Q-14 -15 -5 -15 L7 -14 Q16 -17 18 -9 Q22 -6 20 -3 Q23 2 18 5 Q18 10 11 11 L-4 13 Q-14 13 -16 8Z',a.glove)
   d('M-14 7 Q-1 11 6 6 L18 3 Q19 7 11 11 L-2 12 Q-8 14 -14 9Z','#938790',null)
   d('M-12 -7 Q-8 -18 1 -18 L8 -15 Q11 -10 5 -10 L1 -10 L-3 -5','#e0d2bb',K,1.8)
   hatch('M8 -6 Q13 -8 18 -7 M8 -1 Q14 -3 20 -2 M8 5 L17 4','#463038',1.6)
  }else{
   d('M-11 -7 Q-4 -11 4 -9 Q11 -9 11 -5 Q15 -4 13 0 Q16 6 11 6 Q9 11 4 9 L-8 8 Q-16 6 -11 -7Z',a.glove,K,1.65)
   d('M-9 4 Q-3 7 5 5 L11 6 L8 9 L-6 8Z','#998b82',null)
   hatch('M6 -4 L11 -5 M6 0 L12 -1 M5 5 L11 4','#604d46',1.05)
   d('M-7 -7 Q-5 -14 2 -12 Q8 -11 4 -7 L1 -5','#e7d9c3',K,1.5)
  }
  d('M-16 -8 Q-13 -9 -10 -7 L-10 8 L-16 7Z','#655951',K,1.55)
  g.restore()
 }
 start(x,y);g.scale(f*s,s);g.lineJoin='round';g.lineCap='round'
 if(pass==='front'){arm(1);g.restore();return}
 spot(4,-9,91,12,'#98897935')
 spot(4,-2,75,7,'#070712aa')
 for(const side of [1,-1]){
  const swing=side*o.gait*sin(o.phase),lift=34*Math.max(0,side*o.gait*cos(o.phase))
  const X=side*24+3+44*swing,U=side*17
  limb([U,hip[1]-13],[U+side*.8+2+Math.max(0,bob)*.9+20*swing+lift,-147+bob*.48-lift*.45],[X,-7-lift],7.2,true)
  if(!lift)hatch('M'+(X+1)+' -7 l'+(side*1.5)+' 19 l'+16+' 2','#070b1d80',5.2)
  if(!o.gait)hatch('M'+(X+2)+' -130 l'+(side*1.3)+' 79','#bd845342',1.25)
  start(X,-6-lift)
  d('M-6 -3 Q-3 -7 6 -5 L17 -5 Q22 -4 22 3 L16 5 L-6 5 Q-9 3 -6 -3Z','#100e17',K,1.7)
  hatch('M4 -4 L15 -3','#63525b',1.6)
  g.restore()
 }
 arm(0)
 start(...chest);g.transform(1,0,-chest[0]/162,1,0,0)
 d('M-36 -10 Q-56 -2 -50 25 Q-47 33 -52 49 Q-55 62 -50 69 Q-55 83 -53 98 Q-59 122 -54 143 Q-48 153 3 152 Q40 152 51 145 Q57 134 50 101 Q55 88 50 75 Q54 49 50 41 Q55 14 46 3 L34 -12Z',a.shade)
 d('M-48 2 L-56 -19 L-48 -32 L15 -22 L46 -31 L52 -18 L44 6 L7 29Z',a.shade)
 d('M-47 15 Q-30 21 4 17 L1 41 Q-33 44 -49 31 L-45 29Z M-46 46 Q-27 53 3 50 L1 73 Q-36 74 -50 66Z M-49 81 Q-35 87 3 82 L0 106 Q-31 104 -50 97Z M-50 111 Q-30 117 3 114 L4 144 L-52 140Z',a.coat,null)
 d('M10 11 L36 2 Q49 4 48 27 Q40 36 11 37Z M12 46 Q36 46 47 39 L49 65 Q35 72 12 70Z M11 79 Q30 80 47 72 L49 98 Q41 104 10 104Z M11 112 Q34 113 47 104 L50 137 Q35 143 11 144Z',a.coat,null)
 d('M-49 0 Q-31 20 -34 37 L-39 41 Q-27 46 -33 62 L-42 68 L-34 72 L-40 102 L-34 107 L-40 128 L-29 149 L-52 144 L-53 125 L-51 101 L-51 87 L-49 72 L-52 52Z M-53 -16 L5 16 L-5 31 L-34 15Z','#16192766',null)
 d('M18 18 L39 10 L43 12 L30 15 L36 20 L16 25Z M17 51 L46 45 L22 56 L35 54 L17 62Z M14 86 L43 81 L20 89 L27 90 L14 93Z M13 119 L34 116 L16 125Z','#a7b7a31f',null)
 for(const j of [36,69,102,142]){
  hatch(`M-49 ${j-4} Q-37 ${j+6} 3 ${j+3} M10 ${j+3} Q42 ${j+3} 49 ${j-3}`,'#111527c0',2.3)
  hatch(`M-35 ${j+6} L-13 ${j+7} M15 ${j+6} Q34 ${j+6} 41 ${j+2}`,'#d1c5a838',1.2)
 }
 hatch('M6 16 Q7 38 6 55 L7 108 L6 150 M-45 132 L-32 104 L-28 106 L-40 135Z M35 105 L44 125 L40 127 L30 106Z','#161420',2.1)
 hatch('M10 26 L10 72 M9 111 L9 138 M-40 135 L-25 105','#dfcda83b',1.4)
 d('M3 20 L8 20 L11 31 L3 32Z','#a48a62',K,1.5)
 hatch('M44 7 L48 14 L47 28 M51 45 L50 74 M50 107 L52 129','#e3b47293',1.8)
 if(a.badge==='rescue'){
 d('M18 44 L41 41 L43 63 L20 66Z','#a33529',K,1.6)
 hatch('M30 47 L31 61 M24 54 L38 53','#fff2d6',4)
 }else if(a.badge==='patch'){
  d('M16 43 L41 40 L44 57 Q39 65 32 68 L20 63Z',a.trim,K,1.3)
  hatch('M21 53 q3 -4 9 -1 q4 3 10 -1 M23 58 q3 -4 8 -1 q4 3 8 -1','#fff2ce',2.4)
 }
 d('M-49 14 L0 18 L1 141 L-47 138Z','#11152622',null)
 // Broken highlights and a second pencil pass on seams
 d('M-48 36 L-12 43 L-25 47 L-17 48 L-46 44Z M-47 65 L-3 72 L-9 75 L-45 73Z M-49 98 L-29 104 L-38 106 L-50 103Z M14 77 L47 68 L41 73 L48 71 L49 77Z','#22203266',null)
 hatch('M-53 49 L-55 62 M-54 86 L-55 99 M-54 128 L-52 145 L-30 151 M25 152 L45 149 M52 119 L54 136 M8 50 L9 100','#19112198',1.05)
 hatch('M22 46 l16 -4 m-14 4 l7 -1 M-25 51 l19 2 M-11 85 l6 -1 M-46 92 l5 6 M-47 115 l5 5 M16 143 l14 -1','#d9c6995f',1.27)
 for(let i=36;i<133;i+=4)hatch('M4 '+i+' l3 .4','#d0b98f66',.8)
 g.save();g.globalAlpha=light*.76
 d('M43 6 L51 20 L48 35 L50 68 L46 72 L49 99 L46 103 L50 134 L46 141 L43 112 L43 92 L40 97 L44 84 L39 42 L45 37Z','#ef965b79',null)
 g.restore();g.restore()
 start(chest[0]-33,chest[1]-14,gust)
 d('M3 -5 Q-29 -14 -44 3 L-30 4 Q-34 9 -46 17 Q-29 20 -17 12 L-7 7 L4 10Z',a.trim)
 d('M-40 1 L-25 -6 L-6 -5 L-15 -1 L-12 0 L-36 2Z','#e69b6144',null)
 hatch('M-29 5 L-12 3 L-21 10','#0c2130',1.7);g.restore()
 start(...chest)
 d('M-44 -21 Q-40 -35 31 -30 Q52 -25 44 -9 Q47 0 26 4 Q-1 6 -38 -6Z',a.trim)
 d('M-42 -18 Q-30 -6 38 -9 L28 -3 Q21 3 7 2 L-34 -7Z','#0c2b4099',null)
 hatch('M-27 -6 Q-11 -5 3 -4 M24 0 L37 -4','#77afbc',1.4)
 g.restore()
 start(head[0],head[1],angle)
 if(a.braid){
 start(-70,43,.18+gust*.4)
 for(let i=0;i<3;i++){
  d('M-9 -16 Q-32 4 -6 21 Q18 13 10 -6 L0 -18Z',a.hair,K,2.1)
  hatch('M-13 -3 Q-13 8 -6 12 M-10 -4 L-6 2','#bb6841',1.65)
  g.translate(-2,26);g.rotate(.08*sin(t*4+i)-gust*.11)
 }
 d('M-10 -7 Q-9 12 -24 18 L-14 17 L-18 25 Q5 17 0 -6Z',a.hair)
 d('M-14 -5 L3 -2 L0 6 L-16 3Z','#a83623',K,1.6)
 g.restore()
 }
 d('M-76 -9 C-72 -62 -38 -81 9 -80 Q63 -78 79 -25 C91 8 71 52 45 66 Q12 86 -27 73 C-64 60 -85 31 -76 -9Z',a.skin,K,3.1)
 d('M-74 -2 L-54 -24 L55 -40 L77 -20 Q39 -36 14 -26 L-28 -16 Q-64 0 -52 26 L-58 18 Q-41 60 -4 66 L32 66 Q-7 84 -38 65 Q-71 49 -76 15Z','#81747957',null)
 d('M-68 3 L-58 -7 L-59 25 L-53 38 L-59 31 L-45 53 Q-61 42 -66 29Z M-34 66 Q12 73 40 61 L33 67 Q4 81 -34 66Z','#65556a2c',null)
 hatch('M-67 39 Q-55 64 -15 77 M-75 -22 L-78 6 M62 49 Q50 62 40 66','#271d23af',1.05)
 d('M-77 -32 C-78 -94 5 -123 55 -78 Q91 -61 79 -15 L84 1 L71 -6 L67 8 Q62 -20 38 -37 Q13 -13 -18 -14 L-9 -22 Q-31 -21 -52 -1 L-49 -15 Q-67 1 -59 30 L-68 19 L-62 44 Q-92 28 -77 -32Z',a.hair,K,2.85)
 d('M-64 -31 Q-47 -98 9 -88 L31 -78 L-8 -30 L-2 -41 L-33 -28 L-21 -40 L-48 -21 L-49 -31 L-62 -8Z',a.hair,null)
 d('M-76 -55 Q-50 -104 14 -98 Q71 -93 80 -44 L48 -52 Q17 -62 -76 -29Z',a.capColor,K,3)
 d('M-84 -50 Q-38 -85 58 -72 L76 -63 L82 -42 Q9 -62 -79 -17Z',a.capColor,K,2.6)
 hatch('M-80 -29 Q-11 -60 57 -54 M-62 -75 Q-46 -94 -5 -96 M-32 -10 Q-23 -17 -5 -23 M-68 4 Q-73 23 -65 32','#dd8d54',1.6)
 hatch('M-76 -51 Q-18 -84 46 -72 M-30 -96 L-7 -102 M-78 -34 L-67 -18 M45 -40 Q61 -36 69 -18','#26151fba',1.4)
 if(a.hat==='knit'){
  d('M-82 -57 Q-69 -107 -14 -107 Q49 -111 73 -68 L80 -55 Q11 -76 -82 -41Z',a.capColor,K,2.9)
  d('M-80 -54 Q-50 -70 -23 -69 L9 -92 L1 -82 L25 -89 L22 -84 L53 -84 Q4 -122 -60 -85Z','#17112156',null)
  d('M-84 -53 Q-43 -78 69 -71 Q78 -70 81 -60 L84 -36 Q12 -55 -81 -22 Q-89 -28 -84 -53Z',a.capColor,K,3)
  d('M-81 -47 L-60 -55 L-71 -45 L-22 -56 L-38 -48 L-78 -32Z M14 -69 L65 -68 L71 -65 L45 -64Z','#ffdc933d',null)
  for(let j=-78;j<78;j+=7){
   const y=-67+.0017*(j-14)**2-.072*j
   hatch('M'+j+' '+y+' l2 10 l-1 10','#2415279c',1.6)
  }
  hatch('M-76 -28 Q4 -55 79 -40 M-32 -102 L-18 -93 L-19 -87 M43 -90 L54 -77','#ffd28c90',1.55)
  d('M-75 -42 L-53 -48 L-48 -29 L-70 -23Z','#c19665',K,1.6)
  hatch('M-69 -36 l13 -4 M-68 -33 l7 -2','#472633',1.8)
 }else{
 d('M-78 -58 L-41 -74 L-38 -50 L-80 -37Z','#433139',K,2)
 d('M-53 -77 Q4 -106 67 -88 Q83 -83 76 -60 L74 -49 C70 -36 63 -38 46 -43 L24 -53 Q16 -53 11 -46 Q-5 -29 -30 -33 Q-50 -36 -53 -77Z','#352a2c',K,2.8)
 d('M-46 -72 Q0 -94 63 -82 Q75 -80 69 -60 L66 -48 Q64 -45 47 -50 Q21 -66 10 -53 Q-23 -26 -39 -51Z','#638598','#c9b69a',2.35)
 d('M-43 -67 Q11 -90 66 -77 L69 -64 Q29 -73 -38 -55Z','#284055',null)
 d('M-32 -73 L-21 -78 L-29 -51 L-34 -53Z M-17 -78 L4 -82 L-12 -51 L-24 -43Z M52 -80 L62 -79 L49 -52 L42 -57Z','#d2eef485',null)
 hatch('M-38 -60 L-35 -52 M19 -83 L51 -81 M58 -83 L65 -82 M-78 -41 L-54 -50 M21 -85 Q45 -87 71 -81','#fcead2',1.4)
 d('M-82 -24 C-101 -18 -94 18 -80 27 Q-65 31 -63 12 Q-58 -24 -82 -24Z','#452733',K,2.5)
 d('M-82 -18 C-97 -12 -90 18 -80 20 Q-65 22 -72 -13Z','#bf5836',K,1.7)
 hatch('M-87 -7 L-85 6 M-81 -13 L-78 -8 M-12 77 L12 76 M61 46 L53 55','#dcaf73',1.7)
 }
 for(const a of [-16,-10,-4,48,54])hatch('M'+a+' 17 l-2 4','#c26e5d9f',1.9)
 g.save();g.globalAlpha=light
 d('M75 -23 Q89 10 65 47 L67 38 L54 54 Q69 31 71 13 L68 17 Q76 -2 75 -23Z','#ffe7ab99',null)
 hatch('M44 -93 Q67 -90 75 -80 M80 -30 Q88 4 74 33','#e4f4ffda',2.4);g.restore()
 const fear=mood==='shock',focus=mood==='focus',worry=mood==='worry'
 for(let i=0;i<2;i++){
  const ox=(i?43:-5)+gx*7,oy=(i?0:3)+gy*7,sl=(i?-1:1)*(focus?5:worry||fear?-3:0)
  const by=oy-(fear?24:focus?12:17)-gy*3
  hatch(`M${ox-9} ${by-sl} q8 ${fear?-7:focus?-1:-3} ${i?16:19} ${sl*2}`,'#20161a',3.2)
  if(fear||worry||blink)hatch('M'+(ox-6)+' '+(oy+11)+' q5 3 11 0',fear?'#714f4b97':'#765a483d',1.15)
  if(blink)hatch(`M${ox-6} ${oy} q6 3 11 -1`,K,2.9)
  else{
   spot(ox,oy,i?4.5:5.1,fear?10:focus?6:8,'#100b12',-.09)
   spot(ox+1.5,oy-3.3,1.14,1.28,'#f3ead8')
  }
 }
 if(fear){
  const drop=clamp(o.since/.6)
  start(-40,2+drop*23)
  d('M0 -7 Q9 6 2 8 Q-7 9 0 -7Z','#eee2c7','#514341',1.35)
  hatch('M-2 1 l1 3','#fff',1.4)
  g.restore()
 }
 start(14+gx*5,42+gy*2)
 if(fear||mood==='awe'){spot(0,0,fear?8:5,fear?10+1.2*sin(13*t):5,'#240e1c',-.12);if(fear)spot(0,6,4.5,2.8,'#a4604a',-.13)}
 else if(focus)d('M-10 -2 Q-6 -7 9 -5 L10 3 L-10 4Z','#dbccbd',K,2)
 else hatch(`M-12 1 q11 ${worry?-8:mood==='smile'||mood==='joy'?8:-4} 24 -1`,K,2.65)
 g.restore();g.restore();g.restore()
}
// A new story starts with a complete pose, even if only its movement is keyed.
function actor(a){
 return {rig:'ink',size:1,face:1,hat:'knit',capColor:'#b24d39',hair:'#422825',glove:'#d7c9b1',skin:'#e6dcc7',
  coat:'#cf8034',shade:'#91432a',trim:'#316584',near:[[0,-72,-249]],far:[[0,76,-263]],
  mood:[[0,'calm']],eyes:[[0,0,0,0]],walk:[[0,0]],...a}
}
module.exports={draw,fit,actor}
