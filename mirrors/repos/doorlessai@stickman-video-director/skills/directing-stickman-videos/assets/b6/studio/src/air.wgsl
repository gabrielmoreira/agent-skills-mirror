fn hullPivot(t:f32)->vec3f{return vec3f(.346+.177*sin(1.62*t),-19.,1.568+.073*sin(3.7*t));}
fn rollT(t:f32)->f32{return .041*sin(2.34*t+.461)+.012*sin(4.71*t);}
fn pitchT(t:f32)->f32{return .024*cos(3.7*t+.18)+.009*sin(1.74*t);}
fn bowWick(t:f32)->vec3f{
 let r=rollT(t);let p=pitchT(t);
 let z=.983*cos(r)+.773*sin(r);
 return hullPivot(t)+vec3f(-3.28*cos(p)+z*sin(p),.773*cos(r)-.983*sin(r),z*cos(p)+3.28*sin(p));
}
fn onDeck(p:vec3f,t:f32)->vec3f{
 let v=p-hullPivot(t);let r=rollT(t);let a=pitchT(t);
 let z=sin(a)*v.x+cos(a)*v.z;
 return vec3f(v.x*cos(a)-v.z*sin(a),v.y*cos(r)+z*sin(r),z*cos(r)-v.y*sin(r));
}
fn beaconPulse(p:vec3f,t:f32)->f32{
 let v=p-vec3f(0.,0.,10.);
 var direct=0.;
 for(var j=0;j<2;j++){
  let theta=-1.57079633+(t-2.-.64*f32(j))*(6.2831853/2.04);
  let r=normalize(vec3f(cos(theta),sin(theta),-.424));
  let along=dot(v,r);
  let e=length(v-r*along)/(.38+.126*max(0.,along));
  direct+=smoothstep(1.,4.,along)*(1.-smoothstep(.38,1.25,e));
 }
 return direct;
}
fn outdoor(f:Pixel,c:vec3f,res:vec3f,n:vec3f,d:vec3f,occ:f32,z:f32)->vec3f{
 if(a.ctl.y==2.){return coast(f,c,n,d,occ,z);}
 let k=f.k;let p=f.p;let t=a.eye.w;
 let light=dot(n,a.light.xyz);
 if(k==98){
  let v=vec2f(atan2(d.x,d.y)*2.37,d.z*3.93);
  let air=vec2f(atan2(d.x,d.y)*.73,d.z)*vec2f(8.22,11.4);
  let airwash=cloud(air*vec2f(.81,1.16)+.016*t);
  let scud=cloud(air*vec2f(2.16,4.1)+.031*t);
  let m=.72*cloud(v*2.184+vec2f(.028*t,1.))+.23*airwash+.05*scud;
  let back=cloud(v*vec2f(1.42,2.81)+vec2f(2.15,.018*t));
  // Broad, low banks. The three planes drift at different rates in angular coordinates.
  // The high cloud bank rolls east, breaking up beyond the pasture.
  let west=1.-smoothstep(-.016,.247,d.x+.21*(airwash-.54));
  let sky=mix(rgb(0xd7eef3u),mix(rgb(0x3689e9u),rgb(0x2269d6u),west),smoothstep(.031-.113*west,.406-.196*west,d.z));
  let vapor=cloud(v*vec2f(1.35,3.1)+vec2f(.019*t,1.4));
  let brushmark=noise(air*vec2f(4.64,16.3))-.5;
  var color=sky+.015*(vapor-.5)+.005*brushmark;
  // Paint groups of small vertical heads above a single flat cloud base.
  // All samples are taken on the view ray, so the bank stays in the world.
  for(var i=0;i<2;i++){
   let level=f32(i);
   let flow=v.x*.886+.009*t+.472*level;
   let cell=floor(flow);
   let jitter=h21(vec2f(cell+8.1,level+4.6));
   let foot=.328+.094*level+.067*(jitter-.55);
   let x=fract(flow)-.33-.33*h21(vec2f(level,cell+3.2));
   let y=d.z-foot;
   var lobes=-1.;
   let peak=1.+3.*h21(vec2f(cell,level+5.2));
   for(var j=0;j<7;j++){
    let num=f32(j);
    let seed=vec2f(num+31.*level,cell+2.);
    let span=1.-smoothstep(.1,3.42,abs(num-peak));
    let r=(.027+.039*h21(seed+18.)+.035*span)*(.68+.43*jitter);
    let px=(num-2.85)*(.041+.026*jitter)+.046*(h21(seed+7.)-.52);
    let py=(.16+.39*span)*r+.018*(h21(seed+1.7)-.5);
    let w=vec2f(x-px,(y-py)*2.08);
    lobes=max(lobes,r-length(w));
   }
   let marks=.094*(scud-.48)+.012*brushmark+.046*(airwash-.52);
   let cap=smoothstep(-.018,.007,min(y*3.5+.002,lobes)+marks);
   let edge=smoothstep(-.025,.013,lobes+.79*marks-x*.095+.15*y)*smoothstep(-.002,.025,y+marks*.39);
   let chalk=mix(rgb(0xc3cfecu),rgb(0xfff7edu),edge*.842)+.107*(airwash-.4);
   color=mix(color,chalk,cap*.94);
  }
  // Step the washes into broad flat-ended strokes; keep the gaps in the blue sky.
  let rim=d.z+.108*(back-.49)+.047*(m-.47)+.022*(vapor-.49);
  for(var j=0;j<4;j++){
    let layer=f32(j);
    let mark=v*vec2f(1.65+layer*.126,2.93+layer*.578)+vec2f(.014*t+layer*3.721,3.2+layer);
    let body=cloud(mark);
    let tuft=noise(mark*3.6)-.47;
    let lip=rim+.044*(body-.5)+.012*tuft+.0009*brushmark;
    let top=.284-layer*.046-.228*west;
    let coverage=1.-smoothstep(top-.005,top+.003,lip);
    let pad=mark*vec2f(1.91,2.06)+vec2f(.134*body,.124*tuft);
    let drag=floor(pad)+smoothstep(vec2f(.168),vec2f(.832),fract(pad));
    let stroke=noise(drag*.799);
    let side=smoothstep(.381,.455,.264*body+.611*stroke+.039*tuft+.377*(lip-top));
    let block=mix(rgb(0xa6c1e4u),rgb(0xc6e4f3u),side)+layer*.004+.027*tuft+.008*brushmark;
    color=mix(color,block,coverage*(.90-.11*layer-.14*smoothstep(.13,.31,d.z)));
  }
  let rag=.467*airwash+.25*scud+.283*vapor+.012*brushmark;
  let gauze=smoothstep(.405,.62,rag)*(.82+.12*(scud-.54));
  color=mix(color,mix(rgb(0x9ab5dcu),rgb(0xfffcf6u),smoothstep(.41,.71,rag)),gauze*west);
  // A broken sunlit rim over the long low cloud bank.
  let opening=smoothstep(-.036,.221,d.z)*smoothstep(.49,.684,.38*scud+.483*airwash+.21*vapor);
  color=mix(color,vec3f(1.,.99,.953),.43*opening*(1.-smoothstep(.283,.471,d.z)));
  // Soften high clouds into the surrounding wash. Follow the viewing ray.
  let spread=smoothstep(.061,.307,d.z);
  let shadowBlue=mix(rgb(0x487fcbu),rgb(0xc7d7f0u),smoothstep(.322,.673,rag+.091*(back-.5)));
  color=mix(color,shadowBlue,.648*spread);
  let banks=cloud(v*vec2f(2.667,3.63)+.337*airwash+.027*t);
  let head=smoothstep(.435,.673,.467*scud+.376*banks+.157*airwash);
  let blue=mix(rgb(0x2365cau),rgb(0x8fb3e7u),.496*head+.38*(1.-spread));
  color=mix(color,blue,(.407+.231*spread)*(1.-head));
  color+=vec3f(.089,.074,.068)*head;
  // Low banks of cumulus. Blend their sunward edges into the blue wash.
  let soft=cloud(v*vec2f(.87,1.22)+vec2f(.019*t+.742,.198));
  let lobe=cloud(v*vec2f(2.5,2.6)+vec2f(.017*t,.271));
  let ragged=.561*soft+.243*lobe+.161*airwash+.035*vapor;
  let dome=smoothstep(.47,.67,ragged-.033*spread);
  let windowBlue=.052+.278*(1.-smoothstep(.319,.627,airwash+.127*lobe));
  let airy=mix(rgb(0x2466d0u),rgb(0xbfcae5u),dome);
  color=mix(color,airy,.757*smoothstep(.005,.096,d.z));
  color=mix(color,rgb(0x235fc2u),windowBlue*smoothstep(.015,.146,d.z));
  // Lift soft violet cloud shadows. Preserve the bright break near the horizon.
  let cool=vec3f(.451,.57,.808)+(color-vec3f(.521,.655,.886))*vec3f(1.134,1.063,1.096);
  color=mix(color,cool,smoothstep(.035,.134,d.z));
  // Broken cumulus; leave blue air between the clouds and the ridge.
  let skyWindow=smoothstep(.062,.152,d.z)*(1.-smoothstep(.208,.393,d.z));
  let heaps=smoothstep(.482,.622,.56*soft+.295*lobe+.145*airwash+1.19*(d.z-.283));
  let morning=mix(rgb(0x4889e4u),rgb(0xe1edffu),heaps);
  color=mix(color,morning,.423*skyWindow);
  let east=smoothstep(.016,.386,d.x);
  let vaporLine=cloud(air*vec2f(1.05,1.839)+vec2f(.045*t,.111*lobe));
  let billow=smoothstep(.416,.673,.673*vaporLine+.237*lobe+.124*vapor);
  let daylight=mix(rgb(0x428be6u),rgb(0xe6ecffu),billow);
  color=mix(color,daylight,east*(.275+.356*billow)*smoothstep(.09,.228,d.z));
  color+=vec3f(.011,.029,.064)*(1.-smoothstep(.546,.762,color.b));
  let clear=smoothstep(.095,.267,d.z);
  color=mix(color,vec3f(.41,.565,.825)+(color-vec3f(.446,.569,.799))*vec3f(1.10,1.09,1.28),clear*.86);
  let hazeBand=smoothstep(.143,.34,d.z)*(1.-.67*east);
  let glazes=.048*(vaporLine-.52)+.046*(airwash-.48);
  let porcelainSky=vec3f(.472,.602,.832)+(color-vec3f(.506,.637,.883))*vec3f(1.009,1.065,1.188)+glazes;
  let underpaint=mix(color,porcelainSky,hazeBand);
  let cobalt=rgb(0x4285ddu)+.047*(lobe-.5);
  let horizonBlue=smoothstep(.073,.174,d.z)*(1.-smoothstep(.189,.337,d.z));
  let billows=cloud(air*vec2f(1.215,1.61)+vec2f(.318*airwash+.036*t,.21*vaporLine));
  let whites=smoothstep(.38,.627,.751*billows+.249*vaporLine+.21*(d.z-.251));
  let streak=mix(rgb(0x3774c9u),rgb(0xe1e8f6u),whites);
  let texture=mix(underpaint,streak,(.092+.27*east)*smoothstep(.11,.391,d.z));
  let highwash=mix(texture,cobalt,horizonBlue*(.32-.15*whites))-vec3f(.021,.024,.028)*hazeBand;
  let tuftCloud=.48*billows+.29*vaporLine+.23*airwash+.017*brushmark;
  let silver=smoothstep(.455,.632,tuftCloud+.253*(d.z-.356));
  let summer=mix(rgb(0x2766c2u),rgb(0xd5deefu),silver)+.064*(airwash-.5);
  let wet=mix(highwash,summer,smoothstep(.11,.307,d.z)*(.32+.096*east));
  let fleck=.207*(scud-.5)+.29*(airwash-.48)+.049*brushmark;
  let mids=smoothstep(.326,.517,wet.r+fleck);
  let sep=mix(rgb(0x386fd1u),rgb(0xd6d9e5u),mids);
  let deep=mix(wet,sep,.344*smoothstep(.159,.349,d.z));
  let apron=smoothstep(.037,.141,d.z)*(1.-smoothstep(.17,.292,d.z));
  let edgeCold=mix(deep,rgb(0x3780dbu)+.079*(scud-.5),.386*apron);
  let baseSky=edgeCold+vec3f(.044,.018,-.034)*smoothstep(.071,.233,d.z)+.048*(mids-.5);
  // Paint broken banks across the viewing sphere. Keep their silhouette
  // stable as the camera tracks; only the slow wind moves the pigment.
  let wind=air+vec2f(.017*t,0.);
  let tuft=cloud(wind*vec2f(2.2,3.74)+vec2f(.41*airwash,.51*scud));
  let whisk=cloud(wind*vec2f(5.9,8.7)+.651*tuft)-.48;
  let density=.46*baseSky.r+.29*billows+.14*tuft+.11*scud+.096*whisk;
  let front=smoothstep(.334,.564,density);
  let drift=mix(rgb(0x276fd9u),rgb(0xe4e4f2u),front)+vec3f(.159*(tuft-.487)+.113*whisk)*(.2+.8*front);
  let blueBand=smoothstep(.083,.16,d.z)*(1.-smoothstep(.24,.34,d.z));
  let skyTone=mix(baseSky,drift,.149*smoothstep(.07,.22,d.z))+vec3f(-.029,.039,.087)*blueBand;
  return vec3f(.428,.521,.782)+(skyTone-vec3f(.446,.582,.85))*vec3f(.85,.85,.84);
 }
  let q=vec2f(p.x+.57*p.y,p.z+.84*p.y);let grain=noise(q*vec2f(13,39))-.5;
 let wash=cloud(q*vec2f(2.4,3.8))-.5;
 var v=res;
 if((k>=30&&k<=36)||k==91){
  let lift=smoothstep(-.1,.19,light+.372*wash+.05*grain);
  v=c*mix(vec3f(.589,.57,.725),vec3f(1.09,.975,.92),occ*(.34*lift+.66*max(0.,light)));
  v+=vec3f(.152*wash+.075*grain);
  if(k==32||k==91){
    let field=cloud(p.xy*vec2f(.685,1.32)+vec2f(.31*p.y,-.082*p.x)+.16*wash);
    let blade=noise(p.xy*vec2f(18.7,11.6));
    let masses=field+.064*(blade-.5);
    let wedge=p.xy*vec2f(28.,8.)+vec2f(p.y*9.3,0.);
    let brushstroke=noise(wedge+.6*field);
    let nib=smoothstep(.54,.68,brushstroke+.3*(blade-.47));
    let meadow=mix(rgb(0x298f50u),rgb(0x9fcc4bu),smoothstep(.29,.712,masses+.012*nib))
      +vec3f(.032,.044,.011)*(nib-.52);
    v=meadow*(.91+.09*occ);
    v+=vec3f(.017*(blade-.5)+.043*wash);
  }
  if(k==31){v+=vec3f(.13,.125,.115)*(noise(p.xy*vec2f(7.,22.))-.56);}
 }
 if(k==31){
  let r=p.xy;let sand=cloud(r*vec2f(1.8,4.5));let blot=cloud(r*vec2f(4.6,6.7));
  let brush=select(-.029,.018,sand>.511);
  v=c*vec3f(1.06,1.066,1.027)*(.97+brush+.091*(blot-.5)+.039*(noise(r*68.)-.5))*(.816+.195*occ);
  let sprig=r*vec2f(14.,24.)+vec2f(.15,.31)*blot;
  let ink1=h21(floor(sprig));
  let leafuv=fract(sprig)-vec2f(.25+.43*h21(floor(sprig)+19.),.47);
  let fleck=length(vec2f(leafuv.x,leafuv.y+leafuv.x*(ink1-.4)*1.22)*vec2f(1.,1.54));
  let dry=(1.-smoothstep(.105,.225,fleck))*smoothstep(.61,.81,ink1);
  let scuff=smoothstep(.57,.64,cloud(r*vec2f(3.91,16.))+.27*blot-.122);
  let chips=(1.-smoothstep(.16,.28,fleck))*smoothstep(.94,.985,1.-ink1);
  let filterweight=1.-smoothstep(.012,.047,length(p-a.eye.xyz)*.0011);
  v+=filterweight*(vec3f(.103,.089,.061)*dry+.033*scuff-vec3f(.163,.151,.102)*chips);
  v*=1.-.061*(1.-smoothstep(.75,1.85,length(r+vec2f(2.,0.))));
  let tile=vec2f(r.x*3.06+.42*r.y,r.y*3.97);
  let pigment=h21(floor(tile)+11.);
  let seed=fract(tile)-vec2f(.31+.28*h21(floor(tile)+4.),.25+.44*h21(floor(tile)-4.));
  let mark=length(seed*vec2f(.826,1.2))+.046*wash;
  let dot=1.-smoothstep(.071+.011*ink1+.131*pigment,.112+.158*pigment,mark);
  let hue=select(vec3f(.12,.103,.071),vec3f(.227,.21,.155),pigment>.77);
  v+=vec3f(.038,.072,.018)+hue*dot*smoothstep(.48,.603,pigment)*(.57+.43*occ);
  let rut=abs(abs(p.y+.091*sin(.41*p.x)+.035*wash)-1.16);
  v*=1.-(.086*stripe(rut,.049,.071)+.047*stripe(rut-.12,.023,.038))*(.64+.36*blot);
  v+=vec3f(.098,.069,.038)*stripe(rut-.071,.011,.023)*smoothstep(.28,.71,blot);
  // Path gravel: small planes of thrown light and a fine lower edge.
  let path=p.xy*vec2f(6.81,9.53)+.18*wash;
  let rockid=floor(path);
  let pick=h21(rockid);
  let center=fract(path)-vec2f(.21+.56*h21(rockid+77.),.32+.41*h21(rockid-7.));
  let flat=vec2f(center.x-.467*center.y,center.y+center.x*.371*(pick-.3));
  let lumen=max(length(flat*vec2f(.821,1.27)),abs(flat.x-.54*flat.y));
  let chip=1.-smoothstep(.075+.058*pick,.149+.067*pick,lumen+.03*grain);
  let glint=mix(vec3f(-.101,-.093,-.077),vec3f(.212,.194,.131),smoothstep(-.12,.013,flat.y-.143*flat.x));
  v=v*vec3f(.97,.952,.955)+glint*chip*smoothstep(.54,.69,pick)*(.35+.65*occ);
  v=mix(v*vec3f(.446,.462,.628)+vec3f(.015,.032,.11),v,smoothstep(.1,.86,occ));
 }
 if(k==31 && p.y< -.35 && p.y> -2.3){
   let y=-p.y-.087*sin(5.36*p.x)+.19*wash;
   let bush=smoothstep(.64,.99,y)*(1.-smoothstep(1.48,1.97,y))*smoothstep(-.57,-.27,p.x)*(1.-smoothstep(1.29,1.76,p.x));
   let row=smoothstep(.47,.84,y)*smoothstep(2.,2.39,p.x)*(1.-smoothstep(4.47,4.96,p.x));
   v=mix(v,mix(rgb(0x226d43u),rgb(0x74a841u),bush)*(.79+.22*occ+.17*wash),max(row,bush));
 }
 if(k==31 && p.y< -1.72 && abs(p.x+1.1)<1.75){
   let shade=rgb(0x3f973eu)*(.89+.12*occ+.079*wash);
   let trail=abs(p.x+1.1)+.23*wash+.142*sin(p.y*5.6);
   let ragged=cloud(p.xy*vec2f(5.,9.))-.48;
   v=mix(v,shade,smoothstep(1.849,2.005,-p.y+.106*wash+.162*ragged+.044*sin(6.11*p.x))*(1.-smoothstep(.92,1.286,trail)));
 }
 if(k==31 && p.y<0. && p.x>1.222 && p.x<6.26){
   let belt=smoothstep(1.222,2.457,p.x)*(1.-smoothstep(4.7,6.26,p.x));
   let along=2.17-belt*(.891-.16*sin(4.84*p.x)+.16*cos(2.53*p.x));
   let leaf=smoothstep(-.21,.086,-p.y-along+.24*wash+.082*(noise(p.xy*64.)-.5));
   v=mix(v,rgb(0x43973fu)*(.94+.076*occ+.113*wash),leaf);
 }
 // The hard-packed turning follows the gap in the grass. Preserve the
 // shadow and grain across the transition onto the horizontal track.
 if((k==32||k==91||k==31)&&p.y< -.415&&p.x> -3.3&&p.x<4.6){
   let r=-p.y;
   let x=p.x-(1.87+.397*sin(.736*r-.787)-.058*r-.934*smoothstep(2.72,5.88,r));
   let w=.241+.452*(1.-smoothstep(1.76,4.33,r))+1.426*smoothstep(1.53,4.42,r)+.093*sin(2.11*r+.76)+.051*r+.207*smoothstep(2.96,5.55,r);
   let blot=cloud(vec2f(x*6.01,r*4.22))-.46;
   let crack=noise(p.xy*vec2f(35.,53.))-.5;
   let margin=w-abs(x)+.286*blot+.113*crack+.064*sin(r*9.52+sign(x));
   let cover=smoothstep(-.116,.049,margin)*smoothstep(.415,1.022,r);
   let sand=cloud(vec2f(2.7*x,.65*r)+.091*blot)-.47;
   let earth=mix(rgb(0xb78943u)*vec3f(1.06,1.066,1.027)+vec3f(.038,.072,.018),rgb(0xa78251u),smoothstep(1.66,3.88,r));
   var clay=earth+.14*sand+.097*blot+.049*crack;
   let scuff=abs(abs(x+.047*sin(r*3.27)+.022*crack)-.527*w);
   let track=.55+.45*smoothstep(-.16,.18,blot+wash);
   clay+=vec3f(.021,.021,.013)*stripe(scuff-.089,.024,.043)*track;
   clay*=1.-(.047*stripe(scuff,.013,.076)+.016*stripe(scuff-.123,.01,.02))*track;
   let tile=p.xy*vec2f(5.11,5.97)+vec2f(.27*p.y,.18*p.x)+.062*blot;
   let ink=h21(floor(tile)+34.);
   let grain=fract(tile)-vec2f(.31+.28*h21(floor(tile)+9.),.251+.42*h21(floor(tile)-1.));
   // Chisel-like strokes with a light face and a hammered underside.
   let chip=vec2f(.87*grain.x,grain.y*1.13+1.37*grain.x*(ink-.47));
   let bevel=max(abs(chip.y),max(abs(chip.x-.52*chip.y),abs(chip.x+.77*chip.y)*.91));
   let radius=.064+.148*h21(floor(tile)+12.);
   let shape=1.-smoothstep(radius-.021,radius+.016,bevel+.039*crack);
   let edge=smoothstep(-.74*radius,-.48*radius,chip.y-.29*chip.x);
   let flint=mix(vec3f(-.142,-.129,-.084),vec3f(.206,.185,.133),edge*(.39+.61*ink));
   clay+=shape*flint*(.44+.59*ink);
   let dust=floor(p.xy*vec2f(16.93,14.87));
   let glint=fract(p.xy*vec2f(16.93,14.87))-.5;
   clay+=vec3f(.087,.084,.066)*(1.-smoothstep(.033,.179,length(glint)))*step(.66,h21(dust));
   clay*=.765+.235*smoothstep(.015,.309,margin+.162*blot);
   clay=mix(clay*vec3f(.446,.462,.628)+vec3f(.015,.032,.11),clay,smoothstep(.1,.86,occ));
   v=mix(v,clay,cover);
 }
 if(k==38){v=c;}
 if(k==37){
   let side=abs(dot(n,d));
   let key=dot(n,normalize(vec3f(-.56,-.49,.83)));
   let contour=rgb(0x32202bu);
   if(c.r<.29){
     // Same turning basis as the iris. Only the backs of the eyestalks
     // are green, with a fine dark ink edge around the silhouette.
     let lid=mix(rgb(0x608445u),rgb(0xc2de64u),smoothstep(-.21,.12,key));
     v=mix(contour,lid,smoothstep(.172,.363,side)*(1.-smoothstep(-.31,.02,f.uv.x)));
   }else if(c.r>c.g+.16){
     let uv=f.uv;
     let fibre=cloud(vec2f(7.44*uv.x,18.36*uv.y))-.45;
     let q=uv+vec2f(.041,-.042);
     let r=length(q)+.012*fibre;
     let angle=atan2(q.y,q.x+.000001);
     let curl=(r*2.147-.159155*angle+.057);
     let lineDist=abs(fract(curl+.5)-.5);
     let lineWidth=.061+.039*r;
     let coil=max((1.-smoothstep(lineWidth-.014,lineWidth+.014,lineDist))*(1.-smoothstep(.871,.914,r)),1.-smoothstep(.050,.069,r));
     let bevel=(1.-smoothstep(.108,.164,abs(fract(curl+.617)-.5)))*(1.-smoothstep(.834,.92,r));
     let amber=mix(rgb(0xbe562du),rgb(0xf9a53du),smoothstep(-.064,.041,key+.049*fibre));
     let frost=mix(amber,rgb(0xffcd5au),smoothstep(.49,.81,key+.12*fibre));
     v=frost+.057*fibre+bevel*vec3f(.138,.151,.079);
     v=mix(v,mix(rgb(0x7c2922u),rgb(0xbd4a22u),smoothstep(-.21,.524,key)),coil);
     let glaze=length(vec2f(uv.x+.493,uv.y-.596));
     let fleck=length(vec2f(uv.x+.761,uv.y-.249));
     let glint=(1.-smoothstep(.203,.223,glaze))*(1.-smoothstep(.063,.082,abs(r-.74)))+.73*(1.-smoothstep(.031,.056,fleck));
     v=mix(v,rgb(0xfff4c6u),glint*.92);
     v=mix(v,vec3f(1.,.80,.33),smoothstep(.82,.974,length(uv))*.48*(.52+.48*key));
     v*=.931+.069*occ;
     v=mix(contour,v,smoothstep(.135,.214,side));
   }else if(c.g>c.r+.09){
     let bounce=smoothstep(-.19,-.073,key);
     v=mix(rgb(0x498744u),rgb(0x99cf54u),.33*bounce+.67*smoothstep(.011,.11,key));
     v=mix(v,rgb(0xd0e866u),smoothstep(.71,.86,key)*.87);
     v+=vec3f(.082,.056,.024)*(1.-smoothstep(.34,.65,side));
     v=mix(contour,v,smoothstep(.119,.243,side));
   }else{
     v=mix(rgb(0xdfdbe4u),rgb(0xfffcf1u),smoothstep(-.13,.04,key));
   }
 }
 if(k==40){
   let delta=cloud(p.xy*.78)-.47;
   // Follow broad contours of the hill. Alternate long orchards with skewed
   // allotments and stagger the field corners so no grid runs through the valley.
   let u=p.x-.273*p.y+1.18*sin(.154*p.y+.093*p.x)+.144*delta;
   let vfield=p.y+.109*p.x+1.31*sin(p.x*.145)+.061*delta+.39*sin(.22*p.y-.143*p.x);
   let row=vfield*.197+.16*sin(.53*vfield);
   let r=floor(row);
   let width=.097+.119*h21(vec2f(r,16.37));
   let across=u*width+1.37*h21(vec2f(13.,r))+.134*(fract(row)-.5)*sin(9.13*r);
   let cell=vec2f(across,row);
   let plot=floor(cell);
   let pick=h21(plot+19.4);
   let field=h21(plot);
   let border=min(fract(cell),1.-fract(cell))/vec2f(width,.197);
   let dist=min(border.x,border.y);
   let tone=mix(rgb(0x60b46bu),rgb(0xb5db77u),field);
   let wheat=mix(rgb(0xf3b576u),rgb(0xffde7du),field);
   let leaf=select(tone,wheat,pick>.769);
   let dry=select(leaf,mix(rgb(0x77be99u),rgb(0x85cf7au),field),pick<.21);
   let grass=cloud(vec2f(u*.62,vfield*1.07));
   let mark=noise(vec2f(u*.369,vfield*4.45+.237*delta));
   let clump=smoothstep(.415,.653,grass+.14*delta);
   let hedge=1.-smoothstep(.042,.149+.095*clump,dist+.066*delta);
   let bankShade=1.-smoothstep(.17,.31,dist+.103*delta);
   let nick=noise(p.xy*vec2f(3.1,2.2)+delta*.48);
   let seam=clump*(1.-smoothstep(.078,.136,dist-.39*clump+.39*(nick-.44)));
   let tree=mix(rgb(0x28865bu),rgb(0x75ad5bu),smoothstep(.416,.557,nick+.13*delta));
   let facing=select(vec2f(u,vfield),vec2f(vfield,u),field>.451);
   let furrows=sin(facing.x*7.16+.23*delta+.12*facing.y);
   let streak=smoothstep(.55,.74,mark+.11*grass+.18*delta);
   v=dry+.029*(mark-.56)+.018*(grass-.5)+.035*delta;
   v+=vec3f(.051,.035,.009)*streak*(.54+.69*field);
   v+=vec3f(.037,.028,.018)*smoothstep(.36,.76,furrows)*smoothstep(.39,.43,pick)*(1.-smoothstep(26.,48.,z));
   v=mix(v,rgb(0x397b43u),.821*hedge+.143*bankShade*clump);
   v=mix(v,tree,.747*seam);
   // Main path kinks into the bridge. Two fine banks on a meandering stream.
   let bend=u+sin(vfield*.323)*1.42+2.24+.34*sin(vfield*.52)+.023*delta;
   let water=vfield-27.3+1.78*sin(u*.269)+.437*sin(u*.454)+.137*delta;
   let bank=abs(water)-.536-.136*sin(.4*u);
   v=mix(v,rgb(0x558767u),1.-smoothstep(.057,.206+.169*clump,bank));
   v=mix(v,mix(rgb(0x67c7ccu),rgb(0x90dbdeu),streak),1.-smoothstep(-.069,.02,bank));
   v=mix(v,rgb(0x9a8547u),1.-smoothstep(.182,.26,abs(bend)));
   v=mix(v,rgb(0xffdb89u),1.-smoothstep(.118,.21,abs(bend)));
   if(abs(water)<1.02&&abs(bend)<.34){
     let rail=smoothstep(.175,.26,abs(bend));
     v=mix(rgb(0xcf9259u)+.063*sin(water*32.),rgb(0x734f35u),rail);
   }
   v=mix(rgb(0x6bb13bu)+.076*delta,v,smoothstep(5.,11.,p.y));
   // A wash of pigment under each house prevents it floating above the terraces.
   var shadow=0.;
   for(var i=0;i<9;i++){
    let pos=array<vec2f,9>(vec2f(-16.,9.4),vec2f(-9.,12.),vec2f(-5.8,10.),vec2f(15.3,10.),vec2f(17.7,15.),vec2f(21.,12.),vec2f(-11.9,22.2),vec2f(-7.93,23.6),vec2f(10.92,10.3));
    let offset=p.xy-pos[i]-vec2f(.72,-.59);
    shadow=max(shadow,1.-smoothstep(1.66,2.64,length(offset*vec2f(.71,.948))+.45*delta));
   }
   v*=mix(vec3f(1.),vec3f(.577,.657,.803),shadow*.84);
   // Pool pigment across adjoining fields, so shadow follows the ridge.
   let contour=cloud(p.xy*vec2f(.073,.193)+vec2f(.34*delta,.167*grass));
   let outcrop=.21*sin(.358*p.y+.177*p.x)+.093*sin(.66*p.x-.382*p.y);
   let grove=smoothstep(.414,.485,contour+outcrop+.087*delta+.082*(nick-.44));
   let ridge=smoothstep(15.,39.,p.y);
   let treeLine=mix(rgb(0x155037u),rgb(0x427831u),smoothstep(.41,.63,nick+.089*delta));
   let brushShade=mix(vec3f(.39,.63,.694)*v,treeLine,.51+.32*clump);
   v=mix(v,brushShade,ridge*grove*.52);
   v*=1.-.05*ridge*(1.-grove);
   let fade=smoothstep(13.,53.,p.y);
   // Behind the narrow band of trees, bring back the yellow of sunlit fields.
   v=mix(v,dry+vec3f(.084,.065,.003),.53*fade);
   v=mix(v,rgb(0xe0f1b2u),.21*fade);
   // The patchwork fields give way to upland grazing. Keep the dark
   // groups in the lee of the hills, not in the foreground garden.
   let peak=smoothstep(21.,44.,p.y);
   // Broad rolling blocks of colour. Only break up the edges and the
   // tree crowns; the gaps need to survive a distant dolly.
   let slope=vec2f(p.x*.092,(p.y+.192*p.x)*.153+p.z*.305);
   let deck=cloud(slope+vec2f(.123*delta,.19*contour));
   let crown=cloud(p.xy*vec2f(.677,.703)+.17*deck);
   let twigs=noise(p.xy*vec2f(4.34,6.42)+vec2f(.61*delta,.21*nick));
   let mottled=.068*(crown-.5)+.034*(twigs-.5)+.041*delta;
   let hollow=.559*deck+.397*contour+.037+.051*sin(.73*p.y+.16*p.x)+.072*sin(.356*p.x-.133*p.y);
   let edge=smoothstep(.449,.464,hollow+mottled);
   let upland=mix(rgb(0x6dad2fu),rgb(0x9ed54du),smoothstep(.184,.63,deck+.124*contour))+.083*delta;
   let oak=mix(rgb(0x0a452bu),rgb(0x347430u),smoothstep(.29,.63,crown+.201*(twigs-.5)));
   let spray=smoothstep(.61,.72,twigs+.21*(crown-.49))*smoothstep(.438,.517,crown);
   let hillside=mix(upland,oak+.097*spray+.087*(twigs-.53),edge);
   let tempera=hillside*vec3f(.945,.946,.967)+vec3f(.096,.054,.067)-edge*vec3f(.006,.009,.004);
   // Overlapping green strokes follow an irregular contour in world space.
   let brushxy=vec2f(p.x+.14*p.y+.162*crown,p.z+.155*p.y+.031*p.x+.077*crown);
   let twig=cloud(brushxy*vec2f(1.26,2.08));
   let gap=1.-smoothstep(.375,.557,crown);
   let woodUV=vec2f(dot(brushxy,vec2f(3.27,.91)),dot(brushxy,vec2f(-.816,4.75)))+vec2f(1.72*twigs+.76*twig,1.53*deck+1.12*crown);
   let bud=cloud(woodUV);
   let brush=cloud(woodUV.yx*vec2f(1.36,.74)+5.19);
   let dark=smoothstep(.444,.471,hollow+.049*(twig-.5)+.054*(crown-.53)+.041*(bud-.5));
   let dab=(smoothstep(.42,.65,bud+.24*(brush-.5))-.38)*.82+(.5-brush)*.31;
   let shortGrass=mix(rgb(0x7fb53eu),rgb(0xb4ce48u),smoothstep(.24,.71,deck+.14*delta))+.057*delta;
   let trees=mix(rgb(0x21472cu),rgb(0x416a33u),smoothstep(.322,.704,twig+.242*crown))
                  +vec3f(.169,.186,.081)*dab*(1.-.54*gap)+.039*(twigs-.5);
   let shade=1.-smoothstep(.33,.46,hollow-.058*(twig-.5));
   let meadow=shortGrass+vec3f(.019,.04,.006)*shade;
   // Sunlit caps follow broken contours. Project all marks onto the
   // slope, so a pan never makes the tree clusters slide over the ground.
   let bough=vec2f(p.x-.352*p.z+.086*p.y,p.z+.31*p.y+.062*p.x);
   let clumps=bough*vec2f(6.8,10.52)+vec2f(.91*crown+1.36*twig,1.22*deck+.72*bud);
   let buds=noise(clumps);
   let upper=noise(clumps+vec2f(.12,.33));
   let rind=smoothstep(.35,.52,buds)-smoothstep(.46,.634,upper);
   let lights=(rind-.127)*.37+.23*(buds-.5);
   let canopy=trees*vec3f(.79,.874,.79)+vec3f(.045,.045,.065)+vec3f(.9,1.,.53)*lights*(.831-.653*smoothstep(38.,66.,p.y));
   let greens=mix(meadow+vec3f(.021,.004,.065),canopy,dark);
   v=mix(v,mix(tempera,greens,.847),peak*.994);
   return mix(v,rgb(0xa3c7dau),smoothstep(12.,87.,z)*.141);
 }
 if(k==35){
  let canopy=cloud(p.xz*vec2f(1.5,1.43)+p.y*.71);
  if(c.r>.45){
    let down=f.uv.y;
    let bank=f.uv.x;
    let washline=cloud(vec2f(bank*.44-p.z*.317,p.z*.166)+.113*wash);
    let shale=cloud(vec2f(p.x*.317+.162*p.z,p.z*.278)+.141*canopy);
    let grooves=.46*shale+.54*washline+.102*wash+.055*grain;
    let shadow=smoothstep(.542,.613,grooves+.117*smoothstep(.3,.95,n.x));
    let strike=smoothstep(.593,.63,grooves+.096*wash)*smoothstep(.52,.93,shale);
    let cliff=mix(rgb(0xb9bac2u),rgb(0x888e99u),shadow)+vec3f(.086*wash+.04*grain-.126*strike);
    let moss=cloud(vec2f(.305*bank+.13*down,down*.477)+.269*canopy);
    let cap=1.-smoothstep(.391,1.43,down-.33*wash);
    let pines=smoothstep(.522,.62,.63*moss+.37*shale+.165*cap+.074*grain+.069*(down-2.24));
    let limbs=mix(rgb(0x234e40u),rgb(0x578855u),smoothstep(.29,.728,canopy+.097*grain));
    let outline=1.-smoothstep(.146,.296,down+.211*wash+.14*grain+.209*(moss-.46));
    let scree=smoothstep(.47,.58,grooves+wash*.075)*smoothstep(.14,.49,down);
    let rock=mix(rgb(0xb8bbc5u),rgb(0x868e9bu),scree*.72)+.062*wash;
    let firs=mix(rgb(0x30573cu),rgb(0x679552u),smoothstep(.29,.72,canopy+.06*grain));
    let flank=smoothstep(.571,.596,.63*moss+.37*shale+.12*cap+.074*grain+.069*(down-2.24));
    return mix(mix(rock,firs,flank),rgb(0x213947u),outline*(.56+.21*wash));
  }
  let depth=smoothstep(0.,5.33,p.z+2.65*(canopy-.43));
  v=mix(rgb(0x42855au),rgb(0x92ba7au),depth)+vec3f(.149*(canopy-.54)+.125*(wash-.19));
 }
 if(k==34){
  let layer=p.z*4.56+.057*wash;
  let radius=p.xy-vec2f(10.92,10.3);
  let block=vec2f(atan2(radius.x,radius.y)*17.0/3.14159+.5*(floor(layer)%2.)+.041*grain,layer);
  let edge=min(fract(block),1.-fract(block));
  let stroke=.49*(1.-smoothstep(.017,.064,min(edge.x,edge.y)));
  v=v*1.18+vec3f(.043,.039,.011)+vec3f(.103*(h21(floor(block))-.42)-stroke*.35);
 }
 if(k==33){
  // Undo the pivot of the boulder so highlights and fractures travel with it.
  let j=clamp((t-13.25)/2.73,0.,1.);
  let al=.113-.167*j*j*j*(10.+j*(6.*j-15.));
  let ang=select(0.,asin((.162*(cos(al)-cos(.113))-.922*(sin(al)-sin(.113)))/2.368),p.x< -.44);
  let xz=vec2f(cos(ang)*(p.x+3.29)+sin(ang)*p.z-3.29,-sin(ang)*(p.x+3.29)+cos(ang)*p.z);
  let raw=xz-vec2f(.43,.21)*p.y;
  let plane=vec2f(raw.x+.52*raw.y,raw.y-.28*raw.x)+vec2f(-.216,.812)*p.y;
  let vein=vec2f(xz.y+1.19*p.y+.32*xz.x,xz.x+.94*xz.y-.47*p.y);
  let painter=cloud(vein*vec2f(7.,14.));
  let chalk=noise(vein*vec2f(89.,58.));
  let shard=cloud(vein*vec2f(2.29,6.25)+.057*painter);
  let e=cloud(plane*3.8);let uv=plane+vec2f(.084*e,.141*cloud(plane*2.1+2.3));
  let rock=uv*vec2f(1.64,1.37);var lo=16.;var hi=16.;
  for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){
   let g=floor(rock)+vec2f(f32(i),f32(j));
   let diff=g+vec2f(.13+.73*h21(g),.11+.79*h21(g+17.4))-rock;
   let r=dot(diff,diff);hi=min(hi,max(lo,r));lo=min(lo,r);
  }}
  let seams=hi-lo;let chips=smoothstep(.34,.585,e);
  let strata=smoothstep(.57,.64,cloud(uv*vec2f(1.29,4.12)))*.043;
  let fleck=noise(plane*vec2f(35.,59.));
  let wash=smoothstep(-.39,.53,light+.28*(e-.55));
  let facet=smoothstep(.38,.46,wash+.19*(shard-.43));
  let planeColor=mix(rgb(0x666476u),rgb(0xd4bd92u),.23*wash+.58*facet+.19*max(0.,light));
  let brush=smoothstep(.543,.565,shard+.121*(painter-.41));
  let scrub=smoothstep(.511,.62,noise(vein*vec2f(19.,61.))+.39*(painter-.5));
  v=planeColor*(.77+.23*occ)*(.83+.296*c)+.079*(e-.5)+.035*(fleck-.5)+.016*(chalk-.5);
  v+=vec3f(.061,.055,.046)*brush*(.77+.23*scrub)+.019*(scrub-.53)+.028*(painter-.49);
  let crease=chips*(1.-smoothstep(.006,.023,seams));
  v+=vec3f(.153,.132,.086)*chips*(1.-smoothstep(.022,.073,seams));
  // A chipped, sunlit face behind the fingers. Sample in rock space,
  // not screen space, so a camera move cannot drag the pigment.
  if(t<3.01){
    let face=1.-smoothstep(.12,.92,length((vec3f(xz.x,p.y,xz.y)-vec3f(-.53,-.39,1.06))*vec3f(1.,.88,1.12))+.135*(e-.5));
    let scuff=smoothstep(.324,.72,shard+.14*scrub-.25*(fleck-.5));
    v+=vec3f(.218,.188,.118)*face*(.69+.37*scuff+.095*(painter-.57));
  }
  v*=1.-.83*crease;
  v*=1.-.114*smoothstep(.651,.715,cloud(vein*vec2f(3.47,4.5))+.041*(chalk-.5));
  v*=1.-.223*(1.-smoothstep(.02,.26,p.z));
  let baseTone=smoothstep(.144,2.95,xz.y+.46*(shard-.49));
  let lichen=cloud(vec2f(plane.x*.879,plane.y*2.175)+.225*painter);
  let dapple=smoothstep(.538,.628,lichen+.044*fleck+.028*scrub);
  v*=mix(vec3f(.786,.785,.862),vec3f(1.147,1.113,1.068),baseTone);
  v+=vec3f(.097,.074,.038)*dapple*baseTone;
  v+=vec3f(.112,.132,.054)*smoothstep(-.438,.32,-n.z)*(1.-smoothstep(.284,.94,xz.y));
  if(xz.y>2.153){let moss=smoothstep(3.173,3.204,xz.y+.913*(e-.43)+.133*fleck+.371*(lichen-.474));v=mix(v,mix(rgb(0x648345u),rgb(0xaac53fu),.27*wash+.59*brush+.14*scrub)+.161*(e-.5),moss*.95);}
 }
 if(k==1 && t<3.01 && z<2.6){
   // Dark ink can pick up warm bounced light without losing its silhouette.
   let spec=normalize(-d+normalize(vec3f(-.43,-.13,.95)));
   let h=max(0.,dot(n,spec));
   let sun=pow(h,9.)*.107+smoothstep(.973,.993,h)*.146;
   let rim=pow(1.-clamp(dot(-d,n),0.,1.),3.)*smoothstep(.084,.57,n.z);
   v=c*.922+vec3f(1.,.88,.84)*(sun+.229*rim+.049*max(0.,n.z))*(.58+.42*occ);
 }
 // A low cool wash crosses the field. Follow terrain, not the screen.
 if(k==9||k==91||k==31||k==32){
   let mass=cloud(p.xy*vec2f(1.73,2.99)+.19*wash);
   let run=p.x*.75-.913*p.y-.07*p.z;
   let canopy=.81*sin(1.917*run-.28-.167*sin(.73*t))+.122*sin(.33*p.x+.74*p.y)+.109*sin(4.51*run)+.39*(mass-.53);
   let cut=smoothstep(.429,.891,canopy)*smoothstep(.291,1.462,abs(p.y));
   let shade=mix(vec3f(1.),vec3f(.406,.588,.801),cut*select(.807,.44,k!=31));
   if(k!=9){
     v*=shade;
     if(k!=31){
       let value=smoothstep(.25,.72,mass+.342*wash);
       let ground=mix(rgb(0x437024u),rgb(0xa7d348u),.29+.65*value);
       v=mix(v,ground*shade,.69*smoothstep(2.72,4.42,-p.y)*smoothstep(.015,.115,v.g-v.r));
     }
   }else{
     let depth=smoothstep(0.,.197,p.z);
     let stain=smoothstep(.412,.54,mass+.32*wash);
     let dry=noise(vec2f(p.x*29.+p.y*3.9+p.z*1.3,p.z*4.6))-.5;
     let dark=rgb(0x125438u);
     let thin=rgb(0xa0db5bu);
     let tone=mix(dark,thin,clamp((c.g-.359)*1.96+.136*stain+.069*dry,0.,1.));
     let base=mix(rgb(0x309346u),rgb(0x77c04cu),mass);
     let tint=mix(base,tone,.73+.267*depth)+vec3f(.069*dry);
     let closeup=smoothstep(-1.88,-1.56,p.y)*(1.-smoothstep(-.69,-.27,p.y));
     let bright=1.-smoothstep(1.3,2.3,p.x);
     let stroke=smoothstep(.05,.63,p.z+.068*dry);
     let grass=mix(rgb(0x236342u),rgb(0x557c33u),bright);
     let lightTip=mix(rgb(0x8ace5bu),rgb(0xe3f988u),bright);
     let stalk=mix(grass,lightTip,clamp(.459*stroke+.769*(c.g-.37)+.19*stain+.063*dry+.075*bright,0.,1.));
     let bed=rgb(0x4aa34du)+.027*(stain-.5);
     let meadow=(1.-smoothstep(.89,1.95,p.x))*(1.-smoothstep(.8,2.68,abs(p.y)));
     let blades=mix(stalk,lightTip,.26*smoothstep(.17,.379,p.z+.09*dry));
     let tuft=mix(tint,blades,max(closeup*.87,meadow*.91));
     // Backlit, pale verge. Cool shadows between the darker clumps of grass.
     let along=p.x+.33*p.y-.06*p.z;
     let clump=cloud(vec2f(along*5.,p.y*4.1))+.11*dry;
     let glint=smoothstep(.41,.654,clump-.083*sin(3.7*along));
     let pasture=mix(rgb(0x679425u),rgb(0xd6fe65u),.67*stroke+.33*glint);
     let halo=(.35+.19*glint)*meadow*closeup;
     let cluster=mix(tuft,pasture,halo)*(1.-.156*meadow*(1.-occ))+.081*meadow*stroke;
     let band=smoothstep(1.31,2.42,p.x)*(1.-smoothstep(4.8,6.05,p.x))*(1.-smoothstep(-.54,-.115,p.y));
     let carpet=mix(cluster,bed,band*(.084+.263*(1.-depth)));
     let rimlight=smoothstep(-2.73,-1.88,p.y)*(1.-smoothstep(-.686,-.327,p.y))*(1.-smoothstep(1.12,1.925,p.x));
     let spray=cloud(vec2f(5.24*p.x-3.16*p.z,3.03*p.y)+dry*.185);
     let gold=smoothstep(.208,.694,.33*stroke+.322*glint+.24*spray+.346*(c.g-.429));
     let leaf=mix(rgb(0x77aa2au),rgb(0xd1f077u),gold);
     let straw=mix(carpet,leaf,.87*rimlight)+vec3f(.071,.052,.031)*rimlight;
     v=select(c*(.929+.134*depth),straw,c.g>c.r&&c.g>c.b)*mix(shade,vec3f(1.),.57*meadow+.4*rimlight)*(.907+.093*occ);
     // Long sunlit strokes interspersed with shadow, anchored to the downhill verge.
     let sun=smoothstep(2.51,3.75,-p.y);
     let footHue=clamp(.51*depth+.27*spray+.46*(c.g-.419)+.127*dry+.17*stroke,0.,1.);
     let stems=mix(rgb(0x325e21u),rgb(0xc3e469u),smoothstep(.14,.92,footHue));
     v=mix(v,(stems+.041*dry)*mix(vec3f(1.),shade,.32)*(.934+.078*occ),.923*sun);
     if(f.uv.x<-.5){
       let pigment=-f.uv.x-1.;
       let taper=smoothstep(.038,.795,.702*f.uv.y+.49*pigment-.025);
       let fan=mix(rgb(0x476c20u),rgb(0xc4ed55u),taper)+vec3f(.064,.066,.036)*(2.*pigment-1.);
       v=fan*(.903+.097*occ)+vec3f(.06,.062,.017)*f.uv.y;
     }
     if(f.uv.x>.5){
       // Sunlight grazes individual ridges and falls away between neighbouring blades.
       let across=f.uv.x-2.;
       let h=f.uv.y;
       let flat=f32(f.piece)/176.;
       let light=smoothstep(.13,.861,.57*h+.21*spray+.25*glint+.243*flat-.076);
       let seam=(1.-smoothstep(.08,.338,abs(across-.15*sin(7.*h+flat*11.))))*(1.-h*h);
       let fold=smoothstep(-.12,.12,across+.134*sin(11.*h+flat*7.));
       let contrast=.201*(flat-.5)+.088*(fold-.5)*(.62+.348*flat)+.079*seam;
       let raw=mix(rgb(0x587f22u),rgb(0xb7d655u),light);
       let stalkHue=raw+vec3f(.821,1.,.461)*contrast*1.142+.05*dry;
       let fringe=.118*(1.-smoothstep(-.812,-.305,p.y))*(1.-smoothstep(.095,.53,p.x));
       let brushLift=noise(vec2f(22.*p.x+37.*p.z+7.*p.y,71.*p.z+flat*3.))-.46;
       let shadow=select(.868+.132*occ,.72+.28*occ,p.y>-.65);
       let strand=flat*flat*(3.-2.*flat);
       let earth=mix(rgb(0x678924u),rgb(0xb8d746u),.33+.36*strand+.22*h);
       let broken=vec3f(.072,.069,.024)*(noise(vec2f(36.*flat+2.2*across,10.5*h))-.48);
       let blade=mix(stalkHue,earth,.014+.496*fringe*7.41)+broken;
       let flick=mix(straw,blade,.936)+fringe*.969+.092*brushLift;
       let clover=1.-smoothstep(.082,.341,p.z+.063*spray);
       v=mix(flick,carpet,.27*clover)*mix(shade,vec3f(1.),.721*meadow+.211*rimlight)*shadow;
       let swath=cloud(vec2f(4.11*p.x+1.45*p.y,2.47*p.y+.849*p.z));
       let patchLight=smoothstep(.32,.67,swath+.06*strand);
       let tips=smoothstep(.16,.69,h+.19*flat);
       let wash=mix(rgb(0x6d9926u),rgb(0xc5e45cu),.39+.284*patchLight+.251*tips);
       v=(v-vec3f(.601,.721,.269))*.976+vec3f(.551,.708,.212);
       let tuft=mix(vec3f(.79,.896,.357),vec3f(.33,.596,.236),1.-patchLight);
       let shadeLeaf=smoothstep(.36,.57,light+.32*(strand-.53)+.18*(patchLight-.5));
       let tooth=smoothstep(.676,.888,abs(across+.075*dry));
       let glintSide=mix(-.101,.076,smoothstep(.459,.587,flat+.073*fold));
       let stroke=mix(vec3f(.287,.401,.091),tuft,shadeLeaf)+.32*glintSide*tooth;
       v=mix(v,stroke,.351+.18*tips)+vec3f(.045,.023,.051)+vec3f(.096,.109,.052)*(strand-.49);
     }
   }
 }
 if(k>=100){v=c*(.937+.081*occ);}
 if(k>=100&&p.y>6.6){
   let distance=smoothstep(8.,63.,z);
   let pigment=smoothstep(.21,.52,c.g+.31*wash+.084*grain);
   let poplar=mix(rgb(0x164332u),rgb(0x60963du),pigment);
   return mix(mix(v,poplar,.67),rgb(0x89adbeu),.24*distance);
 }
 
 return mix(v,vec3f(.737,.83,.989),smoothstep(7.,56.,z)*.563);
}
fn duskSide(d:vec3f)->f32{
 let horizon=d.xy/max(.0001,length(d.xy));
 return smoothstep(.235,.845,dot(horizon,vec2f(.98384,.17903)));
}
fn strait(d:vec3f)->f32{
 let dir=d.xy/max(.0001,length(d.xy));
 return smoothstep(.675,.943,dot(dir,vec2f(.145,-.98943)));
}
// Two banks painted on the eastern sky. The light is below the lip,
// with a fine broken razor of ochre just inside the blue pencil edge.
fn shelf(v:vec3f,point:vec2f)->vec3f{
 let q=point+vec2f(.031,.036)*(cloud(point*vec2f(9.,14.))-.52);
 let jitter=cloud(q*vec2f(37.,16.))-.5;
 let scuff=noise(q*vec2f(27.,56.))-.5;
 let pencil=noise(q*vec2f(92.,22.))-.5;
 let lobe1=length((q-vec2f(-.061,.006))*vec2f(1.03,1.))-.379;
 let lobe2=length((q-vec2f(.289,-.061))*vec2f(1.,1.31))-.348;
 let lobe3=length((q-vec2f(-.425,-.069))*vec2f(.95,1.39))-.331;
 let curl=length((q-vec2f(-.644,-.123))*vec2f(.86,1.22))-.199;
 let small=length((q-vec2f(.606,-.18))*vec2f(.77,1.34))-.179;
 let cap=min(min(curl,small),min(min(lobe1,lobe2),lobe3));
 let sole=-q.y-.239+.146*pow(abs(q.x),1.4)+.014*jitter;
 let edge=max(cap,sole)+.023*jitter+.007*pencil;
 let seam=smoothstep(-.163,-.139,cap+.062*jitter+.035*scuff+.097*q.x);
 let crown=smoothstep(-.059,-.046,cap+.016*jitter+.029*pencil);
 let edgeLight=mix(rgb(0xd9c6d1u),rgb(0xffefd8u),crown);
 var color=mix(rgb(0x8986c4u),rgb(0xc2acceu),smoothstep(-.12,.277,q.y+.199*jitter+.074*scuff));
 color=mix(color,edgeLight,seam*smoothstep(-.159,.123,q.y+.11*jitter));
 color+=.074*jitter+.047*pencil+.033*scuff;
 let ink=mix(rgb(0x33316au),rgb(0x605a8cu),.5+jitter);
 color=mix(color,ink,smoothstep(-.029,-.014,edge+.017*pencil));
 return mix(v,color,(1.-smoothstep(-.007,.008,edge))*(.938-.336*smoothstep(-.034,.001,sole)));
}
fn violetSky(d:vec3f,t:f32)->vec3f{
 let sky=mix(rgb(0x778bd6u),mix(rgb(0x304791u),rgb(0x10194fu),smoothstep(.086,.427,d.z)),smoothstep(-.035,.115,d.z));
 let m=cloud(d.xy*vec2f(2.,5.)/max(.07,d.z+.103)+vec2f(.033*t,1.));
 let moon=length(d-normalize(vec3f(-.392,1.,.418)));
 let dust=vec2f(d.x*.82+d.y*.67,d.z)*91.;
 let star=step(.993,h21(floor(dust)))*(1.-smoothstep(.0,.177,length(fract(dust)-.5)))*smoothstep(.083,.223,d.z);
 var v=mix(sky,rgb(0xa3c0f6u)*(.33+.48*(1.-smoothstep(.59,.669,m))),smoothstep(.55,.565,m)*.17*smoothstep(.009,.088,d.z)*(1.-smoothstep(.19,.52,d.z)));
 v+=vec3f(.53,.604,.87)*star+exp(-moon*7.)*vec3f(.34,.38,.51);
 let moonlit=mix(v,vec3f(1.,.943,.886),1.-smoothstep(.068,.069,moon));
 let night=mix(rgb(0x7584c7u),moonlit,smoothstep(-.049,.028,d.z));
 // Violet to pearl at sunset, facing away from the lighthouse. The two skies
 // share a zenith. Build broad runs of pigment along the horizon.
 let e=abs(d.z);
 let band=vec2f(d.x-.645*d.y,d.z);
 let edge=cloud(band*vec2f(2.67,23.)+t*vec2f(.0091,.0013));
 let fade=clamp(e+.059*(edge-.51)*smoothstep(.03,.18,e),0.,1.);
 let pale=mix(rgb(0xe6c6b9u),rgb(0x8b83afu),smoothstep(.001,.115,fade));
 let after=mix(pale,rgb(0x202f68u),smoothstep(.048,.373,fade));
 let soft=mix(after,night,smoothstep(.216,.71,e))+.032*(edge-.48);
 let veil=cloud(vec2f(d.x+.031*edge,d.z)*vec2f(4.61,15.3)+t*.006);
 let rim=smoothstep(.003,.228,fade+.056*(veil-.526));
 // Thin, dry layers of peach at the horizon, ultramarine in the zenith.
 let depth=fade+.041*(edge-.5);
 let peach=mix(rgb(0xffe4c0u),rgb(0xb294b3u),smoothstep(.001,.118,depth));
 let indigo=mix(rgb(0x776fa6u),rgb(0x203775u),smoothstep(.113,.347,depth));
 let bank=mix(peach,indigo,smoothstep(.044,.166,depth));
 let haze=vec2f(d.x+.158*d.y,d.z);
 let body=cloud(haze*vec2f(5.54,39.32)+t*vec2f(.034,.0037));
 let shape=cloud(haze*vec2f(1.693,17.11)+.277*body+t*.009);
 let fray=noise(haze*vec2f(28.,84.)+.29*edge);
 let puff=.476*body+.394*shape+.081*fray+.049*veil;
 let scatter=smoothstep(.018,.136,depth)*(1.-smoothstep(.18,.317,depth));
 let tuft=smoothstep(.556,.614,puff);
 let glow=1.-smoothstep(.006,.035,abs(.548-puff));
 let amber=vec3f(.33,.153,.037)*glow*(1.-rim);
 let blue=bank+scatter*(amber+vec3f(.236,.116,.064)*tuft)+.084*(edge-.5)+.067*(veil-.56);
 let level=strait(d)*(1.-smoothstep(.192,.442,e));
 var east=mix(mix(night,soft,duskSide(d)),blue,level);
 if(d.x>.43&&d.z>0.){
   let u=vec2f(d.y,d.z)+vec2f(-.004*t,0.);
   let coverage=smoothstep(.553,.912,d.x)*(1.-smoothstep(.378,.712,d.z));
   let warm=mix(rgb(0xffd5bfu),rgb(0x728ecau),smoothstep(.007,.156,fade));
   let cobalt=mix(warm,rgb(0x143b9au),smoothstep(.076,.359,fade));
   var skywash=cobalt+.051*(edge-.5)+.024*(veil-.5);
   skywash=shelf(skywash,(u-vec2f(.339,.165))/.152);
   skywash=shelf(skywash,(u-vec2f(.058,.088))*vec2f(-9.7,15.1));
   east=mix(east,skywash,coverage);
 }
 return east;

}
fn coast(f:Pixel,c:vec3f,n:vec3f,d:vec3f,occ:f32,z:f32)->vec3f{
 let k=f.k;let p=f.p;let t=a.eye.w;let dist=distance(a.eye.xyz,p);
 let q=vec2f(p.x+.73*p.y,p.z+.172*p.y);
 let grain=noise(q*vec2f(16.,41.))-.5;let brush=cloud(q*vec2f(2.2,5.9))-.5;
 let rim=max(0.,dot(n,normalize(vec3f(-.56,-.3,.71))));
 let lit=smoothstep(.17,.34,rim+brush*.28+grain*.062);
 let lamp=vec3f(0.,0.,10.);
 let local=1.-smoothstep(.16,2.35,length(p-lamp));
 var v=c*mix(vec3f(.41,.41,.678),vec3f(.92,.864,1.06),.37*rim+.56*lit)*(.75+.25*occ)+(.071*brush+.037*grain);
 if(k==1){v=c*.868;}
 if(k==30&&p.z>1.61&&length(p.xy)<2.03&&p.z<8.44){
  let ring=p.z*4.7+.037*brush;
  let pt=vec2f(atan2(p.y,p.x)*7.64+.5*(floor(ring)%2.),ring);
  let edge=min(fract(pt),1.-fract(pt));let grain=(h21(floor(pt))-.44)*.087;
  v+=vec3f(grain-.086*(1.-smoothstep(.024,.08,min(edge.x,edge.y))));
  v+=vec3f(.232,.16,.072)*pow(max(0.,n.x*.83-n.y*.55),6.);
 }
 if(k==47){
   let panel=onDeck(p,t);
   let uv=f.uv;
   let f=vec2f(panel.y+.22*panel.x,panel.z);
   let curve=sin(f.x*9.7+.6*sin(3.1*f.y))+brush*.321;
   let crease=smoothstep(.34,.52,curve);
   let weave=noise(f*vec2f(39.,4.2)+cloud(f*2.28))-.5;
   let light=.917+.097*crease+.036*weave+.051*brush;
   v=mix(rgb(0xf33122u),rgb(0xfff6deu),step(.65,c.g))*light;
   // Rig shadows, pressure creases and short broken seams in coordinates
   // attached to the fabric. The changing hull angle rocks the shadow.
   let across=uv.x-.5;
   let bias=.12*sin(t*2.19+uv.x*4.4)*sin(uv.y*3.14159);
   let fall=uv.y-.196-1.07*across-bias+2.*rollT(t)*across;
   let rope=1.-smoothstep(.006,.013,abs(fall+.16));
   let spar=(1.-smoothstep(.012,.034,abs(fall)-.157*max(across,0.)))*smoothstep(.049,.104,across);
   let shaft=1.-smoothstep(.023,.033,abs(across-.056-.029*uv.y-.095*bias));
   let seam=1.-smoothstep(.006,.015,min(uv.y,1.-uv.y));
   let shade=max(max(.77*shaft,spar),rope*.66*smoothstep(.069,.118,across));
   v*=1.-.077*smoothstep(.884,.963,curve)-.23*seam;
   v+=vec3f(.107,.073,.021)*(1.-smoothstep(.013,.053,abs(across+.274+.05*bias)));
   v=mix(v,v*vec3f(.51,.507,.62)+vec3f(.04,.014,.031),shade);

 }
 if(k==30&&p.y< -16.&&t<17.817&&c.b>c.g&&c.r<.14){v=rgb(0x138c8fu)*(.73+.19*lit+.19*brush+.11*grain);}
 if(k==5&&p.y < -17. && t<17.817){
  let planks=onDeck(p,t).yxz;
  let grainwood=noise(planks.xy*vec2f(34.,1.8)+cloud(planks.xy*1.1)*3.);
  let plankid=floor((planks.x+2.67)/.267);
  let knot=vec2f(fract((planks.x+2.67)/.267)-.47,fract(planks.y*.62+h21(vec2f(plankid,3.1)))-.52);
  let curl=exp(-13.*abs(knot.y)-5.7*knot.x*knot.x);
  let grainline=noise(vec2f(planks.x*60.+.42*sin(planks.y*7.+grainwood)+2.73*knot.x*curl,planks.y*2.1));
  let fleck=1.-smoothstep(.009,.023,abs(length(knot*vec2f(.44,1.6))-.081));
  let gouge=smoothstep(.663,.738,grainline+.061*grainwood);
  let pick=h21(vec2f(plankid,floor(planks.y*.62+h21(vec2f(plankid,3.1)))));
  let tone=.966+.094*grainwood-.077*gouge+.045*(grainline-.5)-(.219*fleck+.193*curl)*smoothstep(.588,.87,pick);
  let plane=smoothstep(.71,.94,n.z);
  let shadow=mix(vec3f(.49,.484,.524),vec3f(1.051,1.031,.951),mix(occ,smoothstep(.37,.57,occ),.749));
  let warmth=plane*smoothstep(.91,.94,c.r);
  v=c*vec3f(.963,.93,.814)*mix(.927+.135*grainwood,tone,plane)*shadow;
  v+=vec3f(.087,.054,.011)*warmth;
 }
 if((k==51||k==52)&&t<17.817){
   let rail=onDeck(p,t);
   let cut=noise(rail.xz*vec2f(3.,43.)+.6*noise(rail.xz*5.))-.48;
   let glint=smoothstep(-3.,1.,-rail.x);
   let glaze=.91+.083*grain+.088*brush+.071*cut+.083*glint;
   let tone=select(.70+.079*cut+.043*grain+.061*brush+.123*glint,glaze,k==51);
   v=mix(v,c*tone+.015*vec3f(1.,.5,.47),select(.35,1.,rail.y>0.));
 }
 if(k==52){
   let station=onDeck(p,t);
   let stain=cloud(vec2f(.974*station.x,station.z*21.)+.276*noise(station.xz*5.11))-.48;
   let grit=noise(vec2f(7.*station.x,station.z*117.+4.7*stain))-.5;
   let varnish=station.z+.037*stain;
   let copper=mix(rgb(0xd47736u),rgb(0xb23822u),smoothstep(-1.24,-.946,varnish));
   let toe=1.-smoothstep(.014,.065,abs(varnish+1.292));
   let glint=1.-smoothstep(.013,.038,abs(varnish+.553));
   v=mix(v,copper*(.847+.283*stain+.131*grit)+vec3f(.247,.213,.125)*(toe+glint),.782);
 }
 if(k>=100){v=c*vec3f(.976,.987,1.067);}
 if(k==53){v=c*(.845+.185*abs(n.z)+.053*brush)+vec3f(.011,.037,.084);}
 if(k==11){v=c*1.216;}
 if(k==3){v+=vec3f(.227,.118,.029)*lit;}
 if(t>=17.817){
  let fire=1.-smoothstep(.1,3.13,length(p-vec3f(-1.214,-.17,1.34)));
  if(k==5){
    let plank=select(p.yz+vec2f(0.,p.x),p.xz,p.y>1.8);
    let grainWood=noise(plank*vec2f(1.58,45.)+.94*cloud(plank*3.2));
    v=c*(.782+.153*grainWood+.19*brush)*(.82+.18*occ);
    v*=mix(vec3f(.643,.657,.876),vec3f(1.,.93,.928),smoothstep(-.73,.521,n.z-.65*n.y));
  }
  if(k==30&&abs(p.x)<.751&&p.y<.65){
    // Upholstery repeats in its own plane. Deep folds where the coat meets the back.
    let uv=p.xz+.726*p.y*vec2f(.73,1.);
    let seam=abs(abs(p.x)-.536)+.036*brush;
    let tuck=1.-smoothstep(.009,.055,seam);
    let seat=1.-smoothstep(.17,.53,length(p.xy-vec2f(-.045,-.19)));
    let backShade=1.-smoothstep(.17,.52,length((p.xz-vec2f(.12,1.219))*vec2f(1.08,.742)));
    let weave=noise(uv*vec2f(76.,114.)+.4*brush)-.52;
    let stripe=cos(uv.x*22.+brush*3.2+sin(uv.y*3.34));
    let fold=noise(vec2f(uv.x*17.+.58*sin(uv.y*6.13),uv.y*2.));
    let contact=max(seat*step(p.z,.615),backShade*step(.12,p.y));
    v=c*(.723+.231*n.z-.133*n.y+.177*fold+.248*weave+.081*stripe+.217*brush);
    let cushion=abs(p.z-.454)-.035*brush;
    let corner=abs(abs(p.x)-.488)+.029*grain;
    let join=1.-smoothstep(.005,.074,corner);
    let piping=1.-smoothstep(0.,.057,cushion);
    v*=.956-.19*join-.156*piping;
    v=mix(v,vec3f(.077,.016,.042),.28*tuck+.64*contact+.222*(1.-occ));
  }
  if(k!=42){v+=c*vec3f(.443,.182,.012)*fire+fire*vec3f(.184,.056,.023);}
  // The moon is a direction in the world. The window only masks the rays.
  if(k==42){
    let skyDir=normalize(vec3f(.489,1.,.035));
    let m=length(d-skyDir);
    let horiz=vec2f(atan2(d.x,d.y),d.z);
    let w=horiz*vec2f(13.,57.)+vec2f(.113*(t-18.),.0);
    let tissue=cloud(w*vec2f(1.521,1.137)+.46*cloud(w*1.25));
    let grit=noise(w*vec2f(12.,5.1)+tissue);
    let haze=tissue+.121*(grit-.49);
    let height=smoothstep(-.17,.15,d.z+.027*haze);
    let night=mix(rgb(0xd5a2a6u),rgb(0x122963u),height);
    let edge=vec3f(.671,.689,.88)*exp(-m*9.8);
    let blue=mix(night,rgb(0x5761adu),.48*exp(-21.*abs(d.z+.022)))+.052*(grit-.51);
    let st=horiz*vec2f(59.,63.);
    let cell=floor(st);
    let delta=fract(st)-.12-.76*vec2f(h21(cell+12.7),h21(cell-3.41));
    let star=(1.-smoothstep(.011,.053+.084*h21(cell*1.6),length(delta)))*step(.844,h21(cell));
    let moonMask=1.-smoothstep(.0374,.0386,m+.00052*(grit-.5));
    let moonColor=rgb(0xfff3cbu)+vec3f(.077,.1,.131)*(cloud(horiz*93.)-.39);
    let bright=mix(blue+edge*.61+vec3f(.799,.79,.728)*star,moonColor,moonMask);
    let glint=.115*(1.-smoothstep(.012,.039,m));
    let mists=.503*smoothstep(.464,.623,haze+.161*exp(-55.*abs(d.z+.023))-.188*height);
    let wash=mix(rgb(0x6972b3u),rgb(0xa3bddfu),smoothstep(.47,.87,haze));
    v=mix(bright,wash+.27*edge,mists)+glint;
    // A dark sliver of land and a distant maritime light, under the sill.
    let bank=cloud(vec2f(horiz.x*28.,6.11));
    let skyline=-.119+.061*bank+.009*noise(vec2f(horiz.x*137.,23.));
    let coast=1.-smoothstep(skyline-.00052,skyline+.0017,d.z);
    let channel=vec3f(.102,.14,.284)+.078*haze+.017*grit+.081*bank;
    let port=horiz*vec2f(136.,237.);
    let cellId=floor(port);
    let house=fract(port)-.09-.82*vec2f(h21(cellId-1.6),h21(cellId+7.1));
    let glimmer=1.-smoothstep(.001,.025,abs(d.z+.118));
    let villages=(1.-smoothstep(.032,.294,length(house)))*glimmer*step(.74,h21(cellId));
    let light=exp(-52.*abs(d.z+.116))*smoothstep(.47,.88,noise(vec2f(40.*horiz.x,24.)));
    let village=channel+vec3f(.98,.772,.397)*(villages+.19*light);
    let ripples=noise(horiz*vec2f(57.,736.)+vec2f(.46*t,0.))-.5;
    let highlight=exp(-27.*abs(horiz.x-.46+.037*ripples));
    let water=rgb(0x394472u)+.06*haze+.08*ripples+vec3f(.313,.356,.424)*highlight*(.479+1.3*ripples);
    v=mix(v,mix(water,village,smoothstep(-.141,-.133,d.z+.002*ripples)),coast);
    // Glass catches the reading light on the left inside edge.
    let pane=p.xz-vec2f(1.046,2.189);
    let gleam=dot(pane,vec2f(.923,-.36))-.05*d.x;
    let silver=stripe(gleam+.744,.014,.008)+.34*stripe(gleam+.658,.036,.017);
    v+=vec3f(.106,.151,.221)*silver*smoothstep(.41,.815,length(pane));
    v*=1.-.31*smoothstep(.889,.997,length(pane));
  }
  if(k==1){v=c*vec3f(.867,.915,1.107)+.014*fire;}
  if(k==60||k==61||k==65){
    let floorPlane=k==65;
    let wall=k==60;
    let uv=select(select(p.xy,vec2f(p.y,p.x+5.2485),floorPlane),p.xz,wall);
    let spacing=select(select(.233,.497,floorPlane),.313,wall);
    let coord=(uv.y-select(0.,.0035,wall))/spacing;
    let row=floor(coord);let local=fract(coord);
    let pick=h21(vec2f(row,7.77));
    let u=uv.x+9.2*pick;
    let swirl=vec2f(u,uv.y);
    let stain=cloud(swirl*vec2f(.711,2.9))-.5;
    let bristle=noise(swirl*vec2f(9.,137.))-.5;
    let dry=noise(swirl*vec2f(68.,73.))-.5;
    // Bend only the inner grain around elongated knots. Leave the joint fixed.
    let knotUV=vec2f(fract(u*.417)-.5,local-.31-.37*h21(vec2f(row,14.)));
    let knot=length(knotUV*vec2f(18.,4.23))+.072*bristle+.033*dry;
    let pith=1.-smoothstep(.186,.616,knot);
    let chance=smoothstep(.16,.61,h21(vec2f(row,floor(u*.417))));
    let eye=exp(-knot*knot*.857)*chance;
    let vgrain=local+.23*stain+.11*noise(swirl*vec2f(1.6,8.))+.394*eye*sign(knotUV.y);
    let taper=smoothstep(.02,.32,local)*(1.-smoothstep(.673,.98,local));
    let line=noise(vec2f(1.87*u,21.*vgrain+row*10.))-.5;
    let dab=noise(vec2f(3.7*u+local,4.71*vgrain+row*11.))-.5;
    let drag=.14*line+.12*dab+.092*bristle+.057*dry;
    let ink=smoothstep(.199,.397,line+.164*bristle+.22*dab);
    let gouge=.241*pith*chance+.147*eye*(.5+.5*cos(15.*knot))+.211*ink;
    let cut=local+.024*stain+.007*bristle+.009*dry;
    let join=1.-smoothstep(.002,.034,min(cut,1.-cut));
    let lip=smoothstep(.942,.968,cut)*(1.-smoothstep(.969,.985,cut));
    let split=abs(fract((u+2.7*row+.003*bristle)*.307)-.5);
    let across=1.-smoothstep(.00048,.0024,split);
    let chip=(1.-smoothstep(.021,.147,min(local,1.-local)))*smoothstep(.33,.81,noise(vec2f(6.06*u,23.*row))+.2*bristle);
    let head=length(vec2f(split*3.258-.059,spacing*(abs(local-.501)-.279)));
    let nail=1.-smoothstep(.006,.013,head+.0018*dry);
    let wash=.898+.186*(pick-.5)+drag+.325*stain-taper*gouge-.592*join-.418*across+.183*lip-.169*chip-.471*nail;
    let key=length((p-vec3f(-1.214,-.17,1.34))*vec3f(1.,.337,.91));
    let pool=exp(-.493*key*key);
    let sky=exp(-.746*length(p-vec3f(1.26,1.796,2.39)));
    let airlight=mix(vec3f(.658,.641,.821),vec3f(1.41,1.181,.96),pool);
    v=c*wash*airlight+sky*vec3f(.056,.107,.192);
    if(wall){
      let pane=length(p.xz-vec2f(1.099,2.128));
      let top=1.-smoothstep(3.44,3.954,p.z);
      let damp=1.-smoothstep(.0,.458,p.z);
      let ends=1.-smoothstep(.049,.298,abs(abs(p.x)-2.805));
      let ridge=1.-smoothstep(.012,.166,abs(p.z-.917));
      let jamb=1.-smoothstep(1.141,1.269,pane);
      let book=1.-smoothstep(.635,.972,length(max(abs(p.xz-vec2f(-1.576,1.126))-vec2f(.116,.762),vec2f(0.))));
      v*=.761+.261*top-.36*jamb-.34*ends-.26*ridge-.469*damp-.254*book;
      v+=vec3f(.093,.062,.036)*smoothstep(1.111,1.165,pane)*(1.-smoothstep(1.16,1.195,pane))*(1.-step(1.076,p.x));
    }
    if(k==61){
      let ribs=1.-smoothstep(.047,.263,abs(fract(p.x/1.276+.5)-.5)*1.276);
      v*=.84-.364*ribs;
      v+=vec3f(.078,.046,.011)*smoothstep(-.34,1.91,p.y);
    }
    if(floorPlane){
      let xy=p.xy;
      let chair=1.-smoothstep(.374,1.067,length((xy-vec2f(.046,.104))*vec2f(1.,1.08)));
      let foot=min(length((xy-vec2f(-.548,-1.014))*vec2f(.56,1.46)),length((xy-vec2f(.242,-.846))*vec2f(.63,1.29)));
      let tables=min(length(xy-vec2f(-1.214,-.17)),length(xy-vec2f(1.253,-.575)));
      let post=length(abs(xy)-vec2f(.59,.35));
      let near=1.-smoothstep(.026,.14,foot);
      let contact=.456*chair+.53*near+.56*(1.-smoothstep(.221,.416,tables))+.48*(1.-smoothstep(.05,.172,post));
      let warm=exp(-1.26*length(xy-vec2f(-1.214,-.37)));
      let cool=1.-smoothstep(.417,2.23,length((xy-vec2f(1.956,1.42))*vec2f(.76,.54)));
      v=v*(vec3f(.862,.79,.846)+.145*(1.-smoothstep(-2.16,-.12,xy.y)))+vec3f(.181,.104,.047)*warm+vec3f(.092,.103,.171)*cool;
      v*=max(.178,1.-contact)*(1.-.53*smoothstep(1.29,1.784,p.y));
    }
    v*=.77+.23*occ;
  }
  if(k==62||k==63){
    let glaze=.19*noise(q*vec2f(38.,3.4))+.074*grain;
    let ink=1.-smoothstep(.0,.081,abs(fract((p.z-.452)/.7+.5)-.5)*.7);
    v=c*(.721+.163*n.z-.105*n.y+.124*brush+glaze-.218*ink)*(.742+.258*occ);
    v*=vec3f(1.,.904,.886);
    v+=vec3f(.112,.042,.019)*fire;
  }
  // Side light falls across the boards and catches the enamel. Contact
  // shade on the table is independent of the directional shadow map.
  if(k==64){
    let edge=pow(1.-abs(dot(n,d)),3.);
    let ringline=stripe(p.z-.953,.007,.0037)+.79*stripe(p.z-.931,.003,.002);
    let band=smoothstep(.27,.41,-n.x-.267*n.y);
    let high=pow(max(0.,dot(n,normalize(vec3f(-.584,-.73,-.09)))),27.);
    v=mix(c,rgb(0x335372u),ringline);
    v*=mix(vec3f(.5,.562,.806),vec3f(1.12,.973,.846),.28+.42*band-.19*n.y);
    v+=vec3f(.25,.164,.074)*high+.083*edge+.019*brush;
    v*=.864+.136*smoothstep(.73,.813,p.z);
  }
  if(k==5&&p.z>.64&&p.z<.704&&n.z>.56){
    let ar=length(p.xy-vec2f(1.253,-.575));
    let needle=length((p.xy-vec2f(1.387,-.514))*vec2f(.81,1.49));
    let mug=1.-smoothstep(.164,.313,ar);
    let cup=1.-smoothstep(.09,.297,needle);
    let glow=length(p.xy-vec2f(-1.214,-.17));
    let knot=noise(p.xy*vec2f(4.9,89.)+.84*cloud(p.xy*6.2))-.5;
    let light=1.-smoothstep(.21,.556,glow);
    let shade=(1.-smoothstep(.118,.231,glow));
    v=v*(1.-.33*mug-.26*cup-.4*shade+.17*knot)+vec3f(.329,.196,.076)*light;
  }
  if(k==5&&p.z>1.1&&p.y>1.4&&p.y<1.81){
    let r=length(p.xz-vec2f(1.046,2.189));
    v=v*.855+vec3f(.122,.126,.198)*(1.-smoothstep(.03,.69,r));
  }
  if(k==30&&abs(p.x)<.754&&p.y<.65){
    let vo=1.-smoothstep(.024,.173,length((abs(p.xy)-vec2f(.61,.37))*vec2f(1.,1.04)));
    v=v*mix(vec3f(1.034,.994,.937),vec3f(.724,.836,1.254),smoothstep(-.38,.621,p.x));
    v*=.926+.103*occ-.106*vo;
  }
  if(k==65){
    let footKey=exp(-.91*length((p.xy-vec2f(-1.172,-.831))*vec2f(.82,.722)));
    let lampBase=1.-smoothstep(.218,.54,length((p.xy-vec2f(-1.12,.048))*vec2f(1.1,.862)));
    let legs=1.-smoothstep(.002,.123,length((p.xy-vec2f(-.532,-.964))*vec2f(.43,1.13)));
    v*=1.-.191*lampBase-.24*legs;
    v+=vec3f(.267,.146,.032)*footKey*(1.-.88*lampBase)*(.432+.568*occ);
  }
  // Scatter just around the lamp shade along unobstructed rays.
  let lampRay=vec3f(-1.214,-.17,1.302)-a.eye.xyz;
  let beamLen=dot(d,lampRay);
  let distLamp=length(d*beamLen-lampRay);
  let amber=exp(-3.21*distLamp)*smoothstep(beamLen-.37,beamLen+.12,dist);
  v+=vec3f(.515,.282,.097)*amber;
  if(k>=100){v=c*vec3f(1.067,.939,.84);}
  return v;
 }
 if(k==46){
    let far=smoothstep(.28,.46,c.r);
    let plane=vec2f(p.x+.83*p.y+.63*p.z, p.z);
    let scuff=cloud(plane*vec2f(.57,.29))-.5;
    let stroke=noise(plane*vec2f(2.98,.54))-.5;
    let tint=smoothstep(-.32,.25,n.x*.56+n.y*.31+scuff*.4);
    let height=p.z+.88*scuff+.29*stroke;
    let frost=smoothstep(.53,.596,n.z+.22*scuff+.066*stroke)*smoothstep(1.35,4.73,height);
    let fog=1.-smoothstep(-.11,3.08,p.z+.69*scuff);
    let side=mix(rgb(0x242b82u),rgb(0x323fadu),tint);
    v=mix(side,rgb(0x516fe8u),.56*far+.19*fog);
    v=mix(v,rgb(0x85bdffu),frost*(.36+.37*far));
    v+=vec3f(.038*scuff+.017*stroke+.019*brush+.016*grain);
 }
 if(k==48){
   let uv=vec2f(p.y+.42*p.x,p.z);
   let broad=cloud(uv*vec2f(.69,1.58))-.48;
   let mark=noise(uv*vec2f(5.8,1.12)+.782*broad)-.49;
   let light=smoothstep(-.41,.373,n.z-.45*n.y+.39*broad+.21*mark);
   v=c*mix(vec3f(.62,.69,.78),vec3f(1.2,1.15,1.09),light)+.113*broad+.051*mark;
   v+=vec3f(.243,.311,.423)*smoothstep(.56,.85,n.z-.51*n.y+.22*broad);
   v=mix(v,vec3f(.89,.893,1.),.247*(1.-smoothstep(.16,2.85,p.z))+.042);
   v=mix(v*vec3f(.623,.521,.66),rgb(0x9b84bdu),.247+.095*mark);
   v+=vec3f(.239,.133,.061)*smoothstep(.51,.836,n.z-.37*n.y+.28*broad+.103*mark);
 }
 if(k==41){v=mix(rgb(0x5797b0u),rgb(0x9de6f1u),.85*abs(dot(d,n)));}
 if(k==43){v=rgb(0x4d7182u);}
 if(k==98){v=violetSky(d,t);}
 else if(k!=41&&k!=43){v+=c*vec3f(.572,.308,.054)*local;v+=vec3f(.176,.075,.017)*local;}
 // The milky layer is shallow. A long ray tangent to the water goes blue
 // before the cliffs above it, while the deck in the foreground stays clear.
 let mist=.37+.63*(1.-smoothstep(-.15,3.73,p.z+.34*brush));
 let highFog=smoothstep(9.,67.,dist);
 let lowFog=smoothstep(5.5,32.,dist);
 let horizon=1.-smoothstep(.01,.226,abs(d.z));
 let salt=mix(vec3f(.148,.213,.486),vec3f(.483,.691,.965),mist*horizon);
 if(k!=98&&k!=40){v=mix(v,salt,.197*highFog+.298*lowFog*mist);}
 if(k==46){
   v=mix(v,rgb(0xb997a5u),duskSide(d)*(.14+.537*(1.-smoothstep(.1,6.,p.z))));
   let bank=strait(d);
   let slope=vec2f(p.x+.388*p.z+.49*p.y,p.z);
   let stria=cloud(slope*vec2f(1.29,.41))-.533;
   let cut=noise(slope*vec2f(3.55,.911))-.48;
   let cliffs=smoothstep(.035,.24,stria+.354*cut+.131*n.x)*smoothstep(1.44,6.29,p.z);
   let fog=1.-smoothstep(-1.9,5.21,p.z+.671*stria+.325*cut);
   let hazy=mix(v*vec3f(.87,.819,.793)+vec3f(.126,.13,.161),rgb(0x9cc3f3u),.12+.513*cliffs);
   // Broken shelves carry irregular rim light. Pigment follows the local rock face.
   let inset=vec2f(p.x-.22*p.y-.467*p.z,p.z);
   let fan=cloud(inset*vec2f(.588,.497));
   let ledge=cloud(inset*vec2f(1.759,1.033)+vec2f(.536,.624)*fan);
   let notch=noise(inset*vec2f(4.16,2.789)+.617*ledge);
   let rake=clamp(.19*n.x+.27*n.z+.27*stria+.307*cut+.61*fan+.26*ledge+.119*notch-.18,.0,1.);
   let pale=smoothstep(.674,.791,rake)*smoothstep(3.36,6.69,p.z+fan);
   let brushRock=mix(hazy*vec3f(.905,.924,.937),rgb(0xb9d6ffu),.50*pale+.062*notch);
   let under=mix(brushRock,rgb(0x535888u),.183*(1.-smoothstep(.22,2.68,p.z)));
   let mass=mix(under*vec3f(.65,.6,.77),rgb(0x45498bu),.174);
   let coastLight=smoothstep(.378,.729,cliffs+.486*fan+.33*stria+.437*cut);
   let drape=cloud(vec2f(p.x*.19-.088*p.z,p.z*.22+p.y*.077));
   let rockline=smoothstep(.46,.651,drape+.106*ledge+.097*stria);
   let ridgeLight=vec3f(.135,.093,.06)*(.259+.741*rockline)*coastLight*smoothstep(.64,4.27,p.z);
   let blue=mix(mass+ridgeLight+vec3f(.039,.053,.077)*rockline,rgb(0xddb8c9u),.102+.455*fog);
   v=mix(v,blue,bank);
 }
 // Deck lantern glow stays attached to the changing height of the bow.
 let wick=bowWick(t);
 let fromWick=wick-a.eye.xyz;
 let alongWick=clamp(dot(fromWick,d),0.,dist);
 let falloff=length(fromWick-alongWick*d);
 v+=vec3f(1.,.487,.118)*(.463*exp(-falloff*3.78)+.42*exp(-falloff*9.3))*(1.-smoothstep(8.,34.,dist));
 if(k==5||k>=100){v+=vec3f(.242,.133,.047)*exp(-1.16*length(p-wick));}
 let w=a.eye.xyz-lamp;
 let eyeLine=clamp(-dot(w,d),0.,dist);
 let halo=length(w+d*eyeLine);
 let goldlight=vec3f(1.,.676,.289);
 v+=goldlight*select(.655,.236,k==41||k==43)*exp(-halo*1.78)*smoothstep(-1.1,0.,dist+dot(w,d));
 var fog=0.;var direct=0.;
 for(var j=0;j<2;j++){
   let theta=-1.57079633+(t-2.-.64*f32(j))*(6.2831853/2.04);
   let r=normalize(vec3f(cos(theta),sin(theta),-.424));
   let dr=dot(d,r);
   let s=clamp((dot(w,r)*dr-dot(w,d))/max(.0001,1.-dr*dr),0.,dist);
   let diff=w+d*s;let h=dot(diff,r);
   let radial=length(diff-r*h)/(.32+.082*max(0.,h));
   let column=.56*(1.-smoothstep(.746,1.09,radial))+.44*exp(-1.4*radial);
   let energy=column*smoothstep(.65,1.13,h)*(1.-smoothstep(27.,43.,h));
   fog+=energy*(.49+.13*pow(abs(dr),7.));
   let along=dot(p-lamp,r);
   let e=length(p-lamp-r*along)/(.38+.126*max(0.,along));
   direct+=smoothstep(1.,4.,along)*(1.-smoothstep(.38,1.25,e));
 }
 if(k==40){v=bayWater(p,n,d,t,dist,occ,direct,fog);}
 else if(k==98){v+=goldlight*fog*(1.-.887*duskSide(d));}
  else if(k>=100||k==1||k==41||k==43){v+=vec3f(.30,.186,.032)*direct*c+.116*fog*goldlight;}
 else if(p.y< -16.&&k!=11){
   v+=goldlight*(fog*.37+.29*direct)*(.27+.73*c);
 }else{v+=goldlight*(fog*.39+.21*direct);}
 return v;
}


// Two winds cross in the inlet. Keep pigment registered to the world,
// including when the eye rises rapidly from the skiff to the lookout.
fn bayWater(p:vec3f,n:vec3f,d:vec3f,t:f32,dist:f32,occ:f32,direct:f32,fog:f32)->vec3f{
 let u=p.x+.028*t;
 let v=p.y+.244*t;
 let lee=smoothstep(4.2,11.,length(p.xy))*smoothstep(2.9,10.,length(p.xy+vec2f(0.,19.)));
 let swell=.058+.421*lee*(1.-.79*smoothstep(12.,29.,p.x));
 let hill=clamp(p.z/swell,-1.,1.);
 let edge=noise(vec2f(u*.72,v*1.38))-.5;
 let brine=cloud(vec2f(.51*u,v*.956)+.394*edge)-.5;
 let chop=noise(vec2f(.96*u-.273*v,3.24*v+brine+.44*edge))-.5;
 let rub=noise(vec2f(4.3*u,14.6*v)+2.6*brine+.344*chop)-.5;
 let tone=.57*hill+.77*n.y-.362*n.x+.384*brine+.18*chop+.07*rub;
 let bank=smoothstep(-.425,.317,tone);
 let plane=smoothstep(.032,.131,tone);
 let rim=smoothstep(.417,.531,tone+.12*chop);
 let fade=1.-smoothstep(19.,46.,dist);
 let angle=abs(d.z);
 let skimming=1.-smoothstep(.034,.255,angle);
 let seaward=max(strait(d),duskSide(d));
 let blue=seaward*(1.-smoothstep(.14,.77,angle));
 var col=mix(rgb(0x17206bu),rgb(0x3347aau),.61*bank+.39*plane);
 col+=vec3f(.03,.121,.148)*rim+vec3f(.091,.126,.174)*brine;
 let chalk=abs(dot(d.xy,vec2f(.931,.365))+.33*dot(n.xy,vec2f(.931,.365))+.091*brine+.046*chop);
 let glimmer=(1.-smoothstep(.012,.285,chalk))*smoothstep(.22,.71,d.y);
 col+=vec3f(.143,.219,.263)*glimmer*(.217+.628*plane+.324*rim);
 let light=smoothstep(.165,.53,.57*bank+.602*chop+.162*brine+.081*rub+.27*skimming);
 let crest=smoothstep(.218,.392,chop+.122*brine+.031*rub);
 let stroke=smoothstep(.117,.241,brine+.262*chop+.047*rub);
 let glass=mix(rgb(0x1265c6u),rgb(0x49c4fcu),light);
 let pale=mix(glass,rgb(0xe3fcffu),clamp((.433*crest+.562*stroke+.208*rim)*fade+.56*skimming,.0,1.));
 col=mix(col,pale,blue);
 col+=.047*chop+.016*rub*fade;
 let sun=1.-smoothstep(.022,.259,abs(d.x-.122+.067*edge+.155*n.x));
 col=mix(col,rgb(0xffe1bfu),blue*strait(d)*sun*skimming*(.519+.361*crest));
 let skylight=mix(rgb(0x626abdu),rgb(0xe6fcffu),seaward);
 col=mix(col,skylight,(1.-smoothstep(.016,.12,angle))*smoothstep(9.,48.,dist));
 let rail=onDeck(p,t);
 let stern=(rail.x-.55)/3.93;
 let prow=(rail.x-.55)/6.68;
 let size=2.67*max(0.,1.-select(.31*stern*stern,prow*prow,rail.x>.55));
 let beam=size*(.967-.083*clamp((-rail.z-.5)/1.296,0.,1.)-.403*max(0.,(-rail.z-1.796)/.595));
 let gap=max(abs(rail.y)-beam,max(-rail.x-3.38,rail.x-7.23));
 let scuff=gap+.128*edge+.208*chop+.093*rub;
 let draw=1.-smoothstep(.093,1.56,scuff);
 col=mix(col,rgb(0x133376u),.682*draw);
 let lace=(1.-smoothstep(.022,.129,abs(scuff-.139)))*smoothstep(-.382,.13,chop+.223*edge);
 let wash=1.-smoothstep(.056,.504,abs(scuff-.193));
 let lather=wash*smoothstep(-.117,.32,.655*chop+brine+.458*rub);
 col=mix(col,rgb(0x75d6ffu),.756*wash);
 col=mix(col,rgb(0xf1ffffu),clamp(lace+.92*lather,0.,1.));
 // Very close to the rail the eye catches the pale sky beyond it.
 // Narrow paths of reflected light follow small cross ripples.
 let under=(1.-smoothstep(1.43,3.17,a.eye.z))*smoothstep(-1.3,.14,rail.y)*(1.-smoothstep(3.,7.,gap));
 let ink=cloud(vec2f(2.3*u,6.7*v+.49*edge+.45*brine))-.5;
 let flakes=noise(vec2f(5.68*u+v,11.7*v-1.3*edge+1.67*ink+.143*t))-.5;
 let silver=smoothstep(.106,.31,ink+.21*flakes+.167*chop+.31*hill);
 let sky=mix(rgb(0x1b86dau),rgb(0x58c5ffu),smoothstep(-.317,.071,ink+.178*chop+.24*hill));
 let streaks=mix(sky,rgb(0xd8faffu),.624*silver+.18*smoothstep(.243,.37,flakes+.3*ink));
 let glinting=mix(streaks,rgb(0x2465a7u),.82*(1.-smoothstep(.062,.394,scuff)));
 let fleck=smoothstep(.13,.33,ink+.143*chop+.39*flakes);
 let bubbles=(1.-smoothstep(.04,.149,abs(scuff-.42+.193*ink+.107*flakes)))*fleck;
 col=mix(col,glinting,under*.964*(1.-.935*wash));
 col=mix(col,rgb(0xfaffffu),under*clamp(.831*bubbles+.86*wash*fleck,.0,1.));
 let gold=1.-smoothstep(.131,.943,abs(rail.x+3.28+.53*brine+.427*chop));
 col+=vec3f(.516,.215,.074)*gold*(1.-smoothstep(1.3,3.6,abs(rail.y)))*crest;
 let rocks=abs(length(p.xy)-5.51+.32*chop+.646*brine);
 col+=vec3f(.263,.366,.416)*(1.-smoothstep(.047,.524,rocks))*(.41+.62*light);
 col*=1.-.196*(1.-occ)*(1.-under);
 let hit=direct*(.51+.317*light+.251*crest+.18*stroke);
 let ray=fog*(1.-.68*blue);
 col+=vec3f(1.,.713,.29)*(.887*hit+1.243*ray);
 return col;
}
