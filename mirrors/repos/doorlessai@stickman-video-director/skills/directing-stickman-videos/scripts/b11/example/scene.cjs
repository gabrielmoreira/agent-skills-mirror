module.exports=({d,actor,ink},t)=>{
const {at,fade,g,grad,spot,O,R,P,L,glow,txt}=d,{sin,cos,ease,noise,pop}=ink
const cut=[0,3.65,6.85,9.8,13.37,16.43,19.21,22.08,25.2,27.94].filter(i=>i<=t).pop(),u=t-cut
const guest=t>13.37&&t<22.08||t>=25.2&&t<27.94, second=t>19.21
const close=cut===9.8||cut===16.43||cut===19.21||cut===27.94
const di=t<6.85?0:ease(6.85,8,t)
R(0,0,540,960,'#21141c',null)
let z=close?1.21:cut===3.65?1.06:1
at(270,close?494:375,0,z+.02*Math.min(2,u),()=>{
 g.translate(-270,close?-494:-375)
 R(-50,-80,650,1100,grad(0,0,0,960,'#221d22','#925741','#161319'),null)
 R(-20,-35,296,635,grad(0,0,0,560,di?'#799fa8':'#4a6a82','#ffde94'),'#452b29',12)
 for(let i=0;i<9;i++){
 let x=i*43-60,y=207+noise(i)*199
 R(x,y,43,550,di?'#e5aa6c':'#a37e60',null)
 for(let j=0;j<7;j++)R(x+8,y+j*30+8,19,15,'#6e5046a0',null)
 }
 for(let i=0;i<3;i++)R(i*137-5,-100,12,740,'#2f2227',null)
 R(0,144,276,14,'#40272a',null)
 R(305,89,246,333,'#273632','#c3875d',6,7)
 txt('CAFE',425,147,31,'#f7d69f')
 for(let j=0;j<6;j++){let y=200+j*32;L([335,y,383+noise(j)*48,y],'#e8d59c',4);L([485,y,511,y],'#e8d59c',4)}
 glow(116,219,268,'#ffd78868')
 const blink=Math.pow(Math.max(0,cos((t+.3)*2.72)),95)
 const x=guest?147:190+16*sin(1.7*t),y=316+5*sin(3*t)
 const drop=[10.66,11.77,17.55,20.64].find(end=>t>end-.73&&t<end+.44)
 let a=drop?ease(drop-.70,drop-.36,t)*(1-ease(drop-.22,drop+.41,t)):0
 const s=1.73,hx=x+82+(339-x-82)*a,hy=y+181+(436-y-181)*a
 actor(d,{x,y,s,turn:.39,down:.42,gaze:.52,cel:true,style:guest?(second?'part':'bob'):'crop',skin:guest?'#ffd7b2':'#d6a477',hair:guest?(second?'#423025':'#8d482b'):'#2a2023',cloth:guest?(second?'#bd7f33':'#7d4851'):'#26595b',outfit:guest?'tee':'apron',tilt:.06*sin(t*3),blink,brow:cut===3.65?-.7:.19,mouth:cut===3.65?'hmm':cut===6.85?'shock':t>21?'grin':'smile',armL:[-49,142,-14],armR:[(hx-x)/s,(hy-y)/s,11,1],frontArm:'R'})
 R(-40,581,670,447,grad(0,581,0,848,'#eda96b','#7e4437','#291b23'),null)
 for(let j=0;j<18;j++)L([noise(j)*500-140,584+j*7,noise(j)*500+145,584+j*7],'#5e30293d',2)
 glow(360,620,208,'#ffca696e',.36)
 at(120,564,0,1,()=>{
 O(0,54,99,18,'#44232466',null);O(0,45,88,14,'#eacaa0')
 O(56,-1,29,29,'#fff4d9');O(56,-1,15,14,'#9c5f3d')
 P('M-56 -35 Q-54 43 -26 45 H26 Q56 42 56 -35Z',grad(-52,0,50,0,'#edc094','#fff9da','#b97d53'))
 O(0,-35,56,13,'#ffeaca');O(0,-32,50,9,'#613320')
 for(let j=0;j<3;j++){let e=(t*.48+j/3)%1;fade(.44*(1-e),()=>P('M-10 '+(-60-89*e)+' q28 -19 6 -39 t-2 -29',null,'#fff9d5',3))}
 })
 function coin(x,y,k){at(x,y,0,1,()=>{
 O(0,0,25,4+14*k,'#b5742b','#573320',2)
 O(-1,-4,25,4+14*k,'#ffcc61','#74451d',1.6)
 L([-12,-5,11,-6],'#fff4bf',2);glow(-8,-9,22,'#ffe6996e')
 })}
 at(347,622,0,1,()=>{
 O(0,11,111,19,'#30172370',null)
 R(-79,-111,158,127,'#e8ffff36','#382525',2,18)
 O(0,1,72,11,'#63351840','#55382e',2)
 O(0,-112,76,10,'#47212b60','#ffe7ad',3)
 txt('TIPS',0,53,25,'#fff3c8')
 })
 for(const [i,end] of [10.66,11.77,17.55,20.64].entries()){
  if(t<end-.59)continue
  let f=ease(end-.28,end,t),x=[314,376,346,317][i],y=[610,608,597,588][i]
  let px=f===1?x:hx+(x-hx)*f,py=f===1?y:hy+(y-hy)*f
  coin(px,py-(t>end?Math.abs(sin((t-end)*23))*14*Math.exp(-11*(t-end)):0),f<1?.68:.13)
 }
 R(273,519,148,114,grad(271,0,419,0,'#fff8de62','#fffffa06','#fffeee21'),null,0,12)
 L([280,533,280,592],'#fff5dca0',5);L([411,553,411,598],'#fff0dd8a',2)
})
R(0,0,540,960,spot(280,424,596,'#10091c00','#13091a0c','#15091c9e'),null)
}
