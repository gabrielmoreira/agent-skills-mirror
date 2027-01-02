// Breakers, first arrival clocks for two incident fronts. RG and BA are
// independent unsigned 16-bit integers. Never blend across byte boundaries.
uniform vec4 shore;
uniform bool littoral;
uniform vec4 lens_grid;
uniform float lens_period;

vec4 ray_at(vec2 q,float index) {
    vec2 column=vec2(mod(index,lens_grid.z),floor(index/lens_grid.z));
    vec2 pixel=mod(floor(q),lens_grid.xy)+lens_grid.xy*column;
    return texelFetch(surface_tex,ivec2(pixel+vec2(0.,extent.y+shore.w*2.)),0);
}

vec4 ray_ink(vec2 q) {
    if (lens_period<=.0) {return vec4(.25,.25,.502,.502);}
    float f=fract(time/lens_period)*lens_grid.w;
    return mix(ray_at(q,floor(f)),ray_at(q,mod(floor(f)+1.,lens_grid.w)),fract(f));
}
vec4 shore_cell(vec2 at, vec2 tile) {
    vec2 cell = clamp(floor(at), vec2(0.), shore.zw-1.);
    return texelFetch(surface_tex,ivec2(cell+vec2(0.,extent.y)+tile*shore.zw),0);
}

float word16(vec2 q){
    return dot(round(q*255.),vec2(256.,1.));
}

vec4 surf_ink(vec2 q, vec2 p, vec3 base, vec3 surface, float water, float day,
              float ember, vec2 orb, out vec3 fluorescence, out float overlay) {
    fluorescence=vec3(0.);
    overlay=0.;
    vec4 soundings=shore_cell(q,vec2(1.,0.));
    float reach=word16(soundings.rg)/16.-512.;
    float energy=soundings.b;
    float amount=soundings.a;
    if(amount==0. || reach< -44.) {
        return vec4(surface,water);
    }
    vec4 sea=shore_cell(q,vec2(0.));
    vec2 first=vec2(word16(sea.rg),word16(sea.ba))/512.;
    vec4 scratch=shore_cell(q,vec2(1.,1.));
    float reef=littoral?(round(scratch.a*255.)-128.)*.25:32.;
    if (littoral) {scratch.a=.5+.612*(cell_rand(floor(q))-.5);}
    float gust=sat((abs(air.x)-.27)*.73+.61*wet.x);
    vec2 age=vec2(time)-first;
    float group=sin(age.x*.486+1.6*scratch.r)*.68+cos(age.y*.693)*.32;
    float a=age.x*1.785+group*.56+scratch.r*1.65+scratch.g*.66;
    float b=age.y*2.88+scratch.r*1.68+scratch.g*.62;
    float gravity=cos(a);
    float chop=cos(b);
    float run=clamp(reach,-25.,15.);
    float pace=.077*run;
    float crest=cos(a-pace);
    float tide=4.8*sin(hour*.523599-.53);
    float spread=1.+.27*group+.49*gust;
    float film=reach+tide+spread*(10.7*crest+3.1*cos(b-1.08*pace)+3.6+1.19*group)
                   +(scratch.b-.5)*3.1+(scratch.a-.5)*1.7;
    vec2 surge=vec2(2.7*sin(b)+2.6*sin(.38*transport),5.1*sin(a-.5)+1.4*sin(b));
    vec4 bubbles=shore_cell(q+surge,vec2(1.));
    if(littoral) {bubbles.a=.5+.612*(cell_rand(floor(q+surge))-.5);}
    float shell=step(.0,film);
    float damp=floor(4.01*smoothstep(-29.,-21.,reach+tide+scratch.g*4.2+gust*4.))*.25;
    vec3 sand=mix(base,vec3(.959,.797,.574)*(.92+floor(scratch.g*7.)*.022),water);
    vec3 terra=mix(sand,sand*vec3(.67,.61,.59)+vec3(.023,.055,.134),.94*damp);
    terra+=vec3(.07,.047,.081)*damp*(1.-smoothstep(-2.,14.,film));
    vec2 warp=vec2(sin(q.y*.032+sin(q.x*.023))*6.,6.*cos(q.x*.014))+(scratch.rg-.5)*vec2(19.,5.);
    vec4 caustic=ray_ink(q+warp);
    vec2 bend=vec2(sin(b+scratch.r)*1.7,sin(a+scratch.g)*1.6)+2.7*(scratch.gb-.5);
    vec2 displacement=round(bend+(caustic.ba-.502)*17.);
    vec4 bed=shore_cell(q+displacement,vec2(0.,1.));
    float deep=bed.a;
    float lagoon=1.-smoothstep(.2,.87,deep);
    vec3 color=mix(surface,bed.rgb*vec3(.74,1.,1.22),.56-.24*deep);
    vec3 wash=mix(terra*.83+vec3(.016,.14,.133),vec3(.184,.699,.676),floor(6.*smoothstep(-2.,39.,film))/6.);
    // The true waterline moves over the intertidal paint on both sides.
    color=mix(wash,color,floor(6.*smoothstep(7.,47.,reach))/6.);
    color*=vec3(.95,.969,1.);
    float flux=mix(caustic.r,caustic.g,smoothstep(.15,.43,deep));
    float focused=floor((flux-.22)*7.15)*.158;
    float bright=smoothstep(.0,28.,film)*(1.-smoothstep(.41,.89,deep))*(.33+.67*day)*(1.-.86*air.y);
    color+=bright*focused*vec3(.225,.227,.157);
    color+=bright*step(.784,flux)*vec3(.17,.142,.08);
    // The projected median depth is shallower than the bed. The surface
    // energy and travelling caustics cross the skin, foam stays above it.
    vec4 animal=below_water(p-camera,.33*displacement);
    color=immersed(color,animal,focused,day*(1.-.78*air.y));
    float peak=mod(a+.35*sin(b)+2.1,6.2831853)-2.1;
    float ridge=floor(4.01*exp(-sq((peak+.07)*2.4)))*.25;
    float roll=floor((gravity*.54+chop*.24+scratch.g-.53)*4.)*.25;
    color+=vec3(-.037,.057,.058)*roll+vec3(.078,.149,.143)*ridge;
    float trough=floor(3.43*exp(-sq((peak+.49)*4.7)))/3.;
    color-=vec3(.048,.104,.074)*trough*(.52+.48*lagoon);
    // A compact rolling lip, torn foam, then an older trail of bubbles.
    float unstable=energy*1.24+.19*chop+.14*group+.31*gust;
    float span=mix(.055,.175,lagoon)*(.96+.32*unstable);
    float foam_phase=peak+(bubbles.b-.5)*span*2.+(scratch.a-.5)*.084;
    float crack=1.-smoothstep(span*.54,span*1.2,abs(foam_phase));
    float breaking=smoothstep(.235,.553,unstable-.38*deep+.14*lagoon)*smoothstep(1.,11.,film);
    float fold=breaking*crack;
    float tail=exp(-max(.0,foam_phase)*1.78)*smoothstep(-.05,.14,foam_phase);
    float vein=abs(bubbles.g*.72+bubbles.b*.31-.513+.04*sin(b+1.36));
    float lace=1.-smoothstep(.032,.067,vein);
    float grain=step(.677,bubbles.a)*.32+step(.71,scratch.b)*.4;
    float froth=tail*breaking*(.24+lace*.51+grain);
    float line=smoothstep(-.13,.34,film)*(1.-smoothstep(1.4,2.4+gust*1.9,film));
    float runout=smoothstep(-1.,1.,film)*(1.-smoothstep(.0,17.+gust*11.,film));
    float edge=max(line,runout*(.29+lace*.64+grain*.78));
    float churn=0.;
    if (reef<25.) {
        // The signed contour is extracted from the foot of the drawn rocks.
        // Set-up has a short rise, a longer draining tail and a second
        // reflected front which travels back out over the submerged lip.
        float g0=shore_cell(q-vec2(0.,2.),vec2(1.)).a;
        float g1=shore_cell(q+vec2(0.,2.),vec2(1.)).a;
        float approach=smoothstep(-.78,.41,(g1-g0)*15.94);
        float lag=peak-.18-.129*reef;
        float hit=exp(-sq(lag*mix(3.2,1.3,step(.0,lag))));
        float bore=step(.0,reef)*exp(-sq((lag-.41-.092*reef)*3.2))*(1.-smoothstep(4.,24.,reef));
        float w=reef+1.19+tide*.28+(.72+.81*gust)*hit*(8.4+5.6*energy);
        w+=chop*.89+(bubbles.b-.5)*3.8+(scratch.a-.5)*1.8;
        float within=smoothstep(-1.3,.25,w);
        float contact=(1.-smoothstep(.0,4.+hit*9.,w))*within;
        float core=(1.-smoothstep(.0,2.1,w))*within;
        float bubbly=.42+.41*lace+.61*grain;
        float ravel=(1.-smoothstep(-2.,15.,reef))*within*(.47+hit*.72);
        churn=sat(max(1.34*core,max(bubbly*contact,.87*bore*bubbly))+.52*ravel*lace);
        churn*=.17+.83*approach;
        overlay=approach*max(within*(1.-smoothstep(0.,2.8,reef)),churn);
        color=mix(color,vec3(.18,.767,.797),.47*ravel+.24*bore);
        if (approach<.1) {overlay=0.;}
        color+=vec3(.037,.162,.169)*bore;
        edge=max(edge,churn);
    }
    float white=sat(max(edge,max(fold,froth)))*shell;
    white=floor(white*5.+.48)/5.;
    float reflection=exp(-abs(orb.x-p.x+78.*(bubbles.g-.5))*.013);
    color+=reflection*(.08+.08*chop+step(.79,scratch.b)*.13)*mix(vec3(.84,.9,.72),vec3(1.,.51,.173),ember);
    // Air mixed into the face of the wave loses the dark bed first.
    color=mix(color,vec3(.49,.91,.856),.22*ridge*breaking+.26*runout);
    // A one-pixel rolled face, soft broken facets at the back, and a
    // short dry shadow under the advancing tip.
    float shade=step(-1.61,film)*(1.-shell);
    float low=step(-.074,foam_phase+span)*(1.-step(.015,foam_phase+span));
    terra*=1.-vec3(.19,.21,.157)*shade;
    color-=vec3(.109,.192,.178)*breaking*low;
    color=mix(terra,color,shell);
    vec3 cream=mix(vec3(.99,1.,.884),vec3(.812,.998,1.),deep);
    color=mix(color,cream,white);
    float plankton=shell*max(lagoon,.79*churn)*sat(.74*white+.35*runout+.22*ridge*breaking+.58*churn);
    float spark=step(.68,bubbles.a)+.64*step(.81,scratch.a);
    fluorescence=(1.-day)*amount*vec3(.054,.677,.593)*plankton*(.54+spark*.8);
    if(day < .98 && shell > .5) {
        vec2 drift = vec2(1.7*sin(a),.92*sin(b)) + (bubbles.gb-.5)*vec2(4.,2.);
        vec2 waterline=(p+drift-tide_grid.xy)/tide_grid.zw;
        float burst=max(0.,texture(tide_tex,waterline).g*2.008-1.008);
        float glimmer=smoothstep(.04,.64,burst);
        float flash=step(.73,bubbles.g*.48+scratch.a*.77+.11*burst);
        float flecks=step(.74,bubbles.a+.13*glimmer);
        fluorescence+=(1.-day)*amount*glimmer*vec3(.049,.766,.802)*
                      (.18+.25*flash+.21*flecks+.74*flecks*flash);
    }
    return vec4(mix(surface,color,amount),mix(water,shell,amount));
}
