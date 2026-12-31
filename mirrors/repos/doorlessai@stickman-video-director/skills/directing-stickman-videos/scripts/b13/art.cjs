'use strict'
// B13 period clothing, engravings and poses. Per-film state belongs to this closure.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const rig=require('./contacts.cjs')
module.exports=function studio(g) {
let t=0, checks={hand:0,head:0,worst:0}
const {sin,cos,PI,pow,sqrt,abs,min,max,floor}=Math,ink='#231d21',arm='#1d1c2b',skin='#fff4ed',gold='#e1b34c'
function at(x,y,s,a,fn,sy=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,sy);fn();g.restore()}
const sat=x=>max(0,min(1,x)),lin=(a,d,u=t)=>sat((u-a)/d),ease=x=>x*x*(3-2*x),e=(a,d,u=t)=>ease(lin(a,d,u)),mix=(a,b,p)=>a+(b-a)*p
function grad(x,y,X,Y,...cols){let h=g.createLinearGradient(x,y,X,Y);cols.forEach((c,i)=>h.addColorStop(i/(cols.length-1),c));return h}
function paint(p,c,b,w){if(c){g.fillStyle=c;g.fill(p)}if(b&&w){g.strokeStyle=b;g.lineWidth=w;g.stroke(p)}return p}
function path(d,c=null,b=ink,w=1.45){return paint(new Path2D(d),c,b,w)}
function box(x,y,w,h,c,b=null,n=1.5){let p=new Path2D();p.rect(x,y,w,h);return paint(p,c,b,n)}
function oval(x,y,r,h,c,b=null,n=1.45){let p=new Path2D();p.ellipse(x,y,r,h,0,0,PI*2);return paint(p,c,b,n)}
function line(x,y,X,Y,b=ink,n=1.4){path('M'+x+' '+y+'L'+X+' '+Y,null,b,n)}
function clip(p,f){g.save();g.clip(p);f();g.restore()}
function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const textures=new Map()
function cache(key,x,y,w,h,fn,res=2){
 if(!textures.has(key)){let save=g,c=createCanvas(w*res,h*res);g=c.getContext('2d');g.scale(res,res);g.translate(-x,-y);g.lineCap=g.lineJoin='round';fn();g=save;textures.set(key,c)}
 g.drawImage(textures.get(key),x,y,w,h)
}
function stripe(x,w,c,b){return grad(x,0,x+w,0,b,c,c,c,b)}
const slip=(k,fn)=>{if(k>0){g.save();g.globalAlpha*=sat(k);fn();g.restore()}}
const dark='#191923',cream='#fff5de',brass='#dfb565',wine='#7e202a'
function tuft(p,w,h,n,seed,slant=.18,x=-w/2,y=0){
 clip(p,()=>{let r=rand(seed);for(let i=0;i<n;i++){let X=x+r()*w,Y=y+r()*h,L=2+r()*5
 line(X,Y,X+L,Y-slant*L,i%3?'#1308160e':'#ffffe519',.4+r()*.8)}})
}
const cast=[
[69,'#97714c','#603722','#45403a','#6e3d29',1,.99], // mason
[68,'#89263c','#421932','#292532','#d7d1c9',.96,1.05], // excise
[60,'#634e48','#33282a','#433f43','#32231c',.94,1.09], // clerk
[75,'#233f62','#141e36','#282632','#332529',1,1.04], // captain
[68,'#ede4cf','#b9af98','#342f3b','#92532a',.97,.93], // sailor
[64,'#345d53','#193838','#534332','#3f261e',.95,1],
[83,'#572b4a','#332134','#402935','#81756f',1.03,.95], // wine maker
[61,'#934535','#53251d','#733428','#54291c',.95,1.05],
[78,'#325d7b','#223f58','#312d3c','#191a1b',.99,.94],
[76,'#7c7c44','#4a4b2d','#634f40','#9d7746',1,.96],
[78,'#f9efda','#c5b89c','#423032','#43372c',1,.98], // chef
[79,'#245c55','#0f3837','#2d2b36','#d6cdc4',1.01,1.02], // mayor
[60,'#8d2f2b','#551d28','#403e4a','#1f1d21',.94,1.07],
[70,'#6b5644','#3c352c','#5d493d','#795334',1,1.03],
[72,'#455d6e','#2c4154','#302b35','#574338',.97,1.1],
[70,'#573958','#321c3b','#423246','#b5afb6',.98,.96]]
function gem(x,y,r,c=brass){
 oval(x,y,r,r,c,'#392321',.9);oval(x-.3*r,y-.3*r,.33*r,.21*r,'#fff4bcac')
}
function crest(x,y,s,col=brass){
 at(x,y,s,0,()=>{path('M0 29C7 8 34 19 25 -5Q16 -18 6 6C4 -6 18 -11 0 -33C-18 -11 -4 -6 -6 6Q-13 -18 -25 -5C-34 19 -7 8 0 29Z',col,'#62422d',1.3);box(-9,7,18,5,col,'#734424',1)})
}
function base_coat(id){
 let [w,c,d,l]=cast[id]
 at(0,0,w/70,0,()=>{
 let cloth=path('M-70 -49L-69 -161Q-69 -212 -28 -212H32Q67 -209 69 -164L70 -49Z',grad(-72,0,77,0,d,c,c,c,c,d),ink,1.8)
 if([0,10,13].includes(id)){
 path('M-68 -161Q-28 -185 14 -169L42 -182L68 -157L69 -72L-69 -75Z',grad(-65,0,45,0,'#c3b498',cream,'#efe7ca'))
 for(let a of [-33,47]){box(a,-169,12,62,c,ink,1);line(a+3,-160,a+3,-120,brass,.8)}
 path('M-70 -49V-90Q-34 -92 -33 -126H59Q59 -95 70 -95V-49Z',grad(-63,0,64,0,d,c,c),ink)
 path('M-12 -99H48V-73Q15 -63 -12 -76Z',d+'45',d,1.3)
 for(let a of [-27,53])gem(a,-119,3.5)
 if(id===0){path('M-4 -92L-9 -116L-1 -120L7 -95Z','#713321');path('M-24 -112L-27 -123L-1 -132L15 -126L9 -119L-7 -120Z','#8a8e91');line(-19,-119,-6,-124,'#ccc')}
 if(id===10)path('M-49 -159Q-18 -136 12 -146L57 -174L40 -139L24 -132L39 -105L23 -110L12 -126L-10 -101L-12 -119L3 -137Z','#aa3235')
 if(id===13)for(let X of [1,11])line(X,-98,X-4,-110,brass,5)
 }else if([4,8,9].includes(id)){
 if(id===8)for(let y=-155;y<-65;y+=19)box(-68,y,135,7,'#e3d7bb')
 path('M-55 -173L15 -106L68 -175L46 -119L14 -91L-49 -137Z',id===9?'#6e4027':'#222c43')
 path('M-32 -167L15 -111L53 -172','#fffbf4')
 path('M8 -107L24 -108L38 -78L19 -83L8 -74Z','#a42b24')
 box(-70,-70,140,21,'#44332d',ink)
 }else if(id===5||id===7||id===15){
 path('M-66 -156Q-5 -68 63 -160L49 -117L15 -93L-49 -128Z','#ede4d7')
 for(let j=0;j<13;j++)gem(-40+j*8,-134+26*sin(j*PI/12),3.6,'#efdfbd')
 gem(10,-103,10);gem(10,-103,6,'#274644')
 box(-69,-77,139,13,d,ink)
 if(id===7)path('M-69 -68Q-66 -51 -83 -3Q-8 6 86 -2L68 -68Z',grad(-81,0,85,0,d,c,c,d),ink,2)
 }else{
 path('M-35 -169L17 -82L57 -171Z',id===6?'#b5854b':'#e8dcc0')
 path('M-52 -172L-45 -133L-26 -130L-37 -119L17 -80L-18 -163ZM61 -177L65 -138L49 -130L58 -121L17 -80L50 -165Z',d)
 path('M-36 -166L15 -123L57 -167L44 -129L19 -111L-27 -139Z','#fff6e7',ink,1)
 if(id===1||id===11||id===3){
 for(let k=0;k<3;k++)path('M-3 '+(-146+k*10)+'q19 14 36 -1l-2 12q-8 7 -15 3q-8 5 -19 -3Z','#fff6e4','#a79787',.9)
 path('M-58 -161Q-36 -110 16 -79Q42 -100 57 -146',null,'#e9c68c',1.8)
 }
 if(id===11||id===12)path('M-55 -172L69 -80V-56L-70 -146Z',id===11?'#ad372b':'#ede8cd')
 if(id===11){path('M-58 -149Q-5 -19 62 -150',null,brass,6);gem(1,-88,14);crest(1,-88,.31,'#fff39e')}
 else if(id===2||id===14||id===6){
 path('M-14 -153L14 -145L40 -154L39 -132L13 -140L-13 -132Z',id===14?'#722227':dark)
 line(15,-81,15,-49,ink,1);path('M-35 -91Q-19 -49 23 -84',null,brass,2);gem(-34,-90,3.5)
 }else{
 for(let j=0;j<3;j++){
 let y=-99+j*14;line(-12,y,36,y,'#d2aa60',1)
 for(let x of [-13,35])gem(x,y,3.4)}
 if(id===3||id===12){
 path('M-75 -163L-34 -163L-35 -143Q-59 -135 -78 -143Z',brass)
 for(let j=-76;j<-36;j+=4)line(j,-143,j-3,-128,brass,3)
 }
 box(-70,-63,140,14,'#432f28',ink);box(1,-64,29,15,brass,ink);box(7,-60,17,7,'#4d352f')
 crest(-41,-105,.44)
 }}
 tuft(cloth,145,140,670,id*37+5,.33,-71,-185)
 },1)
}
function base_locks(id){
 let hair=cast[id][4],wig=[1,11].includes(id),bald=[6,14].includes(id),afro=id===8
 const tint=({4:'#d19971',5:'#f2d4b4',7:'#f1c29c',8:'#a36b47',9:'#ffebd6',10:'#ffead7',12:'#ffe5ca',13:'#bd825c',15:'#f7d9bd'})[id]||skin
 if([5,7,15].includes(id))oval(-75,-53,32,30,hair,ink)
 oval(0,0,89,87,tint,ink,1.7)
 let shape=bald?'M-81 26Q-106 -39 -53 -72L-61 -45L-73 -24L-66 36Z':id===0?'M-68 54Q-98 31 -86 -26C-84 -106 52 -107 78 -44L65 -28L31 -38L13 -25L-1 -32L-35 -13L-40 -25L-60 -9L-57 23Z':id%3===2?'M-87 25C-126 -82 -4 -125 51 -72Q84 -58 86 -26Q42 -30 10 -53Q-7 -20 -49 -14L-66 41Z':'M-78 48Q-109 -31 -64 -68Q4 -121 70 -60L86 -30Q47 -23 3 -48Q-19 -16 -60 -12L-63 31Z'
 let p=path(shape,hair,'#332524',1.1)
 clip(p,()=>{let r=rand(id+2);for(let i=0;i<240;i++){let h=r()*133-118;path('M -105 '+(h+74)+' Q-49 '+(h+41*r())+' 3 '+h+' Q58 '+(h+36*r())+' 104 '+(h+9),null,i%4?'#14070929':'#fff2d533',r()*1.4+.25)}})
 if(wig)for(let [a,b] of [[-77,-10],[-76,11],[-70,32]])at(a,b,.89,0,()=>{oval(0,0,18,16,stripe(-16,31,'#f1eae1','#ad9c88'),'#766354',1);path('M-12 4C-19 -12 9 -17 11 -1S-8 12 -5 1Q-3 -6 2 -3',null,'#806c5d',1.3)})
 if(bald)for(let j=0;j<3;j++)path('M-53 -69q'+(20+j*4)+' '+(-24+j*4)+' '+(49+j*6)+' '+(-13+j*5),null,hair,1.7)
 if(afro)for(let i=0;i<16;i++)oval(-78+i*10,-34-49*sin(i*PI/16),14,16,hair)
 if(id===0){
 cap()
 }else if(id===1||id===3){
 const h=id===3
 path('M-81 -51Q-78 -121 2 -109Q51 -101 73 -61Z','#1d1b29')
 let b=path(h?'M-109 -104Q-75 -40 -12 -89Q51 -154 119 -88L84 -26Q7 -54 -83 -23Z':'M-111 -73Q-58 -50 -18 -81Q48 -125 109 -57L79 -22Q20 -45 -85 -20Z',h?'#162035':'#282334')
 path(h?'M-102 -84Q-61 -43 -9 -82Q58 -143 112 -86L86 -32':'M-105 -66Q-65 -47 -14 -76Q45 -116 101 -56',null,brass,3.1)
 tuft(b,230,120,530,42,.16,-114,-122);gem(-53,-45,16,h?'#435570':wine);crest(-53,-45,.43)
 }else if(id===6||id===11){
 let p=path('M-76 -40L-86 -142Q10 -161 71 -136L67 -46Z',id===11?'#252434':'#342230')
 tuft(p,170,128,700,14,.1,-88,-160)
 oval(-8,-140,78,9,'#343144',ink);box(-77,-66,145,21,id===11?wine:'#aa8754',ink)
 oval(0,-41,110,10,'#27242e',ink);crest(-49,-55,.51)
 }else if(id===4){
 path('M-83 -34L-85 -119L77 -117L76 -34Z','#232a40')
 const band={x:-81,y:-60,w:157,h:24}
 box(band.x,band.y,band.w,band.h,'#201e24',ink);box(-84,-117,160,6,brass);gem(2,-81,10)
 path('M-26 -36Q45 -48 104 -25Q68 -26 -26 -36Z','#24232e')
 }else if(id===7||id===13||id===5){
 let p=path('M-89 12Q-113 -51 -72 -84C-33 -121 68 -112 91 -35Q12 -69 -58 -9L-66 9L-81 -4Z',id===5?cream:id===7?'#94372a':'#6b452c')
 tuft(p,200,140,360,47,.2,-105,-109)
 path('M-76 -1Q-11 -79 89 -36',null,id===5?'#b6a18d':'#d9a568',3)
 if(id===7)for(let i=0;i<9;i++)gem(-81+i*17,-41-35*sin(i*.39),2.9,'#f0bd89')
 gem(-64,43,6)
 }else if(id===15){
 let p=path('M-75 28Q-110 5 -94 -45C-117 -72 -86 -101 -61 -95C-47 -131 1 -119 12 -103C33 -124 61 -103 61 -86Q94 -87 93 -58Q103 -36 83 -21Q50 -18 12 -52Q-7 -28 -38 -23Q-72 -23 -65 28Z','#984c31',ink,1.7)
 tuft(p,206,176,910,418,.7,-104,-124)
 for(let i=0;i<4;i++)path('M'+(-89+i*31)+' -42q-10 -22 11 -27q22 -3 14 -24',null,'#6334249e',1.8)
 path('M-87 -5C-116 -50 -57 -122 31 -97Q-55 -97 -80 -8Z','#e1c285',ink,1.5)
 gem(-65,32,7,'#fff3cb')
 }else if(id===9){
 path('M-76 -32L-63 -96Q-11 -111 58 -97L80 -29Z','#c8a064')
 box(-75,-55,149,15,'#493022',ink);oval(0,-33,125,10,'#c0a163',ink)
 }else if(id===10){
 toque()
 }
 if(id===10||id===15||id===4)for(let j=0;j<3;j++)oval(-20+j*10,23+(j%2)*6,2.1,1.7,'#9b472f80')
 if(id===6||id===9||id===13){
 let b=path('M-77 21Q-52 66 -13 58Q23 39 58 54L75 39L76 70Q62 111 9 116L-50 96Q-64 80 -77 21Z',hair,hair)
 tuft(b,160,100,680,15,1.4,-80,22)
 let R=rand(324+id)
 for(let j=0;j<94;j++){
 let xx=R()*111-49,yy=114-abs(xx-8)*.4;line(xx-5,yy-19,xx+R()*6-4,yy+R()*5,hair+'da',.5+R()*1.7)
 }
 }
}
function base_speak(id,m){
 let {look=0,dy=0,mouth=0,angry=0,blink=0,panic=0,wide=0}=m
 let a=look*14
 at(a,dy,1,0,()=>{
 if(id===2){line(-12,7,-73,-9,ink,2);line(30,5,37,5,ink,2)}
 for(let i of [-1,1]){
 let x=(id===2?30:[0,10,12].includes(id)?26:32)+i*(id===2||wide||panic?22:id===14?18:id===0?25:20)
 if(id===2)oval(x,5,19,19,'#fffbf344',ink,1.9)
 if(panic||wide){
 let w=panic?21:16,h=panic?27:18
 oval(x,5,w,h,'#fff',ink,1.8)
 if(panic){path('M'+(x-15)+' 29q16 10 30 0',null,'#936659',1.2);path('M'+(x-15)+' -18q10 -14 28 -9',null,ink,2)}
 }
 if(!blink)oval(x+(wide||panic?look*5:0)+8*(m.readDown||0),6+(wide?.84*dy:0)+9*(m.readDown||0),panic?5:5.4,panic?5:5.5,'#130f15')
 else line(x-6,9,x+6,8,ink,3)
 if(angry)at(x,-10,1,-angry*i*.47,()=>line(-13,0,13,0,ink,angry>0?8:4))
 }
 if([1,11,14].includes(id)&&!panic)path('M30 33Q44 21 50 32T66 32Q61 52 32 41Q3 57 -5 37Q14 39 13 32Q24 23 30 33',cast[id][4],'#392c27',1)
 if(panic && m.hush){
   if(m.hush===1)oval(33,54,16,19,'#3e1925',ink,2)
   else path('M15 50q9 -5 17 -1t16 -1',null,ink,3.4)
  }else if(panic){
 path('M3 44C-2 32 51 28 58 42Q53 69 63 99Q48 111 4 104C15 82 10 68 3 44Z','#411225',ink,3)
 path('M4 44Q20 33 57 41L55 51Q31 45 7 54Z','#fffcf4')
 path('M10 94Q21 69 33 80Q47 59 59 94L56 101L11 102Z','#ed7097','#481023')
 path('M7 99Q33 89 60 96L62 101Q33 109 5 104Z','#fff7ea')
 for(let i=0;i<2;i++)path('M-2 '+(46+i*7)+'l-8 5',null,'#9c544b',1.6)
 }else if(mouth>0)at(31,[1,11,14].includes(id)?46:32,1,0,()=>{
 if(mouth===2)oval(0,6,9,12,'#261b21')
 else{let p=path('M-32 0L29 -3C25 18 -11 40 -32 0Z','#2a1326',ink,2);clip(p,()=>oval(2,19,22,13,'#ed6692'))}
 })
 else if(mouth<0)path('M13 45Q30 31 48 43',null,ink,3)
 })
}
function livery(){
 const cloth=grad(-72,-130,72,-109,'#252530','#303145','#3e4255','#323349')
 path('M-72 -48L-71 -135Q-68 -167 -29 -182L43 -176Q72 -170 72 -136V-48Z',cloth,ink,2)
 path('M-48 -168L-42 -140L18 -115L61 -146L63 -176Z','#e2d9c3',ink,2)
 path('M-37 -177L16 -137L55 -168L49 -147L16 -114L-35 -147Z','#fff8df',ink,1.7)
 path('M-49 -166L14 -122V-55M63 -160L15 -122',null,'#cfa257',4)
 for(let y of [-106,-82,-61])gem(3,y,4.5)
 path('M-53 -157L-28 -142L-57 -139Z','#ba9351',ink,1.7)
}
function vest(){
 path('M-78 -47L-76 -135Q-72 -170 -22 -181H42Q77 -169 77 -139L78 -47Z',grad(-66,-135,64,-144,'#af9e82','#ffeed1','#f6e3bd','#e2c5a1'),ink,2)
 path('M-78 -48L-78 -100Q-58 -121 -59 -161L-42 -171L13 -80L50 -163L65 -155Q57 -108 78 -97V-48Z',grad(-64,-119,74,-140,'#4a2e32','#6d3f38','#683936'),ink,2)
 path('M-48 -154L12 -76L53 -148',null,'#b2855a',3)
 gem(11,-66,4.7)
 path('M-64 -168Q-17 -140 37 -148L48 -169L62 -157L52 -133Q33 -109 -9 -121Q-55 -130 -64 -168Z','#aa3928',ink,2)
 path('M-36 -139Q-6 -124 32 -134',null,'#e5814a',3)
 path('M-22 -130L-14 -117L-37 -87L-42 -99L-55 -98Z','#c04d31',ink,1.9)
}
function column(x,y,s=1){
 at(x,y,s,0,()=>{
 for(let [a,b,w] of [[-445,25,51],[-420,322,35],[-99,25,46],[-74,69,47],[-24,24,56]]){
 box(-w,a,2*w,b,stripe(-w,2*w,'#f1e3cb','#927965'),'#624c41')
 for(let u of [a+3,a+b-6])line(-w,u,w,u,'#745441',2)
 }
 for(let u=-28;u<=30;u+=11){line(u,-403,u,-112,'#70564570',4);line(u+3,-403,u+3,-112,'#fff3d5b0',1.6)}
 for(let a of [-32,32])at(a,-425,1,0,()=>{oval(0,0,16,16,'#e1ccab','#61452f');path('M4 3C12 -5 -5 -13 -8 -2S8 13 14 2',null,'#725f4d',2)})
 })
}
function drape(x,y,s){
 at(x,y,s,0,()=>{
 let p=path('M0 0H161Q132 155 46 250Q72 318 89 424Q46 404 0 428Z','#771e2d','#471223')
 clip(p,()=>{
 for(let j=0;j<6;j++){
 let a=j*28
 path('M'+a+' 0Q'+(a*.82)+' 152 '+(7+j*8)+' 244L'+(j*16)+' 450H'+(j*16-12)+'Q'+(j*6)+' 257 '+(a-18)+' 0Z',grad(a-28,0,a+8,0,'#450f22','#aa3640','#501023'),null)
 }
 })
 for(let offset of [4,10])path('M'+(160-offset)+' 0Q130 145 '+(47-offset)+' 249Q70 315 '+(89-offset)+' 420',null,'#eac381',1.8)
 path('M-4 238Q13 247 51 231V244Q17 254 0 247Z',brass)
 gem(44,242,7);path('M42 248L48 275L57 274Z',brass)
 },abs(s))
}
function coat(id){
 if(id===14)return livery();if(id===8)return vest();
 if(id===7)return apron();if(id===7||id===15)return tailor(id)
 base_coat(id)
 // Wardrobe details that survive the middle shot.
 if(id===2){path('M-60 -148L-44 -121L-55 -76L-29 -85L-25 -56L-58 -53Z','#42302c','#382527',1)
  path('M-14 -155L2 -126L22 -157L15 -128L2 -116Z','#ddd1be',ink,1)}
 if(id===13){for(let s of [-1,1])path('M'+(s*58)+' -162l'+(-s*11)+' 67',null,'#462d26',7)}
 if(id===9){path('M-61 -142C-66 -95 -12 -85 9 -92L29 -71L53 -88L69 -141L64 -103L62 -65H-60Z','#50432c','#372527',1.4)
  for(let y=-82;y<-62;y+=10)gem(-6,y,2.6)}
 if(id===12){path('M-49 -76L66 -82L67 -67L-50 -62Z','#463330');box(6,-83,20,16,brass,ink);box(10,-80,12,9,'#56372c')}
 if(id===14){path('M-30 -96L-25 -119L-17 -103L-1 -105L-12 -94Z','#f2e3cb',ink,1);line(-38,-97,-13,-93,'#1b2033',4)}
 if(id===4){for(let u of [0,1])path('M-53 '+(-164+u*7)+'L13 '+(-106+u*6)+'L60 '+(-163+u*7),null,'#e4ded0',1.5)}
 if(id===0){for(let i=0;i<5;i++)line(-55+i*2,-66,-54+i*2,-72,'#cdad86',1)}
}
function locks(id){
 if(id===5)return patron();if(id===15||id===7)return heads(id)
 base_locks(id);details(id)
 if(id===9){
  oval(-49,-55,10,10,'#415447','#4d3825',1.4)
  gem(-49,-55,6)
 }
 if(id===14){
  for(let i=0;i<4;i++)path('M-59 '+(-54-i*3)+'q-22 13 -20 43',null,'#665143',2)
  path('M-7 -41Q17 -46 33 -38M-2 -35Q14 -38 28 -33',null,'#9c726d85',1.15)
 }
 if(id===11){
  box(-11,-70,54,20,'#c2a069','#654226',1.2)
  for(let j=-3;j<35;j+=9)line(j,-61,j+4,-61,'#614630',2)
 }
 if(id===1){
  path('M-97 -54Q-117 -117 -83 -114Q-46 -113 -58 -57Z','#823431',ink)
  for(let r of [18,13,7])oval(-80,-83,r,r,r===13?'#efe5bc':wine,ink,1)
  gem(-80,-83,4)
 }
 if(id===4){path('M-69 -45Q-107 -35 -103 2L-93 -7L-106 18L-88 12L-83 26L-75 -20Z','#8e4630',ink)
  path('M-66 -44Q-67 -15 -50 -20Q-25 -32 -31 -42Z','#a25432',ink)}
 if(id===5||id===7){
  let h=cast[id][4]
  for(let i=0;i<5;i++){let a=-49+20*i
   oval(-80-7*sin(i*.81),a,13+3*sin(i),15,h,'#392527',1.1)
   path('M-76 '+a+'q-18 -6 -12 7',null,'#ffe4b64f',1.2)}
  gem(-70,47,7.5,'#ffe8a8')
 }
 if(id===10){path('M-82 -39Q-67 -15 -47 -39L-33 -20L-12 -38L-7 -28L11 -36Z','#46302a',ink,1)}
 if(id===13){
  for(let a of [-18,-7,4,15,26])path('M'+a+' 85q-14 19 1 28',null,'#4935237a',1.6)
 }
}
function speak(id,m){
 let {look=0,dy=0,mouth=0,angry=0,blink=0,panic=0,wide=0}=m
 if(panic)return base_speak(id,m)
 let eye=[26,28,30,32,37,26,35,27,33,33,24,32,31,35,31,26][id]
 let span=wide?22:[23,21,21,21,17,19,22,18,18,22,17,24,20,22,18,19][id]
 let wx=m.gx??look,wy=m.gy??(dy/10)
 let X=look*14,Y=dy
 let lip=[1,11,14].includes(id)
 let side=m.smirk||0
 at(X,Y,1,0,()=>{
 if(id===15)specs(X,Y,m.glassesDrop||0)
 if(id===2){line(-12,4,-72,-9,ink,2);line(29,5,36,5,ink,2)}
 for(let i of [-1,1]){
  let x=eye+i*span
  if(id===2)oval(x,5,19,19,'#fffaf04a',ink,1.8)
  if(!blink&&wide)oval(x,6,m.dazed?19:17,m.dazed?21:18,'#fff',ink,1.95)
  if(blink)line(x-6,7,x+6,7,ink,3.1)
  else if(m.grin)path('M'+(x-7)+' 8q6 -11 14 0',null,ink,3.7)
  else oval(x+(wide?wx*8:0),6+(wide?wy*8:0),wide?5.3:4.75,wide?5.6:5,'#0d0b10')
  if(angry)at(x,-10,1,-angry*i*.51,()=>line(-13,0,13,0,ink,angry>0?8.6:4))
  if(side&&i===1)path('M'+(x-12)+' -9q8 -9 20 -8',null,ink,3)
 }
 if(lip)path(id===14?'M31 34C43 14 50 52 68 28C68 44 53 51 32 41C22 47 -2 55 -9 30Q0 44 11 34Q21 25 31 34':'M30 33Q44 21 50 32T66 32Q61 52 32 41Q3 57 -5 37Q14 39 13 32Q24 23 30 33',cast[id][4],'#392c27',1)
 if(m.purse){pursedMouth(m.purse);return}
 if(mouth>0)at(eye,lip?45:29,1,side?-.12:0,()=>{
  if(m.lipShape===1){
   const q=path('M-17 3Q-10 -5 12 -1Q20 12 11 25Q-9 36 -14 25Q-19 17 -17 3Z','#2b1520',ink,3.4)
   clip(q,()=>oval(-2,26,18,11,'#f15885'))
  }else if(m.lipShape===3)path('M-17 1Q0 -3 22 1L20 13L-17 13Z','#fff6e1',ink,3)
  else if(m.lipShape===2)oval(1,8,11,14,'#261b21')
  else if(mouth===2)oval(1,8,8.5,11.3,'#261b21')
  else if(mouth===3)path('M-20 1L22 3Q18 14 -16 13Z','#fef7e9',ink,2)
  else {let p=path('M-32 1Q-12 -3 32 0C27 19 -11 41 -32 1Z','#2b1221',ink,2.6)
    clip(p,()=>{oval(2,19,22,13,'#ed4c86');if(m.grin)box(-35,-2,70,7,cream)})}
 })
 else if(mouth<0)path(lip?'M16 57Q30 43 47 54':'M13 45Q30 31 48 43',null,ink,3)
 else if(side)path(lip?'M19 50Q37 57 47 49':'M13 37Q33 51 52 29',null,ink,3)
 })
}
function toque(){ path('M-77 -22L-86 -78C-128 -111 -82 -146 -54 -125C-51 -157 26 -168 37 -129Q105 -145 81 -69L77 -28Z','#fffdf4')
 for(let a of [-53,-25,25,49])line(a,-91,a*1.19,-47,'#cbb69a')
 box(-77,-52,154,25,'#fff9e8',ink)}
function cap(){
 let p=path('M-88 -16C-121 -42 -70 -103 5 -102Q69 -105 88 -44Q41 -53 -12 -44Z','#405649',ink)
 tuft(p,220,100,940,33,.62,-110,-110)
 for(let i=-65;i<75;i+=52)path('M-9 -101Q'+i+' -83 '+(i-7)+' -40',null,'#262d27',1.1)
 path('M-89 -25Q-40 -59 80 -51L89 -36Q9 -50 -84 -11Z','#37493d')
 path('M-26 -41Q71 -60 120 -23Q126 -17 92 -24Z','#2a352c');gem(-11,-101,5,'#475647')

}
function pursedMouth(k){
 at(30,48,1,-.105*k,()=>{
  const n=6+19*k
  path('M'+(-n)+' 0 Q0 '+(3+23*k)+' '+n+' -3',null,'#20141c',3.75)
 })
}
function details(id){
  if(id===8){
    // 工作帽有后垂的两段带子，露出鬓角，保留深色头发。
    path('M-66 -52Q-108 -41 -105 8L-94 1L-102 27L-86 13L-74 -27Z','#952d28','#31232e',1.8)
    path('M-76 -42Q-122 -106 -48 -112Q45 -129 95 -78L68 -48Z',grad(-82,-89,83,-62,'#a9a79f','#fffdf1','#f4f3ec'),'#37262c',2)
    path('M-79 -64Q-13 -76 80 -66L71 -37Q8 -51 -71 -38Z','#192638','#362436',1.8)
    path('M-75 -59Q-13 -70 77 -61',null,'#d8bd78',2)
    path('M-45 -111Q-64 -89 -43 -67M33 -111Q48 -100 42 -70',null,'#a99d8c',2)
    line(8,-60,8,-49,'#f3ebcd',3)
    path('M-4 -54Q6 -38 20 -54',null,'#f3ebcd',3)
  }
  if(id===5){
    for(let s of [-1,1])at(-56,-62,s,0,()=>{
      path('M-2 -1Q24 -45 45 -33Q52 1 37 9Q12 13 -2 -1Z','#255a4b','#212d2e',2.5)
      path('M0 0Q11 -18 32 -19Q28 3 0 0Z','#193332',null)
    },1)
    gem(-56,-62,12,'#eed591')
  }

}
function helmet(){
 path('M-83 -34L-85 -119L77 -117L76 -34Z','#232a40')
 const band={x:-81,y:-60,w:157,h:24}
 box(band.x,band.y,band.w,band.h,'#201e24',ink);box(-84,-117,160,6,brass);gem(2,-81,10)
 path('M-26 -36Q45 -48 104 -25Q68 -26 -26 -36Z','#24232e')
    path('M-64 -35Q3 -26 64 -44',null,'#c29348',4)
    gem(-59,-49,5)
    for(let i of [21,14,9])oval(-36,-90,i,i,i===21?'#611c24':i===14?'#ffdfb5':'#b33c36','#431822',1)
    for(let j of [-1,0,1])line(22,-86+j*6,46,-86+j*6,'#bf9b52',2.1)
 return [pt(band.x,band.y+band.h),pt(band.x+band.w,band.y+band.h)]
}
function heads(id){
 if(id===15){
  const steel=grad(-70,-128,6,-53,'#85808a','#d4ceca','#979199')
  oval(-39,-96,40,36,steel,ink,1.9)
  path('M-68 -108Q-34 -148 -8 -99M-62 -120Q-80 -98 -48 -79M-39 -116Q-9 -113 -19 -87',null,'#66596897',1.8)
  path('M-69 -88L-77 -116L-73 -118L-63 -88','#b6873f',ink,1.2)
  gem(-76,-117,5.4,'#fff4d9')
  oval(0,0,89,87,'#ffe2c9',ink,1.9)
  const hair=path('M-78 45C-108 4 -93 -58 -57 -78Q-19 -102 17 -88C54 -93 85 -64 87 -26Q51 -24 23 -55Q1 -16 -51 -12Q-66 -9 -62 28L-70 17Z',
    grad(-22,-97,-63,17,'#aba5ae','#ded9d2','#a8a2ab','#88828b'),ink,1.7)
  clip(hair,()=>{
   for(let i=0;i<4;i++){
    path('M'+(16-i*9)+' -88Q'+(27-8*i)+' '+(-42-6*i)+' -84 '+(-11*i),null,i%2?'#fff4df9e':'#6557676e',2.4)
    path('M'+(24+i*10)+' -93Q'+(30+i*12)+' -52 96 '+(-38-9*i),null,i%2?'#fff4e890':'#6557676e',1.9)
   }
  })
  oval(-67,31,6.7,6.7,'#efcc79',ink,1.5)
  oval(-67,44,5,7,'#fff8e6','#68576a',1.6)
  return
 }
 // 粗麻头巾背后打结，脸侧留一小撮鬓发。
 path('M-67 -48Q-98 -77 -112 -41L-86 -34Q-103 -19 -99 7L-69 -14Z','#d6bb90',ink,1.75)
 oval(0,0,89,87,'#f1be97',ink,1.9)
 path('M-79 40Q-110 -16 -57 -70Q-11 -102 48 -68L82 -35Q52 -29 26 -49Q-4 -19 -40 -20Q-32 -29 -38 -36Q-44 -19 -62 -12L-61 16L-72 9Z','#753622',ink,1.8)
 path('M-73 -30Q-52 -32 -40 -54M-32 -40Q3 -42 13 -64M35 -57Q51 -45 65 -46',null,'#bb7145',2.6)
 path('M-87 3C-109 -90 -35 -119 12 -104Q72 -94 85 -41Q49 -68 9 -64Q-59 -56 -87 3Z',grad(-40,-110,-11,-10,'#fcf0d3','#f1dfc1','#cfaf87'),ink,1.9)
 path('M-88 -31Q-38 -99 60 -72M-89 -39Q-50 -94 39 -86',null,'#9c4634',3.8)
 for(const [x,y] of [[-17,15],[-24,21],[-12,24],[61,17],[70,14],[65,24]])oval(x,y,1.55,1.55,'#ad6343')
}
function tailor(id){
 const [w,c,d]=cast[id]
 at(0,0,w/70,0,()=>{
  path('M-70 -49V-150Q-67 -194 0 -194Q68 -194 70 -150V-49Z',grad(-70,0,70,0,d,c,c,c,d),ink,1.8)
  if(id===7){
   path('M-45 -166H-32L-26 -127H43L53 -167L64 -161L51 -119Q45 -91 70 -82V-49H-65V-79Q-30 -84 -45 -166Z',grad(0,-149,0,-49,'#c5a584','#f4e4cc','#eddbbb'),'#493032',1.8)
   path('M-24 -118H41M-62 -76H68M-62 -70H68',null,'#ae6951',2.7)
   path('M-21 -64Q-20 -57 -25 -50M38 -65L42 -51',null,'#ba977b',2.2)
  }else{
   path('M-62 -172Q6 -135 62 -172L54 -137L17 -111L9 -119L-2 -113L-14 -124L-22 -119L-51 -136Z','#eee0ca',ink,1.9)
   path('M-46 -148L12 -119L46 -145M13 -112V-50',null,'#a78760',2)
   oval(13,-116,12,15,'#c8a464',ink,1.5);gem(13,-116,8,'#295750')
   for(const y of [-90,-71])gem(13,y,3.6)
  }
 })
}
function patron(){
 // 俏皮的绿帽带、奶白软檐、窄脸。蝴蝶结在外侧。
 path('M-80 -42C-77 -89 52 -112 79 -44Q102 17 49 67Q29 82 -2 81C-54 79 -97 23 -80 -42Z','#f7d5b3',ink,2)
 path('M-80 34Q-101 -61 -33 -80Q43 -104 86 -35Q48 -22 18 -56Q3 -23 -49 -9L-53 16Z','#593324',ink,1.8)
 for(let j=0;j<5;j++){
  let v=-40+21*j,x=-73+4*sin(j)
  oval(x,v,17,16,'#48291f','#321c20',1.5)
  path('M'+(x+5)+' '+(v+5)+'c-16 -2 -7 -19 4 -10',null,'#95634a',2)
 }
 path('M-94 -19C-117 -96 -44 -135 26 -111Q71 -102 85 -52L75 -35Q6 -71 -70 -11Z',grad(-44,-119,34,-24,'#b49e7c','#fff6de','#ebd6b8'),ink,2)
 path('M-72 -38Q-32 -94 70 -72L76 -59Q-4 -79 -72 -21Z','#305d50',ink,1.3)
 path('M-81 -9C-35 -56 45 -71 89 -40Q101 -32 86 -26Q18 -53 -69 3Z','#fff4de',ink,2)
 for(let d of [-1,1])at(-55,-58,d*.92,-.35,()=>{
   path('M0 0Q23 -49 47 -39Q60 26 0 0Z','#184f42',ink,2)
   path('M7 -2Q18 -18 33 -17',null,'#4d9481',4)
 },1)
 gem(-55,-58,10);gem(-65,50,7,'#fff1b4')
}
function apron(){
 path('M-65 -50L-68 -160Q-65 -210 4 -210Q62 -207 64 -164L73 -54Z',grad(-55,-128,72,-137,'#61241f','#ac4534','#a2432a','#67282a'),ink,1.9)
 path('M-66 -168Q-17 -147 71 -174L53 -140L12 -125L-13 -136L-16 -130L-45 -141Z','#f7ebcb',ink,1.65)
 path('M-36 -159L-23 -143L-17 -114H36L43 -142L54 -160L51 -117L66 -82L68 -51L-69 -52V-91Q-41 -96 -36 -159Z','#f0d4ae',ink,1.7)
 path('M-20 -105H40M-67 -77H68M-65 -68H68',null,'#9d5340',3)
 path('M-40 -86L-31 -101M51 -53L42 -64M-33 -52L-26 -65',null,'#965f4b',2.2)
}
function specs(dx,dy,drop){
 const y=17*drop
 for(let j of [-1,1]){
   const x=26+j*19
   at(x,y+2*drop*j,1,.108*drop,()=>{
    path('M-16 11L16 11C19 34 -17 34 -16 11Z','#fffaff73','#352839',2.85)
    line(-10,16,-6,20,'#fffff9',2.8)
   })
 }
 if(dx>-28)line(-68-dx,6-dy,-9,y+9,ink,2.4)
 if(dx<-24)line(61,y+11,72-dx,7-dy,ink,2.4)
 path('M22 '+(15+y)+'q5 -6 8 0',null,ink,2.9)
}
function pt(x,y){return rig.point(g.getTransform(),x,y)}
function label(x,y,text,size,color=ink,max=900){
 g.save();g.font='bold '+size+'px Georgia, serif';g.textAlign='center';g.fillStyle=color;g.fillText(text,x,y,max);g.restore()
}
function limb(x,y,[X,Y],bend=18) {
 const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)||1
 if(L>177)throw Error('Arm exceeds reach '+L)
 const mx=x+.49*dx-dy*bend/L,my=y+.49*dy+dx*bend/L
 path('M'+x+' '+y+'Q'+mx+' '+my+' '+X+' '+Y,null,dark,6.7)
 return pt(X,Y)
}
function actor(id,x,y,s,dir=1,m={}) {
 if(!cast[id]||s<=0||Math.abs(dir)!==1)throw Error('Bad actor')
 const [w,c,d,p,h,hs,r]=cast[id], {tilt=0,lean=0,dip=0,back=[w+14,-88],hand=[-w-10,-85],bend=-22,arc=24,prop,walk=0}=m
 const skirt=[5,7,15].includes(id)
 at(x,y,s*dir,0,()=>{
  oval(0,2,w*1.23,7,'#281b263d')
  if(walk)for(let q of [-1,1])at(25*q,-53,1,q*walk,()=>box(-w*.44,0,w*.88,56,p,ink))
  else {
   let W=w+(skirt?18:2)
   path('M'+(-w+2)+' -72L'+(-W)+' -3Q4 4 '+W+' -3L'+(w-2)+' -72Z',grad(-W,0,W,0,d,skirt?c:p,skirt?c:p,d),ink,2.1)
   if(skirt)for(let j of [-.8,-.73,.85])line(w*j,-45,w*j*1.11,-8,'#32192345',1.25)
  }
  const far=()=>limb(w*.76+lean,-141+dip,back,arc)
  if(m.rear&&m.grip==="back")throw Error("Show the gripping arm in front")
  if(m.rear)far()
  g.save();g.transform(1,0,-lean/137,r,-lean*.37,dip)
  cache('coat'+id,-115,-240,230,250,()=>coat(id),2.65)
  g.restore()
  at(lean*1.37,-240*r+dip,hs,tilt,()=>{
   // Hair and sewn hats use the same local coordinates as the head.
   cache('head'+id,-147,-183,294,327,()=>locks(id),2.8)
   speak(id,m)
   if(id===12){
    const seats=[pt(-81,-36),pt(76,-36)]
    at(0,0,1,0,()=>{
     const edges=helmet()
     const d=rig.worn('helmet frame '+Math.round(t*30),edges,seats,false)
     checks.head++;checks.worst=max(checks.worst,d)
    })
   }
  })
  const other=m.rear?null:far()
  let wrist=limb(-w*.65+lean,-140+dip,hand,bend)
  if(prop){
   const hold=m.grip==="back"?back:hand
   if(m.grip==="back")wrist=other
   const socket=m.socket||[0,0],matrix=rig.anchor(hold,socket,m.angle||0,m.propScale||1)
   g.save();rig.apply(g,matrix)
   const grip=prop(pt)
   checks.worst=max(checks.worst,rig.contact('actor '+id+' frame '+Math.round(t*30),wrist,grip));checks.hand++
   g.restore()
   oval(...hold,6.2,6,dark)
  }
 },s)
}
function camera(x,y,z,draw){
 g.save();g.translate(api.w/2,api.h/2);g.scale(z,z);g.translate(-x,-y);draw();g.restore()
}
function begin(time,w,h) {t=time;api.w=w;api.h=h;g.lineCap=g.lineJoin='round'}
function finish() {
 let {w,h}=api
 let shade=g.createRadialGradient(w*.50,h*.42,w*.19,w*.50,h*.51,Math.hypot(w,h)*.55)
 shade.addColorStop(0,'#44302400');shade.addColorStop(1,'#200e2826')
 box(0,0,w,h,shade)
}
const api={get g(){return g},get t(){return t},at,grad,paint,path,box,oval,line,clip,rand,cache,stripe,tuft,gem,crest,column,drape,sat,e,lin,ease,mix,slip,label,actor,limb,camera,pt,rig,checks,begin,finish,ink,brass,cream,wine,dark}
return api
}
