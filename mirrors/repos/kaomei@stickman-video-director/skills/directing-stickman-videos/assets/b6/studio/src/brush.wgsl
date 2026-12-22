struct Camera{eye:vec4f,fw:vec4f,rt:vec4f,up:vec4f,center:vec4f,light:vec4f,lr:vec4f,lu:vec4f,ctl:vec4f}
@group(0) @binding(0) var<uniform> a:Camera;
@group(0) @binding(1) var atlas:texture_2d_array<f32>;
@group(0) @binding(2) var smp:sampler;
@group(0) @binding(3) var suntex:texture_depth_2d;
@group(0) @binding(4) var depthtest:sampler_comparison;
struct Vertex{@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:u32,@location(3) k:i32,@location(4) uv:vec2f}
struct Pixel{@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) @interpolate(flat) k:i32,@location(4) uv:vec2f,@location(5) @interpolate(flat) piece:u32}
struct Color{@location(0) rgb:vec4f,@location(1) ink:vec4f}
fn rgb(c:u32)->vec3f{return vec3f(vec3u((c>>16u)&255u,(c>>8u)&255u,c&255u))/255.;}
fn solar(pos:vec3f)->vec3f{let p=pos-a.center.xyz;return vec3f(dot(p,a.lr.xyz),dot(p,a.lu.xyz),.5-dot(p,a.light.xyz)*select(.018,.006,a.ctl.y>0.));}
fn project(b:Vertex,light:bool)->Pixel{
 let d=b.p-a.eye.xyz; let z=dot(d,a.fw.xyz);
 var pos=vec4f(dot(d,a.rt.xyz)*a.rt.w,dot(d,a.up.xyz)*a.up.w,z*1.00014-.034,z);
 if(a.ctl.y==0. && a.eye.w>=11. && a.eye.w<12.64){pos.y-=.167*(1.-smoothstep(11.58,12.64,a.eye.w))*z;}
 if(light){pos=vec4f(solar(b.p),1.);}
 return Pixel(pos,b.p,b.n,rgb(b.c),b.k,b.uv,b.c>>24u);
}
@vertex fn sun(b:Vertex)->Pixel{return project(b,true);}
@vertex fn camera(b:Vertex)->Pixel{return project(b,false);}
@fragment fn shadow(f:Pixel){
 if(a.ctl.y==2.&&a.eye.w>=17.817&&f.p.z>3.872){discard;}
 if(f.k==84&&f.p.z>8.){discard;}
 if(f.k==93||f.k>=200||f.k==25||f.k==98||f.k==39||f.k==38){discard;}
 if(f.k>=100&&textureSampleLevel(atlas,smp,f.uv,f.k-100,0.).a<.48){discard;}
}
const taps=array<vec2f,12>(vec2f(.07,.09),vec2f(.49,.13),vec2f(.36,.54),vec2f(-.03,.61),vec2f(-.42,.33),vec2f(-.39,-.13),vec2f(-.24,-.71),vec2f(.3,-.48),vec2f(.89,-.46),vec2f(.88,.39),vec2f(-.83,.49),vec2f(-.84,-.43));
fn h21(p:vec2f)->f32{var b=fract(p.xyx*vec3f(.1031,.1030,.0973));b+=vec3f(dot(b,b.yzx+33.33));return fract((b.x+b.y)*b.z);}
fn noise(p:vec2f)->f32{let i=floor(p);var v=fract(p);v=v*v*(3.-2.*v);return mix(mix(h21(i),h21(i+vec2f(1,0)),v.x),mix(h21(i+vec2f(0,1)),h21(i+1.),v.x),v.y);}
fn cloud(p:vec2f)->f32{return .56*noise(p)+.27*noise(2.3*p)+.12*noise(5.*p)+.05*noise(10.*p);}
fn stripe(x:f32,w:f32,s:f32)->f32{return 1.-smoothstep(max(.0,w-s),w+s,abs(x));}
fn stroke(p:vec2f,l:vec2f,r:vec2f,b:f32,s:f32)->f32{
 let ab=r-l;let u=clamp(dot(p-l,ab)/dot(ab,ab),0.,1.);return stripe(length(p-l-u*ab),b*(.45+.55*sin(3.14159*u)),s);
}
// Long-grain timber. Each strip owns a separate length, crotch figure,
// end joints and paired tacks. All marks are fixed in workshop space.
fn cutLight(p:vec3f)->f32{
 let q=p.xy+p.z*vec2f(.520,-.57);
 let pen=cloud(q*vec2f(.75,.53))-.5;
 let v=q.x-.71*q.y+.127*pen;
 let crossbar=q.y+.364*q.x-.064*pen;
 let outer=smoothstep(-4.84,-4.48,v)*(1.-smoothstep(9.53,9.86,v));
 let stripe1=stripe(v+1.33,.223,.117)+stripe(v-8.08,.224,.148);
 let lintel=stripe(crossbar-4.22,.169,.151);
 return outer*(1.-max(stripe1,lintel));
}
fn bench(p:vec3f,occ:f32,size:f32,t:f32)->vec3f{
 let q=p.xy;
 let aa=clamp(.36*size,.0016,.074);
 let wash=cloud(q*vec2f(1.41,.958))-.5;
 let plank=q.x+.68;
 let board=(plank+.021*wash+.192*sin(1.331*plank)+.085*sin(1.997*plank))/1.815;
 let idx=floor(board);
 let x=(fract(board)-.5)*1.815;
 let cut=h21(vec2f(idx,91.27));
 let span=8.46+2.77*cut;
 let yy=(q.y+.021*wash)/span+h21(vec2f(17.198,idx));
 let id=vec2f(idx,floor(yy));
 let y=(fract(yy)-.5)*span;
 let seed=h21(id+41.);
 let spot=vec2f(x-(h21(id+38.)-.5)*1.064,y-(h21(id+24.)-.5)*.618*span);
 let eye=length(spot*vec2f(1.,.584));
 let swell=exp(-11.4*eye*eye);
 let s=x+.031*sin(.98*y+3.*seed)+.032*wash+.481*spot.x*swell;
 let grain=vec2f(s+47.*cut,y+.051*wash);
 let wide=cloud(grain*vec2f(4.412,.279))-.5;
 let dry=noise(grain*vec2f(19.634,.996))-.5;
 let line=noise(grain*vec2f(48.666,1.371))-.5;
 let hand=(1.-smoothstep(.024,.076,size));
 let cutmark=abs(s+.258*sin(.349*y+14.*seed)+.031*wide+.011*dry);
 let abrasion=smoothstep(.268,.464,dry+.061*wash)*(.39+.61*hand);
 let scratch=stripe(cutmark-.398,.009,.012+aa)*smoothstep(.481,.73,seed+wide)*hand;
 let stain=(.112*wide+.075*wash+.081*dry+.049*line*hand+.056*abrasion-.083*scratch);
 let curls=(stripe(eye-.174,.009,aa)+.684*stripe(eye-.218,.008,aa))*(.72+.71*dry);
 let knot=(1.-smoothstep(.062,.117,eye+.017*dry)+.334*curls)*smoothstep(.404,.743,seed);
 let edgeX=.9075-abs(x); let edgeY=.5*span-abs(y);
 let gap=min(edgeX,edgeY);
 let nick=noise(q*vec2f(26.24,10.473));
 let joint=stripe(gap,.013+.015*nick,aa);
 let bevel=1.-smoothstep(.011,.153+.048*wide,gap);
 let lip=stripe(edgeX-.052,.018,aa)*step(x,0.)+stripe(edgeY-.056,.014,aa)*step(0.,y);
 let tack=vec2f(abs(x)-.544,edgeY-.153);
 let nail=stripe(length(tack),.036,aa);
 let metal=stripe(length(tack-vec2f(.011,-.017)),.013,aa);
 let split=smoothstep(.801,.921,noise(grain*vec2f(33.2,1.57)))*smoothstep(.21,.76,wide+.31);
 let splinter=smoothstep(.674,.861,noise(grain*vec2f(29.719,.718))+.16*wash);
 let faint=1.-smoothstep(.012,.047,abs(fract(5.613*s+.066*dry)-.5));
 let worn=(.293+.152*nick)*joint+.107*bevel+.197*knot+.521*nail+.152*split*hand+.081*splinter+.046*faint*hand;
 let nicked=(.083*lip+.218*metal)*(.766+.31*nick);
 // Uneven ochre drag on long boards. Vary the pressure.
 let sweep=noise(vec2f(s*.96+y*.09+seed*16.,y*.473));
 let paint=smoothstep(.523,.654,sweep+.146*wide+.084*dry);
 let tone=.739*stain+.085*(seed-.5)+.046*(cut-.5)+.047*(paint-.45);
 let sun=rgb(0xe8b78au)+vec3f(tone*.921,tone,tone*.951);
 let shade=rgb(0x9e8191u)+vec3f(tone*.697);
 let light=clamp(.803*occ+.197*smoothstep(.319,.531,occ+wash*.154),0.,1.);
 var wood=mix(shade,sun,light);
 // A window casts raking light across the boards. Preserve the shadow
 // silhouettes of both boots, all four hooves and the carriage.
 
 
 let corner=smoothstep(4.7,10.5,length((q-vec2f(3.,-.6))*vec2f(.77,.943)));
 let window=cutLight(p);
 wood=mix(wood*vec3f(.655,.696,.871)+vec3f(.043,.017,.059),wood*vec3f(1.,.985,.934)+vec3f(.058,.052,.033)*light,window);
 wood*=1.-.162*corner;
 wood+=vec3f(.038*wide+.042*wash);
 if(t>=20.46){
   let pool=1.-smoothstep(2.2,8.95,length((q-vec2f(3.46,-.532))*vec2f(.927,1.22))+.33*wash);
   let moon=mix(rgb(0x42395au),rgb(0x77688bu),light);
   let lamp=mix(rgb(0x6d556au),rgb(0xc28865u),light);
   wood=mix(moon,lamp,.813*pool)+vec3f(.885,.749,.853)*tone;
   wood+=vec3f(.191,.084,.033)*exp(-.082*dot(q-vec2f(-4.,3.6),q-vec2f(-4.,3.6)));
 }
 return mix(wood,rgb(0x2f1820u),saturate(worn)) + vec3f(1.,.968,.863)*nicked;
}
@fragment fn paint(f:Pixel)->Color{
 let p=f.p; let d=normalize(p-a.eye.xyz);var n=normalize(f.n);if(dot(n,d)>0.){n=-n;}
 let m=max(0.,dot(n,a.light.xyz));let t=a.eye.w;let k=f.k;let story=a.ctl.y;
 let z=dot(p-a.eye.xyz,a.fw.xyz);var c=f.c;let uv=f.uv;let piece=f32(f.piece);
 let dx=dpdx(uv);let dy=dpdy(uv);let spread=max(length(abs(dx)+abs(dy)),.0004);
 let size=length(fwidth(p));let close=1.-smoothstep(.018,.047,spread);
 if(k>=100){
   let pt=p.xz;var shift=vec2f(0.);
   if(k>=200){
      let drift=cloud(pt*vec2f(1.86,1.48))-.5;
      let fibre=noise(pt*vec2f(8.,17.))-.5;
      shift=vec2f(drift+fibre*.32,noise(pt*4.3)-.5+fibre*.24)*.0023;
   }
   if(k<200){
      let grain=vec2f(noise(uv*vec2f(28.,14.)+piece),noise(uv*vec2f(19.,27.)+19.))-.5;
      shift=grain*.0034*close;
   }
   let pic=textureSampleGrad(atlas,smp,uv+shift,k%100,dx,dy);
   if(pic.a<.49){discard;} c=pic.rgb;
   if(k>=200){
     let night=t>=20.46;
     if(p.y>15.95&&p.y<16.05&&abs(p.x-2.784)<8.98){discard;}
     if(p.y>8.61&&p.y<8.64&&abs(p.x-3.37)<3.42){discard;}
     let wet=cloud(pt*vec2f(1.58,1.95))-.5;
     let strokeAxis=vec2f(pt.x+.64*pt.y,pt.y-.317*pt.x+.32*wet);
     let scuff=noise(strokeAxis*vec2f(3.,17.));
     let tooth=noise(strokeAxis*vec2f(19.,63.))-.5;
     let flake=smoothstep(.61,.79,scuff+tooth*.19+.47*wet);
     let pigment=dot(c,vec3f(.245,.639,.116));
     let amber=mix(vec3f(.071,.062,.041),vec3f(.046,.056,.108),smoothstep(.12,.44,c.b-c.r));
     let roof=1.-smoothstep(18.,43.,p.y);
     let ink=vec3f(.068,.086,.132);
     let cloudshadow=noise(pt*vec2f(.242,.37)+vec2f(-.041*t,0.));
     let shade=.73*roof*(1.-smoothstep(.21,.52,cloudshadow+wet*.23));
     let gouache=vec3f(.089*wet+.039*tooth+.041*(scuff-.48))+amber*.63*flake;
     let leaf=smoothstep(.073,.151,c.g-c.r)*smoothstep(.089,.22,c.g-c.b);
     let green=rgb(0x43704eu)+vec3f(.111,.071,.009)*smoothstep(.4,.54,scuff+.47*wet);
     let canopyLight=cloud(pt*vec2f(1.17,1.43)+vec2f(.317*wet,.337*scuff));
     let shadeLeaf=smoothstep(.465,.535,canopyLight+.086*tooth+.139*wet);
     let greenLight=mix(rgb(0x275a4fu),rgb(0x95b441u),shadeLeaf);
     c=mix(c,mix(green,greenLight,.63),.55*leaf);
     if(p.y>35. && !night){c=mix(c,rgb(0x83c447u)+.105*wet,.37*leaf);}
     let stone=smoothstep(.22,.54,pigment)*roof;
     let raking=smoothstep(.354,.506,cloud(pt*vec2f(.893,.48)+.233*wet)+.087*scuff);
     c*=mix(vec3f(.762,.789,.901),vec3f(1.059,1.027,.987),raking)*stone+vec3f(1.-stone);
     c+=gouache*(.56+.44*roof)*(.56+.585*pigment)-ink*shade;
     if(!night && p.y>53.){
       let v=pt*vec2f(.112,.251)+vec2f(-.041*t,0.);
       let blue=smoothstep(.04,.237,c.b-c.r);
       let azur=mix(rgb(0xc8e8ffu),rgb(0x659eebu),smoothstep(5.,26.,p.z));
       // A broken wash below the cumulus, behind the roofline.
       let mist=cloud(v*vec2f(1.074,3.085)+vec2f(.087*wet,.032*scuff));
       let rareCloud=smoothstep(.571,.676,mist+.089*wet+.013*tooth);
       let sun=smoothstep(.661,.739,mist-.123*wet);
       let veil=mix(rgb(0xb3d8f4u),rgb(0xfffbf2u),sun);
       let aero=mix(azur,veil,rareCloud*(.21+.29*sun));
       
       let tint=cloud(v)*.039-.016;
       c=mix(c,aero+tint+gouache*.26,.814*blue);
       // Low banks of cream cloud, brushed soft at the foot. Keep the
       // upper dome clear behind the silhouette as the camera rises.
       let arc=vec2f(pt.x-.41*t,pt.y-8.36);
       let farBlue=mix(rgb(0xd7ebfeu),rgb(0x80c0f9u),smoothstep(-1.,13.,arc.y));
       let evening=mix(farBlue,rgb(0x5790e8u),smoothstep(11.,40.,arc.y));
       let curl=cloud(arc*vec2f(.287,.173))-.5;
       let rim=cloud(arc*vec2f(.672,.754)+curl*.235)-.5;
       let swell=vec2f(arc.x+.312*curl,arc.y+.234*rim);
       let cirrus=cloud(arc*vec2f(.154,.644)+.087*curl);
       let paperBlue=evening+.026*curl+.016*tooth+vec3f(.038,.032,.014)*smoothstep(.515,.686,cirrus+.092*rim);
       let sundust=smoothstep(.207,.362,cirrus+.13*rim)*(1.-smoothstep(3.2,8.3,arc.y+2.57*curl+.51*rim));
       c=mix(paperBlue,rgb(0xffeecau),.54*sundust);
       // Small groups with individually painted crowns; leave a gap
       // of bare blue above the actors and break the low flat edges.
       for(var group=0;group<4;group++){
         var seat=vec2f(-7.82,7.01);var scale=vec2f(.578,.549);
         if(group==1){seat=vec2f(8.6,7.12);scale=vec2f(.94,.729);}
         if(group==2){seat=vec2f(-1.41,15.11);scale=vec2f(.757,.557);}
         if(group==3){seat=vec2f(18.83,11.74);scale=vec2f(.54,.529);}
         let u=(swell-seat)*scale+vec2f(.25*rim,.34*curl);
         let seed=f32(group);
         let top1=length((u-vec2f(-1.02,1.39+.357*sin(seed*2.3)))*vec2f(.739,.721));
         let top2=length((u-vec2f(1.64,.929+.485*cos(seed*2.3)))*vec2f(.904,.78));
         let top3=length((u-vec2f(-2.76,.461))*vec2f(.843,1.165));
         let top4=length((u-vec2f(3.01,.428))*vec2f(.769,1.26));
         let belly=length((u-vec2f(.134,.433))*vec2f(.223,1.32));
         let bank=min(belly,min(min(top1,top2),min(top3,top4)))+.289*rim+.196*curl+.056*tooth;
         let opacity=(1.-smoothstep(.791,1.194,bank))*smoothstep(-.582,.428,u.y+.269*rim);
         let lightness=smoothstep(-.2,1.08,u.y+.39*curl+.69*rim-.128*u.x);
         let white=mix(rgb(0xcad9f1u),rgb(0xfffdf5u),lightness);
         c=mix(c,white+.042*rim+.027*tooth,.957*opacity);
       }
     }
     let air=select(rgb(0xaec6d6u),rgb(0x665d98u),night);
     let paperAir=select(.114,.201,story==0. && !night && p.y<53.);
     c=mix(c,air,paperAir*smoothstep(7.,19.,p.y)+.055*roof);
     return Color(vec4f(c,z),vec4f(0));
   }
 }
 let sc=solar(p+n*.006);let xy=sc.xy*vec2f(.5,-.5)+.5;var occ=1.;
 if(all(abs(sc.xy)<vec2f(.999))){
  occ=0.;for(var j=0;j<12;j++){occ+=textureSampleCompareLevel(suntex,depthtest,xy+taps[j]*a.ctl.w,sc.z-select(.00014,.000078,story>0.));}occ*=.0833333;
 }
 if(k==5){
  var q=p.xy+p.z;if(story==1.){q=vec2f(p.x+p.y*.72,p.z+.133*p.y);}q.y+=(noise(q*vec2f(.45,2))-.5)*.24;
  c*=.879+.14*noise(q*vec2f(.7,34))+.065*noise(q*vec2f(.87,8));
 }
 let brush=uv+vec2f(.222,-.353)*piece;let paper=cloud(brush*vec2f(7,10))-.5;
 let hair=noise(vec2f(brush.x*28.+brush.y*6.,brush.y*101.))-.5;let jit=noise(brush*14.)-.5;
 var family=0.;var edge=0.;var ridge=0.;
 if(k==7||k==18){
  let raw=select(uv,p.xy,k==7);let q=raw+vec2f(.033,.049)*(cloud(raw*3.3)-.5);
  let grain=vec2f(q.x+.28*q.y,q.y+.061*sin(q.x*4.+q.y*1.2));
  let base=cloud(grain*vec2f(1.7,5.))-.5;let tooth=noise(grain*vec2f(9.,64.))-.5;let weave=noise(grain*vec2f(50.,23.))-.5;
  let dry=smoothstep(.61,.77,cloud(grain*vec2f(4.2,31.)))*smoothstep(.41,.72,noise(q*vec2f(.8,5.)));
  let dry2=smoothstep(.65,.82,noise(grain*vec2f(2.5,26.)+85.))*.76;
  if(k==7){
    c=mix(c,vec3f(.251,.456,.646),.62);
    let twill=sin(dot(p.xy,vec2f(87.,-126.))+2.4*base);
    let nap=(1.-smoothstep(.009,.034,size))*(.52*weave+tooth+.348*twill);
    c+=vec3f(.054,.071,.081)*nap;
    let track=p.x-.677*p.y+.15*base;
    let cover=cloud(p.xy*vec2f(.65,1.33)+vec2f(.092*t,0.));
    let shade=smoothstep(.173,.36,sin(.93*track+1.9*cover)-.45+1.39*(cover-.48));
    c*=mix(vec3f(1.072,1.048,1.02),vec3f(.743,.815,.946),shade);
   }else{
   family=2.;edge=.61+jit*.21;c=mix(c,vec3f(.157,.423,.47),.46);
   c+=vec3f(.068,.087,.072)*stripe(uv.y-.874,.014,spread)-vec3f(.036,.08,.092)*stripe(uv.y-.83,.012,spread)-.053*stripe(uv.y-1.214,.026,spread);
  }
  c+=vec3f(.077,.118,.125)*(1.43*base+(.38*tooth+.34*weave)*(1.-smoothstep(.011,.054,size))+.53*dry-.43*dry2);
 }
 var res=c*(mix(vec3f(.54,.38,.41),vec3f(.68,.739,.892),.5+.5*n.z)+vec3f(1.,.787,.54)*(.42*m+.11)*mix(occ,smoothstep(.35,.62,occ),.5));
 if(k==87){
   let slab=vec2f(.801*p.x-.596*p.y+1.37*(.596*p.x+.801*p.y),p.z);
   let sand=noise(slab*vec2f(153.,219.))-.5;
   let wash=cloud(slab*vec2f(6.3,10.)+.122*sand)-.49;
   let pooled=smoothstep(.51,.65,noise(slab*vec2f(14.,25.))+.38*wash);
   let lit=smoothstep(-.295,.38,-n.y)*(.65+.35*occ);
   res=c*mix(vec3f(.592,.637,.71),vec3f(1.023,1.028,1.052),lit);
   let stain=smoothstep(.45,.76,cloud(slab*vec2f(2.9,6.2))+.133*wash);
   res*=vec3f(.894,.899,.926)*(1.015+.108*wash+.035*sand-.024*pooled-.033*stain);
   let seam=min(uv,1.-uv);
   let fracture=noise(slab*vec2f(9.,11.));
   let nib=smoothstep(.65,.83,fracture+.11*wash);
   let jag=vec2f(wash,sand)*.012+.027*(fracture-.5)-.024*nib;
   
   let axis=seam+jag;
   let joint=min(axis.x,axis.y*.65);
   let coverage=1.-smoothstep(.004,.018+min(.038,spread*.147),joint);
   let abrasion=smoothstep(.54,.729,cloud(slab*vec2f(13.,23.))+.114*sand);
   let glint=(1.-smoothstep(.018,.047,abs(uv.y-.943+.032*wash)))*(.47+.36*sand);
   let chips=smoothstep(.59,.78,noise(slab*vec2f(65.,73.))+.118*wash);
   let shadow=smoothstep(.826,.96,uv.x-.06*wash);
   res=res*(1.021-.112*shadow-.096*abrasion-.075*chips)+vec3f(.103,.089,.046)*glint;
   let ledge=noise(vec2f(22.,11.)*slab+wash*.171);
   let underpaint=(1.-smoothstep(.025,.18,uv.y+.05*wash))*smoothstep(.345,.784,ledge+.095*sand);
   let hatch=smoothstep(.586,.779,noise(vec2f(24.*slab.x,102.*slab.y-23.*slab.x)+wash*.37));
   res*=1.-.145*underpaint-.048*hatch*(.52+abrasion);
   res*=mix(vec3f(1.025,1.036,1.003),vec3f(.878,.917,.949),smoothstep(.21,.64,n.x));
   let dark=mix(rgb(0x1e181au),rgb(0x453b32u),.19+.41*stain+.22*pooled);
   res=mix(res,dark,coverage*(.89-.55*smoothstep(9.,19.,z)));
   let overhang=smoothstep(2.86,4.814,p.z+.124*wash);
   let under=1.-smoothstep(.24,1.67,p.z+.186*wash);
   let bloom=cloud(vec2f(slab.x*.939+slab.y*.31,slab.y*1.291)+.187*wash);
   let tide=smoothstep(.448,.626,bloom+.225*wash+.077*sand);
   let clay=mix(vec3f(.093,.089,.116),vec3f(.017,.037,.064),tide);
   res*=1.-.126*overhang;
   res-=clay*under;
   res*=1.-.071*tide+.091*(bloom-.45);
   res=mix(res,res*vec3f(.952,.982,1.045)+vec3f(.029,.033,.031),smoothstep(.021,.309,n.x));
   // A broad wash follows each turn of the masonry. Mortar stays dry.
   let bank=cloud(vec2f(slab.x*.81+.31*p.z,p.z*.591)+.16*wash);
   let wet=smoothstep(.34,.57,bank+.067*(stain-.5));
   let turn=smoothstep(.18,.61,n.x);
   res*=vec3f(.978,.971,.967)*(.823+.193*turn+.061*(wet-.5));
   res+=vec3f(.047,.027,.008)*lit*(1.-under)+vec3f(.023,.008,-.018)*turn;
   family=2.;edge=.866;ridge=.449;
 }
 if(k==3||k==4||(k>=13&&k<=15)||k==20){
  let tooth=k>=13&&k<=15;let blue=tooth&&c.b>c.r;var face=smoothstep(.74,.84,n.z);
  let lit=smoothstep(.19,.31,m+.042*paper);let light=mix(smoothstep(.31,.61,occ),occ,.27);
  var coat=c;
  if(tooth){coat=select(mix(rgb(0xe99743u),rgb(0xf4ba5au),step(.94,c.r)),rgb(0x44c4bcu),blue);}
  if(k==3){coat=mix(c,rgb(0xedab46u),.176);}
  var shaded=mix(coat*vec3f(.63,.434,.46)+vec3f(.089,.038,.097),coat*.876,lit);
  var top=coat+vec3f(.061,.068,.084);
  if(blue||k==4){shaded=mix(coat*vec3f(.51,.555,.654)+vec3f(.052,.031,.052),coat*.852,lit);top=coat+vec3f(.103,.083,.032);}
  if(k==14){face=0.;} if(k==15){face=.33*lit;}
  res=mix(shaded,top,face);
  if(k==15){res=mix(res,select(rgb(0xffe18au),rgb(0xacffdcu),blue),lit*.82)*(.94+.062*step(.79,n.z));}
  if(k==13){
   let b=uv+.002*vec2f(jit,paper);let aa=max(.0017,spread*.49);let seed=h21(vec2f(piece,77.));
   let shine=stroke(b,vec2f(.317,-.118),vec2f(.482+seed*.085,-.122),.0134,aa)+stroke(b,vec2f(.595,-.123),vec2f(.63,-.118),.011,aa)+stroke(b,vec2f(-.171,-.071),vec2f(-.108,-.074),.009,aa);
   let press=stroke(b,vec2f(.58,-.066),vec2f(.579,.099),.009,aa);
   let fine=stroke(b,vec2f(.552,-.067),vec2f(.551,.092),.009,aa);
   let score=stroke(b,vec2f(.324,.128),vec2f(.56,.13),.005,aa);
   let diag=b.x+.42*b.y+select(0.,.237*(seed-.5),story==0.);
   res=mix(res,select(rgb(0xffedb0u),rgb(0xb0f6eeu),blue),.154*stripe(diag-.393,.039,aa)+.101*stripe(diag-.319,.009,aa));
   res=mix(res,rgb(0xfff5c8u),saturate(.91*shine+.53*fine)*close*select(1.,.55+.47*seed,story==0.));
   res=mix(res,select(rgb(0x87472bu),rgb(0x1c5368u),blue),saturate(.67*press+.47*score)*close);
   res+=vec3f(.039*(seed-.48));
   // Hand-inked highlights run down both rails, stopping at the mouth of the Y.
   if(t>=11.718&&t<13.576){
     let sweep=abs(p.y)*.546+p.x+5.6-5.42*smoothstep(11.753,13.542,t);
     let flash=(1.-smoothstep(.096,.573,abs(sweep)))*smoothstep(11.74,12.035,t)*(1.-smoothstep(13.216,13.56,t));
     res+=vec3f(.117,.149,.126)*flash+vec3f(.136,.132,.162)*flash*stripe(diag+.75*sweep-.187,.062,.018);
   }
  }
  if(f.piece==123u&&n.z>.92){
   let b=uv+vec2f(.002*paper,.004*jit);let aa=max(.0021,spread*.47);
   res=mix(res,rgb(0xfff8dcu),.81*(stroke(b,vec2f(2.41,-.085),vec2f(2.60,.098),.019,aa)+stroke(b,vec2f(2.46,-.114),vec2f(2.513,-.057),.008,aa)));
  }
  if(k==20){let b=uv.x+.368*uv.y+.025*paper;res=mix(res,rgb(0xffe9a2u),.3*stripe(b-1.91,.122,.02)+.31*stripe(b-2.134,.029,.008));res+=vec3f(.038*sin(b*2.1));}
  if(k==3&&f.piece==128u&&n.z>.5){res=mix(res,rgb(0xffdf86u),.44*stripe(uv.x+.36*uv.y-1.48,.107,.013));}
  res*=mix(vec3f(.694,.643,.741),vec3f(1.),light);
  if(story==0.){
    if(k==20 && n.z>.79){
      let glint=uv.x+.368*uv.y+.027*paper+.015*jit;
      let burn=smoothstep(.71,.91,glint+.077*paper)-smoothstep(1.39,1.5,glint);
      let honey=mix(rgb(0xf5a04bu),rgb(0xffdb7bu),smoothstep(1.04,2.31,glint));
      res=mix(res,honey*light,.221);
      res=mix(res,rgb(0xfff3b6u),light*(.17*burn+.251*stripe(glint-1.928,.124,.017)+.26*stripe(glint-2.137,.022,.008)));
    }
    res+=vec3f(.061*paper+.025*hair*close+.022*jit);
  }else{res+=vec3f(.103*paper+.042*hair*close+.036*jit);}
  family=1.;edge=.977+.28*jit;ridge=select(.24+.687*face,select(select(.98,.31,k==15),.09,k==14),tooth);
 }
 if(story==0. && k>=92 && k<=95){
  if(k==93 && dot(f.n,d)<0.){discard;}
  let bend=dot(n,vec3f(-.236,-.513,.81));
  let dry=cloud(vec2f(uv.x*6.,uv.y*3.)+piece*.147)-.52;
  let streaks=noise(vec2f(11.*uv.x+uv.y*4.,uv.y*32.))-.54;
  let stepLight=smoothstep(-.09,.03,bend+.157*dry);
  let warm=smoothstep(.756,.935,bend+.142*dry);
  let sunline=(1.-smoothstep(.18,.36,dot(-d,n)))*smoothstep(.06,.63,n.z);
  if(k==95){
    let tip=smoothstep(.757,.78,uv.x-.122*n.z+.015*dry);
    let star=1.-smoothstep(.316,.349,abs(uv.y-1.363+.073*sin(9.*uv.x))+.027*dry);
    c=mix(c,rgb(0xffebceu),star*smoothstep(-.101,-.058,uv.x));
    c=mix(c,rgb(0xffc891u),tip);
  }
  if(k==92 && piece>=190. && piece<=193.){
    let sock=uv.x-.794+.008*sin(uv.y+.025*piece)+.003*dry;
    let wool=select(rgb(0xd2af97u),rgb(0xffebcfu),piece==193.||piece==191.);
    c=mix(c,wool,smoothstep(-.001,.003,sock));
    c=mix(c,rgb(0x402635u),1.-smoothstep(.006,.01,abs(sock)));
  }
  if(k==92 && (piece==180.||piece==181.)){
    let fleck=cloud(uv*vec2f(12.3,5.5)+vec2f(1.8*dry,.4));
    let brushmark=smoothstep(.53,.68,fleck+.08*streaks);
    c=c+vec3f(.074,.058,.038)*brushmark;
  }
  let lights=mix(vec3f(.717,.624,.692),vec3f(1.,.965,.961),stepLight);
  res=c*lights*(.937+.063*occ)+vec3f(.059,.042,.026)*warm+vec3f(.162,.128,.076)*sunline;
  res+=vec3f(.094*dry+.035*streaks+.027*paper);
  if(k==92&&piece==187.){
    // Broken, tapered edge lights on the leather in its own material coordinates.
    let broad=noise(vec2f(uv.x*2.1,uv.y*7.4));
    let fleck=noise(vec2f(uv.x*3.9,uv.y*27.71));
    let stripeU=uv.x+.054*(broad-.5)+.026*(fleck-.5);
    let edgeLight=stripe(stripeU-.205,.057,.066)*smoothstep(.267,.604,broad+.207*fleck);
    let shade=.113*(1.-smoothstep(.11,.41,stripeU))+.38*smoothstep(.69,.978,stripeU);
    res=(1.-shade)*res+vec3f(.41,.37,.265)*edgeLight+.06*(broad-.541);
  }
  if(k==93||k==94){res=c+.027*dry;}
 }
 if(k==19){res=rgb(0xffdda1u)*(.757+.12*m+.123*occ);}
 if(k==27){res=c*(.82+.18*occ);edge=.84;family=1.;ridge=.92;}
 if(k==10||k==26){
  let shape=dot(n,vec3f(-.56,.45,.736));
  let fiber=select(sin(95.*(p.x+p.y)+8.*n.z),sin(uv.x*81.-uv.y*2.),k==26);
  let strands=smoothstep(.63,.85,fiber)*(1.-smoothstep(.01,.055,size));
  if(k==26){
   res=mix(rgb(0xac1f35u),rgb(0xf83a34u),smoothstep(-.25,-.11,shape+.072*fiber));
   res=mix(res,rgb(0xff8a5du),.71*smoothstep(.76,.86,shape));
   res+=vec3f(.069,.107,.079)*strands-.032*noise(uv*35.);family=3.;edge=.9+.15*paper;
  }else{res=c*(.784+.265*m)+.039*strands;}res*=.828+.172*occ;
 }
 if(k==25){res=c;family=4.;edge=.76;}
 if(k==1||k==2||k>=100){res=c*mix(vec3f(.807,.815,.938),vec3f(1.035,1.009,.961),.41+.59*occ);}
 if(k==11){res=c*1.16;}if(k==12){res=c;}if(k==9){res=c*(.84+.47*occ*m);}
 if(k>=80&&k<=82){
  let zone=vec2f(p.x+p.y*.649,p.z+p.y*.863);
  let swash=cloud(zone*vec2f(1.472,.971)+.102*jit)-.46;
  let strokes=noise(zone*vec2f(8.92,24.97))-.5;
  let bal=.86+.17*smoothstep(-.34,.28,n.z-.54*n.y+.26*swash)+.137*swash+.063*strokes;
  res=c*bal;
  if(k==80){let marks=cloud(p.xy*vec2f(3.55,.93)+swash*.095);
      res*=(.91+.069*smoothstep(-.1,.049,swash)+.073*marks);
      res+=vec3f(.034,.018,.012)*smoothstep(.691,.824,marks);
      let flare=2.51*(1.-smoothstep(20.5,33.,p.y));
      let lateral=p.x-(2.87+.244*sin(.26*p.y-.971)-.037*(p.y-14.));
      let u=lateral-clamp(lateral/(3.667+flare),-1.,1.)*flare;
      let d=abs(u+.087*cos(.41*p.y))-.196*swash;
      let dust=noise(vec2f(6.4*u,p.y*.859)+.26*swash);
      let cover=smoothstep(2.022,3.882,d+.27*dust+.38*cos(p.y*1.997+u));
      let light=vec3f(.142,.118,.034)*(dust-.45)+vec3f(.104,.073,.052)*smoothstep(.69,.74,marks);
      res=(res+light*.718)*mix(vec3f(1.05,1.,.922),vec3f(.612,.648,.759),.832*cover);
      // Hoof marks and blind shadows stop at the edge of the footpath.
      let sand=cloud(vec2f(p.x*6.31,p.y*7.824));
      let dusting=smoothstep(.697,.765,sand+.041*swash);
      res+=vec3f(.156,.139,.064)*dusting*(1.-cover);
      let curb=abs(u);
      let porch=smoothstep(3.17,3.91,curb+.107*sin(p.y*1.536)+.04*swash);
      let posts=smoothstep(.161,.267,abs(fract(p.y*.519+u*.114)-.5));
      res*=mix(vec3f(1.),vec3f(.839,.85,.886),porch*(.44+.56*posts));
      // Late afternoon. A broken strip of light falls between shop
      // roofs. The narrow stripe belongs to the telegraph crossbar.
      if(t<20.46 && p.y>6.05){
        let station=p.y-.519*lateral+.077*swash;
        let softGrain=noise(p.xy*vec2f(8.811,4.791));
        let leaves=cloud(vec2f(station*1.849,lateral*1.685)+.137*softGrain);
        let pen=station+.29*leaves+.181*swash;
        let lengthwise=smoothstep(6.1,8.11,p.y)*(1.-smoothstep(29.,34.,p.y));
        let ridge=1.-smoothstep(13.851,14.13,pen);
        let edgeShade=smoothstep(2.33,3.11,-lateral+1.34*ridge+.968*cos(.58*station));
        let tooth=1.-smoothstep(.22,.497,abs(fract(.056*station+.246)-.417));
        let tree=smoothstep(.331,.628,leaves+.127*softGrain);
        let dappling=edgeShade*(.227+.716*tree);
        let slats=(1.-smoothstep(.143,.239,abs(fract(pen*.663)-.5)))*smoothstep(1.34,4.,lateral)*tooth;
        let cable=abs(p.y-.29*lateral-.019*lateral*lateral+.061*swash-10.15);
        let wire=stripe(cable,.028,.094)+.41*stripe(cable-.241,.016,.066);
        let post=stripe(cable-.87,.059,.079)*smoothstep(2.179,2.65,lateral);
        let breakLight=(1.-smoothstep(.368,1.39,abs(pen-16.42)))*(.62+.355*leaves);
        let gold=(.259+.73*breakLight+.253*tree)*(1.-.797*cover);
        let roofShadow=min(1.,dappling+.35*slats+.381*wire+.52*post);
        res+=vec3f(.091,.057,.012)*gold*lengthwise;
        res*=mix(vec3f(1.),vec3f(.486,.527,.782),lengthwise*roofShadow);
      }
      if(p.y>6.08 && p.y<34.66 && abs(u)<3.64){
        // Paired grooves, soft shoulders and pebbles. The road bows out at
        // the market, but the two wheels stay 1.294 units apart.
        let centre=1.477*(1.+flare/3.667);
        let rut=abs(abs(lateral)-centre)-.647;
        let surface=noise(vec2f(p.x*19.6,p.y*18.3));
        let bend=.039*(dust-.54)+.017*(surface-.5);
        let tread=abs(rut+bend);
        let edge=smoothstep(5.8,7.9,p.y)*(1.-smoothstep(32.,34.5,p.y));
        let depth=(1.-smoothstep(.053,.124,tread))*(.516+.34*surface+.13*marks);
        let glint=(1.-smoothstep(.027,.071,abs(rut+.158+bend)))*(.28+.6*dust);
        let twin=1.-smoothstep(.022,.068,abs(tread-.172));
        let press=1.-smoothstep(.09,.268,tread);
        let seam=1.-smoothstep(.015,.057,abs(rut-.047+bend));
        let bed=mix(res,vec3f(.86,.598,.294),.263*(1.-cover));
        let skid=smoothstep(.35,.47,marks+.21*surface);
        let weight=.239*depth+.053*press+.116*twin*skid+.139*seam-.086*glint;
        let fleck=smoothstep(.745,.805,.53*surface+.47*sand);
        let grit=vec3f(.093,.081,.018)*dusting-vec3f(.155,.137,.108)*fleck;
        res=mix(res,bed*vec3f(1.-.91*weight,1.-1.23*weight,1.-1.18*weight)+grit,edge);
      }
      if(t<4.41 && p.y>7. && p.y<33.){
        for(var j=0;j<2;j++){
          let lane=f32(j)*2.-1.;
          let yc=select(24.17-2.36*t,21.45+2.93*t,j==1);
          // Two worn tracks, with dust left behind each wheel.
          let trail=lane*(yc-p.y)-.716;
          let spread=abs(abs(lateral-lane*1.477*(1.+flare/3.667))-.647);
          let silt=noise(vec2f(lateral*5.81+.38*t,p.y*2.19-.35*lane*t));
          let feather=1.-smoothstep(.018,.169+.15*max(0.,trail),spread+.153*(silt-.5));
          let airborne=smoothstep(.0,.418,trail)*(1.-smoothstep(.61,2.9,trail));
          res=mix(res,vec3f(1.,.899,.641),airborne*feather*(.15+.52*silt));
          let shadow=abs(vec2f(lateral-lane*1.477*(1.+flare/3.667)+.073,p.y-yc+.099))-vec2f(.652,1.157);
          res*=mix(vec3f(.616,.557,.621),vec3f(1.),smoothstep(-.082,.31,length(max(shadow,vec2f(0.)))+.072*swash));
        }
      }
   }
  if(k==80 && t<20.46 && p.y>6.1){
     let cent=p.x-(2.87+.244*sin(.26*p.y-.971)-.037*(p.y-14.));
     let dust=noise(p.xy*vec2f(1.26,.38));
     let centerline=1.-smoothstep(2.17,5.1,abs(cent)+.623*(dust-.5));
     res=mix(res,rgb(0xeebc73u),.186*centerline);
  }
  if(k==81){
    let skylight=smoothstep(.28,.63,occ+.142*swash);
    let sunWall=smoothstep(.29,.58,-.77*n.y-.63*n.x+.137*swash);
    let wash=mix(vec3f(.719,.75,.853),vec3f(1.166,1.068,.937),.556*skylight+.444*sunWall);
    res=res*wash+.018*paper;
    if(t<20.46){res=mix(res,vec3f(.894,.764,.576),.082*smoothstep(6.5,15.,p.y));}
    let u=select(p.y,p.x,abs(n.y)>.53);
    let inkdrag=noise(vec2f(u*.895,p.z*19.6))-.5;
    let uneven=noise(vec2f(u*.682,p.z*1.671));
    let kink=noise(vec2f(u*.35+swash*.031,p.z*1.13))-.5;
    let boards=fract(p.z*3.957+.073*swash+.049*inkdrag+.061*uneven+.28*kink);
    let enamel=smoothstep(.031,.177,c.b-c.r);
    res+=vec3f(.037,.059,.092)*enamel*smoothstep(.56,.69,uneven+.37*inkdrag);
    res*=.975+.063*uneven+.039*inkdrag;
    // Scraped clapboards. All dry strokes follow the wall, even under a pan.
    let wall=(1.-smoothstep(.13,.42,abs(n.z)))*smoothstep(7.5,11.,p.y);
    let tint=smoothstep(.047,.197,c.r-c.b);
    let drag=noise(vec2f(u*1.45+.13*swash,p.z*11.49+.072*paper));
    let seam=stripe(boards-.46,.028,.105)*(.48+.69*smoothstep(.204,.648,uneven+.386*inkdrag));
    let stroke=smoothstep(.578,.692,drag+.27*inkdrag);
    let sideLight=clamp(.25+.52*sunWall+.28*uneven,.1,1.);
    let cut=stripe(boards-.594,.019,.086);
    let pigment=mix(vec3f(.839,.966,1.129),vec3f(1.074,.963,.881),tint);
    res*=mix(vec3f(1.),pigment,wall*.568);
    res+=wall*(sideLight*(.106*cut+.057*stroke)+.058*(drag-.48));
    res-=(.079+.115*uneven)*seam*max(tint,wall*.787);
    let nail=vec2f(fract(.621*u+.152*floor(p.z*3.957))-.5,boards-.219);
    res-=wall*.228*stripe(length(nail*vec2f(7.,1.)),.039,.114);
    if(t<20.46){res=mix(res,vec3f(.825,.874,.991),.088*smoothstep(14.,27.,p.y));}
  }
  if(k==82){res*=1.-.274*stripe(fract(p.z*4.33+.069*swash)-.5,.046,.12);}
  let depth=smoothstep(9.,26.,p.y);
  edge=.059-.024*depth;ridge=.033-.017*depth;
 }
 if(k==84){
   let v=vec2f(p.x+.32*p.y,p.z-select(0.,7.933*smoothstep(.516,1.325,t),p.z>8.));
   let dragged=noise(v*vec2f(.883,8.17))-.5;
   let dry=noise(v*vec2f(3.92,36.37)+.14*dragged)-.5;
   let streak=smoothstep(.617,.737,noise(v*vec2f(.71,15.2))+.39*dry+.087*dragged);
   let shadow=1.-smoothstep(1.75,2.,p.z);
   res=c*(.92+.15*dragged+.09*dry+.116*n.z)+.038*streak;
   res*=vec3f(1.)-vec3f(.043,.014,.012)*shadow;
 }
 if(story==0. && k==11 && p.y>8. && p.y<32. && p.z>1.3){
   let side=abs(n.y)<.48;
   let u=select(p.x,p.y,side);
   let g=vec2f(u,p.z);
   let broad=cloud(g*vec2f(1.485,.681))-.5;
   let streak=noise(g*vec2f(9.,2.8))-.5;
   let fold=noise(g*vec2f(10.41,.514)+.117*broad);
   let curtain=smoothstep(.522,.647,fold+.182*broad);
   let room=smoothstep(.361,.747,noise(floor(g*.844)));
   let lamp=mix(rgb(0xc9674au),rgb(0xffdd8fu),smoothstep(-.276,.143,broad));
   res=mix(lamp,res,.442)+vec3f(.119,.131,.069)*streak;
   res*=mix(vec3f(1.),vec3f(.574,.431,.581),(.26+.52*room)*curtain);
 }
 if(k==83){
   let zone=p.xz*vec2f(.721,1.732);
   let shade=cloud(zone)+.124*noise(zone*vec2f(3.71,4.8));
   let field=smoothstep(.534,.571,shade+.043*paper);
   let dab=noise(zone*vec2f(4.25,15.89));
   let streak=noise(zone*vec2f(.57,11.76))-.45;
   let meadow=mix(rgb(0x218754u),rgb(0x92d245u),smoothstep(.34,.79,shade+.039*dab));
   let hillLight=smoothstep(.23,.64,noise(zone*vec2f(.46,.784)+.116*paper));
   let grass=mix(c,meadow,.624); res=grass*(.801+.084*field+.066*dab+.214*streak+.167*hillLight)+.019*paper;
   if(t>=20.46){res=mix(res,rgb(0x554973u),.53);}
   edge=.03;ridge=.02;
 }
 if(k==79){
  let branch=p.xz+vec2f(.296,-.321)*p.y;
  let scumble=cloud(branch*vec2f(2.418,3.105))-.493;
  let block=cloud(branch*vec2f(.635,.931))-.45;
  let pigment=.58*n.z-.28*n.x+.47*scumble+.29*block+.08*jit;
  let leaf=branch*vec2f(6.61,10.39)+vec2f(scumble,.742*block);
  let dab=fract(leaf)-.5;
  let tint=h21(floor(leaf)-19.);
  let fleck=(1.-smoothstep(.128,.303,length(vec2f(.72*dab.x,dab.y-.33*dab.x))))*smoothstep(.32,.88,tint);
  res=mix(rgb(0x286164u),c,.19+.75*smoothstep(-.194,.112,pigment));
  res=mix(res,rgb(0xd7d86au),.41*smoothstep(.238,.473,pigment)+.25*fleck);
  res+=vec3f(.173,.148,.061)*scumble+.031*jit;
  res*=.794+.206*occ;
  edge=.062;ridge=.049;
 }
 if(story==0.){
  if(t<20.46&&p.y>5.9){
    let density=smoothstep(7.4,35.,p.y);
    let cold=mix(vec3f(1.),vec3f(.949,.984,1.062),smoothstep(5.9,10.,p.y));
    let glass=smoothstep(.35,.76,c.b);
    let sky=mix(rgb(0x7a99e8u),rgb(0xb1d9ffu),glass);
    let air=smoothstep(5.9,13.,p.y);
    let wash=mix(res*cold,vec3f(dot(res,vec3f(.27,.594,.136))),.108*air);
    res=mix(wash,mix(sky,vec3f(.772,.844,.971),.586),(.026+.132*air+.163*density)*select(1.,.103,k==80||k==83));
  }
  if(t>8.39&&t<9.3&&family==1.){let b=(t-8.706)*14.8+p.y+.3*p.x;res=mix(res,vec3f(1.,.94,.74),.57*stripe(b,.184,.056)+.47*stripe(b+.37,.038,.025));}
  if(t>=20.46&&k!=11){
   var pool=1.-smoothstep(4.,11.9,length((p-vec3f(3.9,-1.,2.13))*vec3f(.92,1.37,.58)));
   var lampcolor=vec3f(1.021,.813,.658);if(k==1||k>=100){lampcolor=vec3f(1.,.947,.988);} if(k==10||k==26){lampcolor=vec3f(1.,.901,1.);} if(family==1.){lampcolor=vec3f(.963,.944,1.);pool=.19+.81*pool;} if(k>=100){pool=.63+.37*pool;}
   let lamp=vec3f(-4.58,5.16,5.318);res=res*mix(vec3f(.265,.327,.644),lampcolor,pool)+exp(-.131*dot(p-lamp,p-lamp))*vec3f(.483,.226,.116);
   if(k==80){res+=vec3f(.054,.05,.125); } if(k==79){res=res*vec3f(.98,.968,.88)+vec3f(.061,.071,.124);}
   if(k==7){res*=vec3f(1.,.987,1.24);}
   if((k==80||k==81||k==82)&&p.y>7.&&p.y<28.){
     // Match the bases of the eight actual lantern posts. Cool occlusion at the eaves.
     for(var i=0;i<2;i++){
       let side=f32(i)*2.-1.;
       let first=10.539+.57*side;
       let y=first+4.51*clamp(round((p.y-first)/4.51),0.,3.);
       let x=2.87+.244*sin(.26*y-.971)-.037*(y-14.)+side*(3.667+2.51*(1.-smoothstep(20.5,33.,y)));
       let z0=-.152+.117*(y-6.2)+.065*sin(.4*y)+.022*smoothstep(12.,20.,y)*(y-14.);
       let offset=p-vec3f(x,y,z0);
       let lampDist=length(offset.xy*vec2f(.617,.769)+vec2f(.24*side,.381))+.134*paper;
       let reflection=exp(-lampDist*lampDist*.637)*(1.-smoothstep(.127,.786,offset.z));
       let light=exp(-.894*length(offset-vec3f(0.,0.,2.537)));
       res+=(vec3f(.457,.219,.043)*reflection+vec3f(.874,.371,.054)*light)*(.85+.15*n.z);
     }
   }
   if(k==80 && p.y>6.1 && p.y<33.){
      // Twin headlights follow the bend of the same street as the wheels.
      let centre=30.152-1.418*(t-20.46);
      let ax=2.87+.244*sin(.26*centre-.971)-.037*(centre-14.)-1.477*(1.+2.51*(1.-smoothstep(20.5,33.,centre))/3.667);
      let r=vec2f(p.x-ax,centre-p.y);
      let f=clamp((centre-20.5)/12.5,0.,1.);
      let tilt=.244*.26*cos(.26*centre-.971)-.037+1.477*2.51*6.*f*(1.-f)/(3.667*12.5);
      let side=r.x+r.y*tilt;
      let u=r.y-1.061;
      let width=.278+.202*clamp(u,0.,5.);
      let q=vec2f((abs(side)-.561)/width,(u-1.217)*.47);
      let pool=exp(-dot(q,q))*smoothstep(-.104,.512,u);
      let shade=length(max(abs(r)-vec2f(.629,.968),vec2f(0.)));
      res*=.501+.499*smoothstep(.04,.356,shade);
      res+=vec3f(.997,.617,.252)*pool*(.893+.153*paper);
   }
   if(t>=23.84&&t<30.045){res+=vec3f(.104,.079,.125)*smoothstep(1.,6.,p.y)*(1.-smoothstep(3.,6.,p.z));if(k==1){res+=vec3f(.52,.31,.159)*pow(max(0.,1.-abs(dot(n,d))),2.);}}
  }
  res=mix(res,select(vec3f(.85,.846,1.),vec3f(.146,.153,.406),t>=20.46),smoothstep(8.,27.,z-a.fw.w)*.21);
 }else{res=outdoor(f,c,res,n,d,occ,z);}
 if(story==0.&&k==1){res=mix(res,rgb(0x231831u),.81);}
 if(story==0.&&k==84&&p.y>5.55&&p.y<6.15&&p.z<2.25){
   let patina=cloud(p.xz*vec2f(.57,7.16))-.5;
   res=mix(res,rgb(0x87aeb4u),select(.092,.234,t>=20.46))+.046*patina;
 }
 if(story==0.&&k==78&&n.z>.97){res=bench(p,occ,size,t);family=0.;ridge=0.;edge=0.;}
 if(story==0. && piece>=220. && piece<=226. && k==2){
   let shadow=select(0.,1.,t>=20.46);
   let ink=rgb(0x231a26u);
   let front=dot(-d,n);
   let x=dot(n,a.rt.xyz);let y=dot(n,a.up.xyz);
   let curl=.011*sin(17.*n.z-9.*n.y)+.013*cos(n.x*12.-n.z*7.);
   let angle=.348+.113*x-.096*y+curl;
   if(piece==220.){
     let rim=1.-smoothstep(.368,.782,front);
     let chin=smoothstep(-.68,.153,.77*x-.79*y);
     let tone=vec3f(1.012,.993,.977)-shadow*vec3f(.034,.028,-.024);
     let warm=vec3f(.063,.074,.042)+shadow*vec3f(.034,.042,.017);
     let bounce=smoothstep(.16,.76,.71*x-.83*y)*(1.-smoothstep(angle+.087,angle+.135,front));
     let fill=tone-warm*(rim*(.47+.38*chin))-.021*(1.-occ)+.014*paper-bounce*vec3f(.087,.108,.052);
     let bounceLight=(1.-smoothstep(.422,.643,front))*(1.-smoothstep(-.37,-.15,x-.284*y+.069*paper));
     res=mix(ink,fill+vec3f(.027,.009,-.095)*bounceLight*(1.-shadow),smoothstep(angle-.021,angle+.02,front));
   }
   if(piece==221.){
     let q=uv.x;let h=uv.y;
     let lick=sin(21.*h+q*1.756+1.43*sin(3.487*q+h)+.5*paper);
     let shadowlock=1.-smoothstep(-.14,.031,y-.56*x-.35+.27*paper);
     let dark=rgb(0x592f32u);let root=rgb(0x925038u);
     let width=.031+.017*sin(3.*q+.4)+.013*jit;
     let frizz=sin(q*7.92-8.*h+.3*sin(q*9.2))*.25+.09*paper;
     let g=h+.031*sin(4.*q+.61)+.013*sin(7.*q-.87)+.014*frizz;
     var lock=mix(root,dark,.68*shadowlock+.168*(1.-smoothstep(.25,.73,front)));
     let hatched=smoothstep(.65,1.,lick)*(.34+.66*smoothstep(.23,.67,front));
     lock+=vec3f(.151,.092,.054)*hatched+.048*paper+.023*hair;
     let light1=stripe(g-.192-.114*sin((q+.946)*2.38),width,.018)*stripe(q+.638,.396,.34);
     let light2=stripe(g-.197,.018,.014)*stripe(q+.821,.297,.25);
     let light3=stripe(g-.286,.034,.018)*stripe(q-.786,.172,.136);
     let slip=g-.513+.051*sin(4.*q+3.);
     let glint=stripe(slip,.009,.009)*stripe(q+.458,.44,.255)+stripe(slip-.042,.015,.011)*stripe(q+.261,.281,.204);
     lock+=vec3f(.244,.171,.142)*glint;
     lock-=vec3f(.192,.137,.096)*stripe(g-.144,.012,.009)*stripe(q+.417,.437,.389);
     let breakUp=smoothstep(-.84,.21,cos(q*41.+h*5.+.41*jit));
     lock+=vec3f(.39,.294,.19)*(.276+.724*breakUp)*(light1+.688*light2+.753*light3);
     let part=stripe(q-.329-.184*h,.041,.026)*(1.-smoothstep(.022,.355,h));
     lock*=vec3f(1.,.994,1.)-.63*part;
     let line=smoothstep(.019,.042,h-.012*paper)*smoothstep(.326+curl,.371+curl,front);
     res=mix(ink,lock,line);
   }
   if(piece==224.){
     let h=uv.x;
     var paint=select(rgb(0xffb73du),rgb(0xffdd98u),h<.148);
     paint=select(paint,rgb(0xc0c4d4u),h>.762);
     paint=select(paint,rgb(0xf16858u),h>.891);
     paint*=.839+.27*smoothstep(.542,.58,sin(uv.y));
     let stroke=min(abs(h-.762),min(abs(h-.818),abs(h-.891)));
     let graphite=front<.617||h<.057||h>.981||stroke<.014;
     res=select(paint,ink,graphite);
   }
   if(piece==226.){
     let q=uv.x;let h=uv.y;
     let l=abs(q);let aa=clamp(spread*.32,.003,.036);
     let chest=q+.083*(h-.5)+.022*sin(h*4.+4.*q);
     let u=abs(chest);
     let v=h-.456-.465*u;
     let pocket=abs(h-.377+.067*(u-.55));
     let hem=h-.134+.038*smoothstep(.022,.178,u);
     let cloth=cos(41.*q+112.*h+paper*.51)+cos(41.*q-112.*h-.53*paper);
     let pattern=(smoothstep(1.27,2.,cloth)-.62*smoothstep(1.24,2.,-cloth))*(1.-smoothstep(.041,.085,spread));
     var suit=mix(rgb(0x298a99u),rgb(0x75dbcbu),.69*front-.52*x);
     suit+=.064*pattern+.059*paper;
     suit=mix(suit,rgb(0x16424eu),stripe(v+.081,.009,.009)*smoothstep(.086,.218,u));
     suit=mix(suit,rgb(0x172938u),stripe(chest,.016,aa)+.64*stripe(pocket,.024,.009)*stripe(u-.494,.212,aa));
     suit=mix(suit,rgb(0xffe4b2u),stripe(hem-.044,.007,.005)*smoothstep(.111,.438,sin(49.*q)));
     let placket=smoothstep(-.004,.004,min(min(hem,-v),1.153-l));
     suit=mix(rgb(0x489296u),suit,placket);
     let blouse=vec3f(.998,.975,.922);
     suit=mix(suit,blouse,smoothstep(.0,.009,v));
     let lapel=min(abs(v),min(abs(hem),abs(l-1.153)));
     suit=mix(suit,ink,stripe(lapel,.014,.008));
     let knot=max(u-.202,abs(h-.633)-.019-u*.172);
     suit=mix(suit,ink,1.-smoothstep(.009,.021,knot));
     suit=mix(suit,rgb(0xb3252eu),1.-smoothstep(-.021,-.003,knot));
     suit=mix(suit,ink,stripe(length(vec2f(chest*.537,h-.633)),.037,.004));
     let button=length(vec2f(.39*(chest+.046),h-clamp(round((h-.211)/.098),0.,2.)*.098-.211));
     suit=mix(suit,ink,stripe(button,.031,.004));
     suit=mix(suit,rgb(0xffffa6u),stripe(button,.019,.004));
     let tapeSide=select(-1.,1.,q>0.);
     let measure=q-tapeSide*(.762+.055*sin(7.4*h+q)-.06*(1.-h));
     let end=select(.211,.61,q>0.);
     let ruler=max(.41*abs(measure)-.051,end-h);
     suit=mix(suit,ink,1.-smoothstep(.003,.013,ruler));
     let tick=fract((h-end)*18.69)-.5;
     let longest=smoothstep(.46,.63,cos((h-end)*39.145-1.));
     let lines=stripe(tick,.086,.078)*smoothstep(-.014,-.003,measure*tapeSide+.067*longest);
     let butter=mix(rgb(0xffe188u),ink,lines);
     suit=mix(suit,butter,1.-smoothstep(-.013,-.004,ruler));
     let roll=1.-smoothstep(.14,.216,h);
     let shade=.895+.113*smoothstep(.271,.68,front)+.093*smoothstep(-.13,.031,y-.67*x+.27*jit)-.156*roll;
     let stitch=1.-smoothstep(.003,.012,abs(h-.071+.006*sin(4.*q)));
     suit=mix(suit,rgb(0x372434u),stitch*.91);
     suit*=shade*(.866+.134*occ)*mix(vec3f(1.),vec3f(.991,.904,.986),shadow);
     let edgeAngle=.46-.138*y+.066*x+.038*sin(q*2.31+15.69*h);
     res=mix(ink,suit,smoothstep(edgeAngle-.028,edgeAngle+.029,front));
   }
   if(t>=20.46){
     let rim=smoothstep(.551,.881,x+.107*paper);
     res*=mix(vec3f(.921,.906,1.021),vec3f(.797,.834,1.035),rim);
     res+=vec3f(.103,.057,.021)*smoothstep(.582,.941,-x+.069*paper)*smoothstep(.21,.51,front);
   }
 }
 // The whites are painted with the same gouache as the paper heads.
 if(f.piece==188u){
   let tone=select(vec3f(1.012,.992,.992),vec3f(.976,.971,1.018),story==2.||story==0.&&t>20.46);
   res=c*tone*(.972+.031*occ)+vec3f(.007,.005,.012)+.016*paper;
 }
 if(story==1.&&f.piece==176u){
   let glance=dot(n,-d);
   let shade=smoothstep(-.61,.53,.81*dot(n,a.rt.xyz)-.64*dot(n,a.up.xyz));
   let border=.168+.235*shade+.018*sin(n.z*26.+n.y*12.);
   let porcelain=rgb(0xfffcf6u)-vec3f(.058,.076,.037)*shade*(1.-smoothstep(.32,.69,glance))-.025*(1.-occ);
   res=mix(rgb(0x251b29u),porcelain,smoothstep(border-.033,border+.033,glance));
 }
 if(story==2.&&(f.piece==161u||f.piece==162u)){
   let angle=dot(n,-d);
   let facing=dot(n,normalize(vec3f(-.5,-.12,1.)));
   let brushX=dot(n,a.rt.xyz);let brushY=dot(n,a.up.xyz);
   let pressure=.109*brushX-.083*brushY+.031*sin(n.z*10.+n.y*4.)+.026*cos(n.x*12.-n.z*7.)+.026*brushY*brushX;
   let dark=1.-smoothstep(-.64,-.37,facing);
   let band=1.-smoothstep(.34,.49,angle);
   let tint=c*vec3f(.994,.994,1.002)*(.954+.056*occ);
   let fill=tint*(1.-.105*dark-.056*band)+vec3f(.016,.012,.067)*dark;
   let flash=max(vec3f(0.),res-c*.91)*.32;
   let contour=select(smoothstep(.241,.31,angle-pressure),smoothstep(.264,.312,angle-pressure),f.piece==161u);
   res=mix(rgb(0x281d28u),fill+.119*min(res,c)+flash-.097*c,contour);
 }
 if(f.piece==163u&&k>=100&&story>0.){
   let angle=dot(n,-d);
   // Pressure builds at the tucked waist, and lifts toward the lit shoulder.
   let tuck=smoothstep(.37,.712,uv.y)*(1.-smoothstep(.886,.991,uv.y));
   let thick=.351+.091*dot(n,a.rt.xyz)-.048*dot(n,a.up.xyz)+.095*tuck+.041*sin(uv.y*16.+uv.x*8.7)+.014*sin(uv.y*39.-uv.x*4.)+.033*(noise(uv*13.)-.5);
   let brim=1.-smoothstep(thick,thick+.067,angle);
   let panel=.756+.235*smoothstep(-.53,-.36,dot(n,a.light.xyz))+.09*smoothstep(.36,.59,dot(n,a.light.xyz));
   let shade=.938+.062*occ;
   let side=1.-smoothstep(.36,.51,angle);
   let wash=res*panel*vec3f(.971,.971,1.)*shade+vec3f(.046,.03,.047)*side+.032*paper
     -.058*close*side*smoothstep(.45,.995,sin(dot(uv,vec2f(203.,135.))+.7*paper));
   // Draw on the coat pattern before rolling it around the moving torso.
   // Fade the weave as it approaches the pixel footprint.
   let coord=vec2f(uv.x+.008*sin(uv.y*8.8+uv.x*4.1),uv.y+.014*sin(uv.x*9.6+uv.y*1.93));
   let weft=sin(dot(coord,vec2f(229.,-56.))+.364*paper);
   let warp=sin(dot(coord,vec2f(228.,71.))+.716*paper);
   let weight=1.-smoothstep(.016,.042,spread);
   let cloth=(smoothstep(.69,.997,weft)+.77*smoothstep(.558,.931,warp)-.29)*weight;
   let edgeInk=.166*side+.098*(1.-smoothstep(.062,.149,uv.y));
   let pig=wash-vec3f(.041,.045,.033)*cloth-vec3f(.345,.26,.22)*edgeInk;
   // Two curved compression creases at the waist and one tucked under the arm.
   let arm=abs(uv.x-.49);
   let hem=uv.y-.826+.134*sin(2.84*uv.x+.063)-.029*paper;
   let seam=min(abs(hem),abs(hem-.081+.19*arm));
   let turn=smoothstep(.07,.29,arm)*(1.-smoothstep(.421,.474,arm));
   let dip=1.-smoothstep(.001,.013+spread,seam);
   let roll=smoothstep(.008,.022,seam)*(1.-smoothstep(.024,.051,seam));
   let shoulder=(1.-smoothstep(.033,.154,abs(uv.y-.229+.42*arm)))*smoothstep(.04,.24,arm);
   let wrinkle=turn*(roll*.124-dip*.223)-.119*shoulder;
   let key=smoothstep(.09,.58,dot(n,a.light.xyz));
   let fabric=pig*(.943+.142*key+wrinkle)+vec3f(.043,.027,.002)*key+.018*paper;
   res=mix(fabric,rgb(0x251929u),brim);
   if(story==1.&&c.r>c.g+.22&&c.r>c.b+.07){
     let seamlight=smoothstep(.31,.74,angle)*(.86+.14*key);
     res+=vec3f(.156,.066,.105)*(1.-brim)*seamlight;
     res-=vec3f(.037,.024,.015)*cloth*(1.-brim);
   }
   if(story==1.&&c.b>c.r+.128&&c.b>c.g+.094){
      let denim=noise(uv*vec2f(137.,64.)+uv.y*45.);
      let dye=.038*paper+.039*(denim-.5);
      let fold=sin((uv.x+.027*sin(uv.y*8.))*48.+uv.y*4.);
      let pleat=smoothstep(.74,.99,fold)*smoothstep(.61,.955,uv.y);
      res+=(1.-brim)*vec3f(dye+.023-.077*pleat,dye+.077-.079*pleat,dye+.121-.044*pleat);
   }
 }
 // Low amber key from the reading lamp. A cool counterlight skims the wool.
 if(story==2.&&t>=17.817&&(f.piece==161u||f.piece==162u||f.piece==163u)){
   let rim=1.-smoothstep(.416,.708,dot(n,-d));
   let sky=smoothstep(.35,.832,n.x+.44*n.z+.09*paper);
   let warmth=smoothstep(.32,.733,-n.x-.31*n.z+.082*paper);
   let mask=smoothstep(.044,.152,max(res.r,max(res.g,res.b)));
   let glow=vec3f(.29,.112,.027)*warmth+vec3f(.076,.131,.264)*sky;
   res=mix(res,res*vec3f(1.044,.995,.971)+glow*(.123+.48*rim),mask);
 }
 // Night key and counterlight applied after the character's ink pass.
 if(story==2.&&t<17.817&&p.y< -16.&&p.y> -22.&&p.z>.072&&k!=40&&k!=98&&k!=11){
   let toKey=bowWick(t)-p;
   let lit=smoothstep(-.23,.58,dot(n,normalize(toKey))+.19*paper);
   let lamp=exp(-.733*length(toKey))*(.176+.824*lit);
   let direct=beaconPulse(p,t);
   let rim=smoothstep(.06,.419,dot(n,normalize(vec3f(0.,0.,10.)-p))+.13*paper);
   let contour=1.-smoothstep(.32,.71,dot(n,-d));
   let paperWhite=smoothstep(.118,.44,max(res.r,max(res.g,res.b)));
   let handInk=select(1.,.06,k==1);
   let flash=direct*(.176+.518*rim+.341*contour);
   let wash=vec3f(.824,.858,1.)+vec3f(.119,.091,.008)*smoothstep(-.71,.53,n.z-.32*n.x);
   let warmth=vec3f(.99,.517,.133)*lamp+vec3f(.63,.443,.124)*flash;
   res=mix(res,res*wash+warmth*(.35+.65*res)+vec3f(.012,.024,.065)*contour,handInk*paperWhite);
   // Keep the red channel and plank marks when the lamp crosses the deck.
   let peak=max(res.r,max(res.g,res.b));
   let headroom=max(0.,peak-.796);
   let limit=.796+headroom/(1.+4.63*headroom);
   let toned=res*min(1.,limit/max(peak,.001));
   let grazed=vec3f(.99,.96,.884)*(.91+.09*rim);
   let ivory=smoothstep(.67,.894,min(c.r,min(c.g,c.b)))*.65;
   res=mix(res,mix(toned,grazed,ivory),direct*.918);
   let unit=onDeck(p,t);
   if(k==5 && length(unit.xy-vec2f(3.716,-.216))<.155 && unit.z>.47){
     let board=unit.xy-vec2f(3.716,-.216);
     let grain=noise(vec2f(42.*board.y+1.31*board.x,unit.z*1.37));
     let streak=1.-smoothstep(.025,.082,abs(board.y-.03-.021*grain));
     let stripe=smoothstep(.22,.67,-n.x-.543*n.y+.11*grain);
     res+=vec3f(.412,.313,.118)*stripe*(.712+.377*grain)+vec3f(.192,.184,.112)*streak;
   }
   // The rig is the gobo. Warm transmitted light picks up the sails'
   // changing silhouette as the hull rolls, leaving the ink seams intact.
   if(k==5 && unit.z>-.01 && unit.z<.393 && n.z>.8){
     // Exposed boards bleach more toward the bow. The cockpit stays
     // cool in half-light, with the lighthouse pulse free to light it up.
     let weathering=smoothstep(-2.76,.1,unit.x+.14*unit.y+.071*paper);
     let cockpit=(1.-weathering)*(1.-direct*.93);
     res*=mix(vec3f(1.),vec3f(.566,.611,.689),cockpit);
     let transmit=(1.-occ)*(.89-.65*direct);
     let tint=noise(vec2f(unit.y*2.1,unit.x*.79));
     res+=transmit*(vec3f(.153,.125,.083)+.024*(tint-.5));
     res*=mix(vec3f(1.),vec3f(.815,.781,.834),smoothstep(.075,.682,-unit.y)*cockpit);
   }

 }
 if(story==0.){
  if(k==96 || k==97){
    let u=p.yz;
    let brush=cloud(u*vec2f(1.75,.58))-.5;
    let grain=noise(u*vec2f(18.7,2.85))-.5;
    let slope=u.y+.483*u.x+.126*brush-.46*(p.x+18.);
    let beam=smoothstep(2.44,2.74,slope)*(1.-smoothstep(9.27,9.57,slope));
    let light=beam*(1.-stripe(slope-7.887,.114,.082));
    let silk=c+vec3f(.139*brush+.046*grain+.025*paper);
    let shade=silk*vec3f(.578,.585,.701)+vec3f(.096,.07,.126);
    let day=silk*vec3f(1.15,1.135,1.014)+vec3f(.064,.069,.062);
    res=mix(shade,day,light);
    if(k==96){res=mix(res,silk*vec3f(.945,.976,.936),.32);}
    res=mix(res,vec3f(.667,.551,.617),.081);
    family=0.;edge=0.;ridge=0.;
  }
  if(k>=13&&k<=15){
    edge=.736+.26*jit+.168*paper;
    let shine=cloud(p.xy*vec2f(.672,.854))-.5;
    let lower=select(.0,.111,k==14||k==15);
    res+=vec3f(.042,.097,.126)*lower*6.1+vec3f(.111,.128,.113)*shine;
    if(t<20.46){res*=mix(vec3f(.763,.813,.923),vec3f(1.,1.021,.984),cutLight(p));}
  }
  if(t<20.46&&(k==3||k==20||k==4||k==26||k==10||(k==2&&piece<220.))){
    res*=mix(vec3f(.796,.833,.943),vec3f(1.,1.026,1.012),cutLight(p));
  }
  if(t<20.46 && (k==92||k==95)){
    let rim=(1.-smoothstep(.143,.326,dot(-d,n)+.041*paper))*smoothstep(.24,.58,m);
    res=mix(res,rgb(0xffdb82u),.584*rim);
  }
 }
 if(story==1.&&(k==9||k==91)){family=5.;}
 return Color(vec4f(res,z),vec4f(piece/255.,edge,ridge,family/5.));
}
@group(0) @binding(5) var colorbuf:texture_2d<f32>;
@group(0) @binding(6) var guide:texture_2d<f32>;
@group(0) @binding(7) var near:sampler;
@group(0) @binding(8) var outbuf:texture_storage_2d<rgba8unorm,write>;
fn sample(p:vec2f)->vec4f{return textureSampleLevel(colorbuf,smp,p,0.);}
fn tagAt(p:vec2f)->vec4f{return textureSampleLevel(guide,near,p,0.);}
@compute @workgroup_size(8,8)
fn finish(@builtin(global_invocation_id) id:vec3u){
 let dims=textureDimensions(outbuf);let ij=id.xy;if(any(ij>=dims)){return;}
 let w=f32(dims.x);let dv=1./vec2f(dims);let uv=(vec2f(ij)+.5)*dv;
 let C=sample(uv);let z=C.a;let focus=a.fw.w;var radius=clamp(abs(1.-focus/max(z,.04))*a.ctl.x,0.,.043);
 // Keep the shop windows legible through the first focus pull.
 if(a.ctl.y==0.&&a.eye.w<2.88&&z>focus){radius*=.44;}
 if(a.ctl.y==0.&&a.eye.w>=11.&&a.eye.w<14.75&&z>12.){
    radius*=mix(.418,1.,smoothstep(11.687,12.277,a.eye.w));
 }
 let tag=tagAt(uv);let band=round(tag.a*5.);let pix=max(.006,z/a.rt.w)*2./w;
 if(a.ctl.y==1.&&band==5.&&z<focus*.895){
    radius=max(radius,.00234*(1.-smoothstep(.45,.746,z/focus)));
 }
 var outline=0.;var occl=0.;var bloom=vec3f(0.);
 let classic=a.ctl.y==0.;let night=classic&&a.eye.w>=20.46;
 for(var i=0;i<12;i++){
  let top=sample(uv+dv*taps[i]*max(1.33,w*select(.00278,.00215,classic)));
  var weight=1.;
  if(a.ctl.y==1.){
    // The depth step on the path side of a blade must not outline every leaf.
    let leaf=tagAt(uv+dv*taps[i]*max(1.33,w*.00278)).a;
    weight=select(1.,.047,leaf>.93 || band==5.);
  }
  outline+=weight*smoothstep(pix*8.+.012,pix*21.+.049,abs(top.a-z));
  let b=f32(i)*2.4;let r=.019+.019*f32(i);
  let da=z-sample(uv+vec2f(cos(b),sin(b))*dv*(r/pix)).a;
  occl+=smoothstep(.012+r*.27,.04+r*.70,da)*(1.-smoothstep(.17,.78,da));
  bloom+=max(vec3f(0.),sample(uv+taps[i]*vec2f(.027,.0152)).rgb-.76);
 }
 // A distant sky box has no contact shadow. Above 60 m, the depth
 // quantization would instead look like concentric ripples in the sky.
 let localAO=occl*(1.-smoothstep(28.,56.,z));
 var base=C.rgb*(1.-select(select(.025,.013,band>0.),.006,classic&&band==1.)*localAO);
 let distance=select(1.,1.-smoothstep(focus+3.5,focus+21.5,z)*.765,classic);
 let fadeInk=select(distance,1.-smoothstep(13.,41.,z)*.876,a.ctl.y>0.);
  base=mix(base,vec3f(.108,.051,.118),fadeInk*select(select(.974,1.,classic),select(.18,.021,a.ctl.y==1.&&band==5.),band>0.)*min(.69,outline*.15)*(1.-smoothstep(.0007,.0065,radius)));
 if(radius*w>.93){
  var sum=vec3f(0);var wt=0.;
  for(var j=0;j<24;j++){let b=2.39996*f32(j);let u=uv+vec2f(cos(b),sin(b))*sqrt((f32(j)+.5)/24.)*radius*vec2f(1.,a.up.w/a.rt.w);
   let v=sample(u);let weight=select(1.,.033,z>focus&&v.a<z*.82);sum+=weight*v.rgb;wt+=weight;}
  base=mix(base,sum/wt,smoothstep(.93,3.6,radius*w));
 }
 if(band>0.&&band<5.&&radius<.020){
  var ink=0.;var fold=0.;let scale=select(select(select(.00595,.0046,band==4.),.00308,band==2.),.00436,band==3.);
  let width=max(.96,scale*w*tag.g*select(1.,.84,classic&&band==1.&&a.eye.w<4.41));
  for(var j=0;j<8;j++){
    let b=.78539816*f32(j)+.153;let g=tagAt(uv+vec2f(cos(b),sin(b))*dv*width);
    let other=step(.0017,abs(g.r-tag.r));ink+=other;
    if(tag.r<.43){fold+=(1.-other)*smoothstep(.266,.51,abs(g.b-tag.b));}
  }
  let pen=select(select(rgb(0x22273bu),rgb(0x711e33u),band==3.),rgb(0x39212au),band==1.);
  let amount=max(smoothstep(0.,2.9,ink)*.925,smoothstep(.12,2.18,fold)*.795);
  let softness=1.-select(smoothstep(.0021,.0138,radius),smoothstep(.0033,.0195,radius),band==3.);
  base=mix(base,pen,amount*softness*(1.-smoothstep(.006,.018,pix)*.64));
 }
 let xy=(uv-.5)*vec2f(.93,1.1);let beam=uv+vec2f(.47,-.25)*uv.y;
 var god=.65*pow(max(0.,sin(beam.x*10.+.28)),3.)+.28*pow(max(0.,sin(beam.x*28.+2.1)),5.);
 if(night){god=-.59+.14*god;}
 var c=base+bloom*select(.016,.0035,band>0.)+vec3f(1.,.805,.442)*(.078*god+.065)*(1.-uv.y)*a.center.w;
 if(night&&z<focus*1.38&&band==0.){
  c+=vec3f(.63,.35,.21)*(1.-smoothstep(.007,.025,radius))*smoothstep(.03,.34,sample(uv-vec2f(.003,.0015)).a-z)*.49;
 }
 let lampdir=vec3f(-4.58,5.16,5.318)-a.eye.xyz;let dl=dot(a.fw.xyz,lampdir);
 if(night&&dl>.1){
  let lampP=vec2f(dot(lampdir,a.rt.xyz)*a.rt.w,-dot(lampdir,a.up.xyz)*a.up.w)/dl*.5+.5;
  let falloff=length((lampP-uv)*vec2f(1.,select(1.7778,a.rt.w/a.up.w,a.up.w>a.rt.w)))*dl*2./a.rt.w;
  c+=exp(-.58*falloff)*smoothstep(-2.,.45,z-dl)*vec3f(.96,.438,.144);
 }
 c=(c-.465)*1.043+.456;c*=1.-select(.153,.195,classic)*dot(xy,xy);c-=max(c-.9,vec3f(0.))*select(.16,.34,classic);
 c+=vec3f(select(.017,.020,classic)*(h21(vec2f(ij))-.5));
 textureStore(outbuf,ij,vec4f(saturate(c),1.));
}
