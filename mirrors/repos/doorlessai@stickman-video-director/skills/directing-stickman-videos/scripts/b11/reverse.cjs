'use strict'
// Rear views have their own wardrobe. 'turn' is the visible side of the cheek in screen space.
const {K,abs,clamp}=require('./ink.cjs')
const {hat}=require('./wardrobe.cjs')
function jacket(d,p){
 const {P,L,R,O}=d,u=p.outfit
 const seam='#0e102488'
 P('M-40 48 Q0 76 40 48 L33 60 Q0 78 -33 60Z',p.cloth??'#425ea2',seam,1.2)
 if(u==='vest'){
  P('M-56 36 L-32 38 L-19 74 L19 74 L32 38 L56 36 L61 165 L-61 165Z','#e0c731')
  L([-53,122,53,122],'#fff5ac',11);L([-40,57,0,103,40,57],'#fff5ac',8)
 }else if(u==='apron'||u==='server'||u==='chef'){
  const col=u==='apron'?'#3c7369':'#eee3cf'
  if(u==='apron')L([-28,46,29,119,27,119,-28,119,30,46],col,8)
  R(-57,112,114,9,col,K,1.1)
  P('M0 116 C-32 91 -34 131 -1 118 C31 130 28 95 0 116 L12 149 L3 146 L-1 122 L-11 142 L-17 142Z',col,K,1.3)
  if(u==='chef')L([-28,57,0,66,28,57],p.trim??'#ad3a2d',6)
 }else if(u==='hood'||u==='scarf'||u==='sailor'){
  if(u==='hood')P('M-44 56 Q0 32 44 56 Q55 89 2 100 Q-46 98 -44 56Z','#303954')
  if(u==='scarf'){P('M-39 46 Q0 56 39 46 L40 68 Q0 83 -40 68Z','#c74e30');L([-37,61,0,67,37,61],'#faad50',4)}
  if(u==='sailor'){R(-33,51,66,45,'#28457c');L([-27,58,-27,89,27,89,27,58],'#faf3dc',3)}
 }else{
  P('M0 67 Q-1 95 0 154 M-41 72 Q-1 78 41 72',null,seam,1.2)
  if(u==='guard'){
   R(-62,132,124,16,'#192034');for(let q of [-32,32])R(q-4,129,8,21,p.cloth??'#33466b',K,1)
   for(let z of [-1,1])L([z*23,57,z*46,67],p.trim??'#e7bd62',3.4)
  }
  if(u==='royal')P('M-45 55 Q1 73 45 55 L52 83 Q0 108 -52 83Z','#ffefd3')
 }
}
function bob(d,p,facing){
 if(p.style==='bob')d.P('M-59 1 Q-64 28 -60 59 Q-6 73 62 56 Q65 28 58 -7Z',p.hair??'#332324')
}
function head(d,p){
 const {at,P,L,O,grad,fade}=d
 const {style='part',hair='#332324',turn=0}=p,m=clamp(abs(turn)),dir=turn<0?-1:1
 at(0,0,0,dir,()=>{
  const lift=32*m
  if(style==='crop'||style==='curl'){
   let path=style==='curl'?'M-58 20 Q-77 13 -62 -6 Q-76 -24 -56 -32 Q-60 -48 -40 -49 Q-30 -69 -13 -58 Q0 -73 17 -58 Q36 -66 42 -49 Q61 -52 59 -31 Q72 -21 61 -7':'M-59 18 L-65 3 L-61 -14 L-66 -24 L-54 -34 L-49 -48 L-26 -50 L-14 -64 L4 -59 L23 -65 L39 -52 L52 -50 L54 -34 L65 -24 L61 -9'
   P(path+' L54 '+(18-lift)+' L41 '+(21-lift*.9)+' Q10 '+(41-lift*.6)+' -21 33 L-46 28 Z',hair)
  }else if(style==='bob'){
   P('M-60 16 Q-70 -65 0 -64 Q70 -65 60 -8 Q59 42 61 53 Q-1 69 -59 54Z',hair)
   P('M-48 -14 Q-41 -58 10 -53 M-52 18 L-53 46',null,'#ffffff12',2)
  }else if(style!=='bald'){
   P('M-59 13 C-73 -90 68 -91 60 -8 Q48 '+(28-lift)+' 8 '+(36-22*m)+' Q-32 37 -59 13Z',hair)
   P('M-44 -25 Q-24 -55 12 -54',null,'#ffffff14',1.7)
  }
  P('M-56 23 Q2 67 53 25 Q37 58 2 59 Q-35 59 -56 23Z','#240e2026',null)
  if(p.glasses&&m>.38)fade((m-.38)/.62,()=>{L([55-28*m,15-12*m,57,3,62,6],K,2);L([59,-2,60,11],K,2)})
  if(style==='bun'){O(-32*m,-37,22,9,'#d3974d');O(-32*m,-52,25,23,hair);P('M'+(-14-32*m)+' -63 q8 -8 20 -6',null,'#ffffff21',2)}
  if(style==='helmet'||style==='cap'){
   const hard=style==='helmet'
   P('M-64 -11 Q-56 -76 1 -72 Q57 -70 64 -10 Q0 7 -64 -11Z',hard?'#f2b12e':(p.rearHat??'#b13d29'))
   P('M-65 -19 Q0 -2 65 -19 L66 -10 Q0 6 -65 -10Z',hard?'#ffcf49':(p.rearHat??'#d14c27'))
   if(hard)P('M-6 -21 L-4 -72 L6 -72 L7 -21 M-35 -28 L-25 -59 M33 -28 L22 -59',null,'#ae6f1b',2)
  }
  if(p.outfit==='guard'){
   if(m>.2)P('M40 -23 L'+(57+29*m)+' -19 Q79 -9 47 -11Z','#111927')
   P('M-57 -16 Q-73 -38 -72 -55 Q-62 -78 0 -77 Q62 -78 72 -55 Q73 -38 57 -16 Q0 -3 -57 -16Z',grad(0,-77,0,-11,'#38496c','#172343'))
   P('M-61 -32 Q0 -19 61 -32 L58 -16 Q0 -3 -58 -16Z','#182034')
   P('M-58 -25 Q0 -13 58 -25',null,p.trim??'#e6be62',2)
  }
  if(p.outfit==='chef')hat(d,p)
  if(p.rim)fade(abs(p.rim),()=>P('M-56 -20 Q-26 -90 40 -48 Q-11 -80 -56 -20Z',p.edge??'#ffe7bb',null))
 },1)
}
module.exports={head,jacket,bob}
