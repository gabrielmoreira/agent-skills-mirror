'use strict'
const {K,W,abs,clamp}=require('./ink.cjs')
const {eye}=require('./expression.cjs')
const uniforms=['guard','chef','royal','server']
function suit(d,p){
 const {L,P,R,O,at,poly,grad}=d
 const col=p.trim??'#edbe55',u=p.outfit
 if(u==='royal'){
  P('M-40 49 L-26 47 Q0 93 26 47 L40 49 Q37 102 0 119 Q-37 102 -40 49Z','#ffeed1')
  P('M-32 57 Q0 131 32 57',null,col,6)
  for(const q of [1,-1])for(let j=0;j<4;j++)O(q*(31-5*j),70+11*j,1.7,3,'#332328',null)
  poly([-10,101,0,90,10,101,0,115],col)
  poly([-6,101,0,95,6,101,0,109],'#3f9bb5',K,1)
  return
 }
 if(u==='chef'){
  P('M-27 46 Q-5 72 27 46 L27 62 L-9 76 L-9 160',null,'#6c5e50',1.5)
  P('M-32 46 L0 63 L30 46 L14 69 L5 73 L10 93 L-4 88 L-8 73 L-22 64Z',p.trim??'#ad3a2d')
  for(let y of [96,115,134])for(let x of [-23,15])O(x,y,2.4,2.4,K,null)
  L([-54,146,54,146],'#827e71',2)
  return
 }
 P('M-25 48 L0 101 L24 48Z','#f5e7c6')
 P('M-30 50 L-10 71 L0 60 L11 71 L29 50Z','#f3eddd')
 L([0,90,0,159],K,1.3)
 if(u==='guard'){
  P('M-6 65 L0 60 L6 65 L2 70 L6 91 L0 102 L-6 91 L-2 70Z','#152031')
  P('M10 87 L20 83 L30 87 Q31 100 20 105 Q9 100 10 87Z',col,K,1.38)
  O(20,92,4,4,'#b57d3b',null)
  R(-32,88,22,6,'#ded7c2',K,1)
  for(let q of [-1,1])at(q*38,67,q*.45,1,()=>{R(-11,-4,22,8,'#202538');L([-7,0,7,0],col,2.7)})
  R(-62,132,124,16,'#22202c')
  R(-10,132,20,15,col);R(-7,135,14,9,'#3b2c23',null)
 }else{
  P('M-17 59 L0 64 L17 59 L15 74 L0 68 L-15 74Z',p.trim??'#b93129')
  R(-4,62,8,7,'#441c21',K,1,1)
  P('M-57 111 Q-1 121 54 111 L55 164 L-61 164Z','#fff6d7')
  R(-17,122,32,23,'#ded6bb',K,1.1,4)
 }
 for(let y of [109,124])O(0,y,2.35,2.35,col,K,1)
}
function hat(d,p){
 const {at,O,R,P,L,grad,poly}=d
 const u=p.outfit,m=p.turn??0,q=m<0?-1:1
 if(u==='guard')at(0,0,0,q,()=>{
  let v=abs(m)
  P('M-57 -24 Q-76 -41 -74 -56 Q-66 -74 -5 -79 Q48 -82 70 -61 Q73 -47 55 -27Z',grad(-4,-80,-2,-27,'#3d4b63','#1a2845'))
  P('M-59 -39 Q-6 -52 59 -40 L58 -25 Q10 -35 -58 -21Z','#202336')
  P('M-57 -34 Q-4 -46 57 -35',null,p.trim??'#e6c160',3.5)
  at(47*v,0,0,1-.43*v,()=>{
   P('M-12 -55 L0 -59 L12 -55 Q12 -38 0 -35 Q-12 -38 -12 -55Z','#f1c852')
   poly([0,-55,2,-51,8,-50,4,-47,5,-42,0,-45,-5,-42,-4,-47,-8,-50,-2,-51],'#92602c',null)
  },1)
  at(35*v,0,0,1-.27*v,()=>{
   P('M-57 -25 Q7 -37 60 -27 Q66 -19 49 -17 L13 -19 Q-43 -24 -57 -25Z','#151721',K,1.7)
   P('M13 -23 L42 -22 Q51 -22 55 -24',null,'#74829b',1.6)
  },1)
 },1)
 if(u==='chef'){
  P('M-48 -46 L-54 -84 C-76 -112 -46 -133 -26 -125 Q-10 -153 15 -131 Q52 -143 55 -107 Q69 -96 54 -77 L47 -46Z',grad(-54,-86,56,-86,'#d9d4c7','#fffcf1','#fbf4e7'),K,2.4)
  for(let i=-1;i<=1;i++)L([i*22,-60,i*27,-86+5*i],'#d0c5b8',1.75)
  P('M-51 -57 Q-2 -64 51 -57 L53 -35 Q-2 -41 -53 -35Z','#fff9e9',K,2.1)
 }
}
function near(d,p,side){
 // A three-quarter turn with one visible eye. Keep cheek space below the brow.
 const {at,O,P,L,R}=d
 at(0,0,0,side,()=>{
  const blink=p.blink??0,hair=p.hair??'#332324',down=p.down??0
  const x=40+7*clamp((abs(p.turn)-.78)/.22),y=3*down
  const mouth=p.mouth??'smile'
  if(p.sideburn)P('M-44 -21 L-8 -34 L4 -20 L-15 3 L-18 16 L-25 13 L-22 -6Z',hair,null)
  at(x,y,0,.83,()=>eye(d,{...p,gaze:side*(p.gaze??0)},side>0?1:0,.7,1),1)
  if(p.glasses){
   const color=p.glasses.frame??'#352435'
   L([-20,-3,x-7,0],color,1.5);R(x-8,y-7,16,16,'#ffffff15',color,1.65,3)
  }
  at(48,22+y*.54,0,.72,()=>{
   if(['o','shock','talk'].includes(mouth))O(-1,1,4,mouth==='shock'?7:5,'#551d1f')
   else if(mouth==='flat')L([-7,0,6,0],K,2.1)
   else if(mouth==='hmm')P('M-8 2 Q-4 -3 6 0',null,K,2.1)
   else P('M-10 0 Q-3 6 6 -1',null,K,2.2)
  },1)
  if(p.moustache)P('M33 17 Q43 7 50 13 L54 18 Q46 14 33 17Z',hair)
 },1)
}
function whiskers(d,p,x,y){
 d.at(x,y,0,1-.32*abs(p.turn??0),()=>{
  for(const side of [-1,1])d.at(0,0,0,side,()=>d.P('M0 -8 Q5 -14 12 -9 Q19 -5 22 -13 Q24 0 13 -2 Q4 -6 0 -3Z',p.hair??K,K,1.55),1)
 },1)
}
module.exports={suit,hat,near,whiskers,uniforms}
