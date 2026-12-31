'use strict'
const {K,PI}=require('./ink.cjs')
// Shade the round face before painting the linework. The light stays put as the neck tilts.
function skin(d,p){
 const {O,g,P,at,grad,spot,R}=d,c=p.cel
 let {side=-1,strength=.8,angle=-.25,edge=22,warm='#fff1ac'}=c
 if(![1,-1].includes(side)||![strength,angle,edge].every(Number.isFinite)||strength<0||strength>1||!/^#[a-f0-9]{6}$/i.test(warm))throw Error('Invalid face light')
 const tone=p.skin??'#f6ce9b'
 O(0,0,60,59,tone,null)
 g.save()
 g.beginPath();g.ellipse(0,0,60,59,0,0,PI*2);g.clip()
 const a=angle-(p.tilt??0)-(p.roll??0)
 at(0,0,a,-side,()=>d.fade(strength,()=>{
  R(-66,-66,132,132,spot(-25,-8,93,warm+'b3',warm+'38','#5423382c'),null)
  const path='M'+(edge-13)+' -67 Q'+(edge+32)+' 3 '+(edge-16)+' 67 L70 68 L70 -67Z'
  P(path,grad(edge-16,0,66,0,'#47213445','#34183780','#110e24be'),null)
  P('M-58 -14 Q-66 22 -28 52 Q-60 38 -58 -14Z',warm+'9c',null)
 }),1)
 g.restore()
 O(0,0,60,59,null,c.ink??'#0e0812',2.05)
}
function bob(d,p){
 const {P}=d
 P('M-60 12 C-63 -30 -39 -65 0 -65 C35 -65 64 -33 60 6 Q53 -23 33 -23 Q-2 -20 -33 -24 Q-49 -22 -60 12Z',p.hair??'#23161d',K,2)
 P('M-39 -41 Q-8 -65 25 -50 M-35 -39 Q-27 -46 -17 -47',null,'#fff0ca15',1.5)
}
function tux(d,p){
 const {P,L,O}=d
 P('M-26 46 L0 123 L26 46Z','#fff3d9')
 P('M-24 51 L-36 67 L-24 70 L-31 76 L0 125 L-19 52 M24 51 L36 67 L24 70 L31 76 L0 125 L19 52','#141020')
 P('M-19 59 L0 64 L18 58 L18 76 L0 69 L-18 75Z',p.trim??'#bd2e37')
 O(0,67,5,5,'#801624')
 for(let y of [84,93,102])O(0,y,1.45,1.45,K,null)
 L([-36,99,-20,97],'#f7d68d',2)
}
module.exports={skin,tux,bob}
