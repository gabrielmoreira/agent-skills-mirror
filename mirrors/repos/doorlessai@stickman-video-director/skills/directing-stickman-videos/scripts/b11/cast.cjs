'use strict'
const {K,W,abs,min,max,sin,cos,clamp,PI}=require('./ink.cjs')
const reverse=require('./reverse.cjs')
const wardrobe=require('./wardrobe.cjs')
const {eye,glassesRig}=require('./expression.cjs')
// Each local head is 120 units wide. Body and face turn independently.
function actor(d,p){
 const {at,fade,O,R,P,L,poly,grad,spot,glow,g,hand}=d
 const {x,y,s=1,tilt=0,turn=0,body=0,gaze=0,down=0,blink=0,brow=0,
   mouth='smile',hair='#332324',style='part',skin='#f2c69b',outfit='tee',cloth='#425ea2',rim=0,
   glasses=false,legs=false,armL,armR,back=false,wide=1,step=0}=p
 const facing=p.part??(body<0?-1:1),side=turn<0?-1:1,u=min(1,abs(turn)),cx=turn*46
 const eyes=side<0?[cx-16*(1-u*.79),cx+16*(1-u*.22)]:[cx-16*(1-u*.22),cx+16*(1-u*.79)]
 const arc=p.swivel?clamp((u-.49)/.36):0
 if(arc)eyes[side>0?0:1]+=side*13*arc
 const near=p.view==='near'&&u>=.78
 if(near&&p.adjust)throw Error('Show both eyes before adjusting glasses')
 const away=!near&&p.profile&&u>.94
 const rig=away||near?null:glassesRig(p,eyes),grip=rig?.contact
 at(x,y,0,s,()=>{
  if(d.inspect)d.inspect(p.rear?{...p,back:true}:p,g.getTransform(),grip)
  if(legs){O(1,240,63,8,'#08051355',null);for(let q of [-1,1]){
   let a=step*q,b=16*q+36*a,c=239-15*max(0,a)
   P('M'+13*q+' 149 Q'+(13*q+17*a)+' '+(207-8*a)+' '+b+' '+c,null,K,4.2)
   if(outfit==='vest')O(b+4,c,11,3,K)
  }}
  if(p.rear||style==='bob')reverse.bob(d,p,facing)
  at(0,0,0,wide*(1-.14*abs(body)),()=>{
   const bod=p.paper?'M-17 39 C-43 52 -55 113 -46 152 C-40 185 39 186 46 152 C55 113 43 52 17 39Z':'M-18 37 C-46 51 -58 113 -50 150 C-40 191 42 191 50 150 C58 113 46 51 18 37Z'
   P(bod,cloth)
   g.save();g.clip(new (require('@napi-rs/canvas').Path2D)(bod))
   if(p.rear)reverse.jacket(d,p)
   else at(19*body,0,0,1,()=>{
    if(outfit==='tux')require('./cel.cjs').tux(d,p)
    else if(wardrobe.uniforms.includes(outfit))wardrobe.suit(d,p)
    else if(outfit==='sailor'){
     P('M-31 46 L0 95 L31 46Z','#fff6dd')
     for(let y of [67,77])L([-12,y,12,y],'#203f66',3)
     P('M-43 48 L0 90 L43 48 L49 62 L0 104 L-49 62Z','#315f94')
     L([-44,57,0,99,44,57],'#fff9dc',2)
     P('M-4 93 L-11 118 L-3 114 L3 124 L5 94Z','#ffd440')
     O(0,94,6,4,'#ed9e2a')
     for(let x of [-21,21])for(let y of [123,139])O(x,y,2.6,2.6,'#ffc346',K,1.1)
    }else if(outfit==='apron'){
     P('M-37 50 L-28 51 L-25 86 L25 86 L28 50 L37 50 L39 160 L-39 160Z','#367769')
     R(-22,110,44,25,'#29534a',K,1.2,4);L([-22,114,22,114],'#9bb897',1.2)
     O(0,99,7,5,'#dfb579',null);L([-3,103,4,95],'#76452a',1.4)
    }else if(outfit==='vest'){
     P('M-62 42 L-28 42 L-10 91 L-9 167 L-62 165Z M62 42 L28 42 L10 91 L9 167 L62 165Z','#e8d438')
     L([-62,122,-11,122],'#fff9ad',12);L([10,122,63,122],'#fff9ad',12);L([0,72,0,159],K,1)
     P('M-20 50 L-12 75 L0 65 L12 75 L20 50Z','#454858')
    }else if(outfit==='hood'){
     P('M-36 58 Q-66 31 0 36 Q66 31 36 58 L0 86Z','#334163')
     P('M-30 137 L-21 118 L21 118 L30 137',null,K,1.5);L([-9,72,-12,96],W,2);L([10,72,12,88],W,2)
    }else if(outfit==='shirt'){
     P('M-24 44 L-11 74 L0 62 L11 74 L24 44Z','#f9f8ed',K,1.36)
     P('M-3 69 L-7 117 L0 126 L7 117 L3 69Z',p.tie??'#83bd2e',K,1.45)
     P('M-7 62 L0 57 L7 62 L3 70 L-3 70Z',p.tie??'#83bd2e',K,1.35)
    }else if(outfit==='coat'){
     P('M-27 46 L0 110 L27 46Z','#faf4e6')
     poly([-8,51,8,51,4,67,10,92,0,109,-10,92,-4,67],'#b3473a')
     L([-26,51,-35,69,-26,71,-34,81,0,117,34,81,26,71,35,69,26,51])
     L([0,118,0,159])
    }else if(outfit==='scarf'){
     P('M-23 59 Q-17 106 -35 117 L-11 127 Q4 120 12 55Z','#d15e30')
     L([-27,112,-12,118],'#ffc966',4)
     P('M-33 46 Q0 36 33 46 L37 64 Q6 80 -37 64Z','#e97a3d')
     P('M-34 54 Q0 68 33 53',null,'#ffc165',3)
    }else P('M-28 51 Q0 84 28 51',null,'#12151dbb',3)
   })
   P('M-56 151 Q0 161 56 151 L59 181 L-58 181Z','#27283b')
   if(!p.paper)P(bod,grad(-56,0,56,0,'#12132852','#ffffff00','#14152430'),null)
   P('M-69 109 Q1 157 63 100 L61 187 L-61 187Z','#16152a24',null)
   O(0,38,47,26,'#190e1d44',null);g.restore()
  },p.tall)
  for(let [a,q] of [[armL,-1],[armR,1]])if(a&&grip?.q!==q&&p.frontArm!==(q>0?"R":"L"))hand(q*34*wide,74,...a)
  at(0,0,tilt,1,()=>{
   if(style==='bun'&&!p.rear){O(-43*facing,-47,24,22,hair);O(-38*facing,-37,20,10,'#eead48')}
   if(p.paper){O(0,0,60,59,skin,'#09060a',1.72);P('M-57 15 Q-21 74 42 39 C21 64 -43 72 -57 15Z','#77312237',null)}
   else if(p.cel)require('./cel.cjs').skin(d,p)
   else O(0,0,60,59,spot(10*rim,-6,89,skin,skin,'#b08065'))
   if(p.rear)return reverse.head(d,p)
   if(back){
    P('M-59 12 L-63 -21 L-55 -26 L-53 -41 L-34 -47 L-16 -60 L-2 -58 L10 -65 L29 -55 L41 -56 L56 -36 Q74 17 45 42 L32 39 L26 48 L12 46 L0 52 L-20 46 L-25 51 Q-54 37 -59 12Z',hair)
    P('M-54 -31 Q-13 -65 17 -51 M-46 -25 Q-33 -36 -19 -37',null,'#ffffff0f',2)
    return
   }
   if(!p.cel&&!p.pen&&!p.paper)P('M-58 8 C-42 46 4 60 53 24 C35 73 -48 72 -58 8Z','#6c372921',null)
   if(away||near){
    at(0,0,0,side,()=>{
     if(style==='curl') P('M-54 28 Q-75 22 -62 4 Q-79 -7 -61 -23 Q-66 -38 -46 -42 Q-41 -59 -25 -54 Q-18 -74 -1 -60 Q20 -77 31 -55 Q52 -58 52 -37 Q72 -27 58 -16 Q38 -20 26 -4 Q19 -7 3 7 L-16 20 Q-27 23 -34 32Z',hair)
     else P(style==='crop'?'M-43 43 L-61 38 L-56 24 L-64 23 L-60 7 L-66 -20 L-57 -25 L-55 -40 L-37 -46 L-21 -59 L-5 -57 L7 -66 L28 -55 L39 -57 L56 -36 L62 -16 L46 -20 L25 -3 L17 -3 L-5 16 L-15 17Z':'M-56 34 L-65 34 L-59 22 L-64 19 L-61 8 C-70 -72 32 -87 60 -22 Q39 -21 23 -6 Q10 12 -9 17Z',hair)
     P('M-48 -24 Q-29 -52 -2 -51 M-30 -47 L-12 -54',null,'#ffffff1f',2)
     if(away&&p.glasses){L([0,-8,53,2,59,5],'#332322',1.7);L([55,-3,55,8,59,8],'#332322',1.6)}
    },1)
   }
   at(0,0,0,p.swivel&&['part','crop'].includes(style)&&!p.paper?.cut?1:facing,()=>{
    if(!away&&!near){
    if(style==='bob'&&p.cel)require('./cel.cjs').bob(d,p)
    else if(style==='curl'){
     P('M-57 21 Q-72 15 -62 1 Q-77 -14 -62 -26 Q-68 -41 -47 -46 Q-45 -62 -25 -58 Q-16 -74 4 -62 Q23 -73 33 -56 Q55 -58 56 -40 Q71 -27 59 -14 L47 -25 Q37 -20 25 -31 Q13 -23 4 -31 Q-2 -21 -17 -26 Q-22 -14 -37 -18 Q-35 1 -48 4Z',hair)
    }else if(style==='bun'){
     P('M-60 24 Q-74 -18 -51 -43 Q-18 -80 28 -55 Q57 -45 62 -12 Q43 -23 31 -37 Q18 -19 1 -16 Q-26 -11 -44 -8 L-57 27Z',hair)
     P('M-50 -28 Q-31 -52 4 -51 M-44 -21 Q-33 -33 -17 -32',null,'#ffffff24',2)
    }else if(style==='crop'){
     P('M-60 13 L-66 -22 L-59 -25 L-56 -40 L-36 -46 L-21 -59 L-5 -57 L7 -66 L28 -55 L39 -57 L56 -36 L62 -16 L38 -27 L25 -23 L1 -34 L-12 -23 L-33 -22 L-49 -4Z',hair)
    }else{
     P('M-59 13 L-64 2 L-62 -18 Q-48 -64 0 -63 Q41 -65 60 -22 Q47 -20 34 -32 Q12 -23 -28 -21 L-49 -13Z',hair)
     P('M-32 -52 Q-15 -52 1 -36 M-19 -57 L-3 -47',null,'#ffffff28',2)
    }
    }
    if(style==='cap'||style==='helmet'){
     let hard=style==='helmet'
     P('M-63 -13 Q-55 -73 -2 -71 Q45 -72 60 -25 L60 -14 Q1 -34 -63 -6Z',hard?'#f3ab19':'#af3d29')
     P(hard?'M-64 -15 Q15 -34 73 -18 L75 -12 Q5 -22 -64 -5Z':'M-63 -26 Q5 -45 60 -29 L63 -14 Q7 -30 -63 -9Z',hard?'#ffc336':'#e5572d')
     if(hard)P('M-14 -31 L-10 -72 L5 -72 L11 -31 M-36 -29 Q-35 -51 -25 -61 M27 -58 Q37 -52 38 -30',null,'#99631a',2)
     else for(let i=-48;i<54;i+=12)L([i,-31+.0019*i*i,i+1,-22+.0019*i*i],'#8e3326',1.4)
    }
   },1)
   wardrobe.hat(d,p)
   if(rim){
    at(0,0,0,Math.sign(rim),()=>fade(abs(rim),()=>{
     P('M26 -50 C70 -28 66 57 -5 57 Q53 38 55 2 Q57 -26 26 -50Z','#ffeb9ecc',null)
     glow(39,13,84,'#ffec8f64')
    }),1)
   }
   if(p.sideLight){
    const {strength=.5,edge=4,angle=0,side=-1}=p.sideLight
    at(0,0,angle,side<0?1:-1,()=>fade(strength,()=>{
     // Off-axis desk light. A broader penumbra on the cheek than in the hair.
     g.save()
     g.beginPath();g.ellipse(0,0,59,58,0,0,PI*2);g.clip()
     const l=grad(edge-21,0,edge+24,0,'#ffd88722','#33152836','#16122d94','#100c21c9')
     R(-68,-65,136,130,l,null)
     glow(-40,2,63,'#ffe29268')
     g.restore()
    }),1)
   }
   if(away)return
   if(near)return wardrobe.near(d,p,side)
   const by=down*3,sh=mouth==='shock'
   for(let i=0;i<2;i++){
    let far=(i===1)===(side===1),k=far?1-u*u*.63:1
    if((u>.955||arc>=1)&&far)continue
    if(far)k*=1-arc
    at(eyes[i],by,0,k,()=>eye(d,p,i,u,side),1)
   }
   rig?.draw(d)
   if(p.moustache)wardrobe.whiskers(d,p,cx,23+by*.55)
   at(cx,23+by*.55,0,1-u*.32,()=>{
    if(mouth==='laugh'||mouth==='talk'){P('M-12 -4 L12 -4 Q9 13 0 12 Q-9 12 -12 -4Z','#511921');P('M-7 7 Q0 0 7 7 Q0 15 -7 7Z','#f4786e',null);L([-9,-2,9,-2],W,3)}
    else if(mouth==='grin')P('M-10 -3 L9 -3 Q6 9 -3 5 Q-9 4 -10 -3Z',W,K,1.5)
    else if(mouth==='hmm')P('M-9 2 Q-2 -3 2 1 L9 1',null,K,2)
    else if(sh||mouth==='o')O(0,1,sh?5.5:4,sh?8:5,'#541d24')
    else if(mouth==='sip')O(0,0,2,1,K)
    else if(mouth==='flat')L([-7,0,7,0],K,2.3)
    else P('M-9 0 Q0 7 9 -1',null,K,2.2)
   },1)
  })
  if(p.frontArm&&!p.afterProps)forearm(d,p,grip)
  if(grip){
   const {q,tx,ty,bend,k}=grip
   hand(q*34*wide,74,tx,ty,bend)
   O(tx,ty,2+k*.8,2+k*.8,K,null)
  }
 })
}
function forearm(d,p,grip){
 const {hand,O,L,at}=d,{tilt=0,down=0,turn=0,wide=1,armR,armL}=p,cx=turn*46
  if(p.frontArm){
   const q=p.frontArm==="R"?1:-1,a=q===1?armR:armL
   if(a&&grip?.q!==q){
    const b=p.hush??0
    if(!Number.isFinite(b)||b<0||b>1)throw Error('Use hush 0–1')
    if(!b){hand(q*34*wide,74,...a);O(a[0],a[1],3,3,K,null)}
    else{
     // The fingertip follows the turned mouth while the elbow folds.
     const ang=q*(1-b)*1.62,px=cx*cos(tilt)-(23+down*1.65)*sin(tilt),py=cx*sin(tilt)+(23+down*1.65)*cos(tilt)
     const wx=a[0]*(1-b)+b*(px+q*1.7),wy=a[1]*(1-b)+b*(py+13)
     hand(q*34*wide,74,wx,wy,(a[2]??18)*(1-b)+q*b*28,0,a[4]??3.4)
     at(wx,wy,ang,1,()=>{O(0,0,3,3,K,null);L([0,0,0,-10-6*b],K,3.2);L([q*5,-5,0,0,-q*5,-4],K,2.7)})
    }
   }
  }
}
module.exports={actor,forearm}
