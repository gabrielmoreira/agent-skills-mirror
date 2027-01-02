// Light a stroke by address. Interpolate the artist's RGB keys, never addresses.
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D swatches : filter_nearest, repeat_disable;
uniform vec3 exposure;
uniform vec4 air;
uniform vec4 water;
uniform vec4 seasons;
uniform vec2 disc;
uniform vec2 screen_size;
uniform float cursor;
uniform bool below;
uniform int wicks;
uniform vec4 sources[8];  // projected x, y, radius, brightness
uniform vec4 colours[8];  // flame, plane depth
uniform vec4 grounding[8]; // contact, reflected y, vertical ratio, stretch
uniform int study;
varying vec4 attributes;
uniform sampler2D salt : filter_linear, repeat_enable;
uniform vec4 jets[8];  // mouth, height, aperture
uniform vec4 inkwells[8]; // palette strip, spray, opacity

float air_noise(vec2 coordinate) {
    return texture(salt,(coordinate+.5)/256.).r-.5;
}

#include "season.gdshaderinc"

// Curl two counter-rotating eddies around each parcel before looking up the
// density bands. The carrier moves up the flue and the signed wind bends it.
vec2 vapour(vec2 pos, vec4 jet, float spray) {
    float h = jet.y-pos.y;
    float q = clamp(max(h,0.)/jet.z,0.,1.);
    float t = cursor;
    float v = mix(25.,15.,spray);
    float x = pos.x-jet.x;
    float eddy = sin(t*1.12-.061*h+jet.x)+.58*sin(t*2.7-h*.099);
    float slide = air.x*(q*q*.87+q*.17)*jet.z;
    x -= slide+eddy*sqrt(q)*mix(12.,3.,spray);
    float radius = jet.w+jet.z*(.21+.068*eddy)*pow(q,1.14);
    float ty = h-t*v;
    vec2 g = vec2(x,ty);
    vec2 cell = vec2(air_noise(g*.063),air_noise(g*.058+42.));
    float whorl = mix(3.2,15.,q)*air_noise(vec2(.13*x,.069*ty));
    g += vec2(cell.y,-cell.x)*(7.+14.*q);
    g += vec2(cos(.31*g.y),sin(.4*g.x))*whorl*.57;
    float coarse = air_noise(g*vec2(.073,.051));
    float detail = air_noise(g*.142)+.47*air_noise(g*.233)+.21*air_noise(g*.39);
    float lift = air_noise(vec2(.04*jet.x,ty*.044));
    float pulse = .9-.46*q+.33*lift;
    float dx = x/radius;
    float density = pulse-dx*dx+.64*coarse+.39*detail;
    density -= spray*q*.72;
    float cap = mix(.84,.72,spray)*smoothstep(.0,.85,density)*(1.-smoothstep(.51,1.,q));
    cap *= smoothstep(-3.,.5,h);
    float edge = .48*(1.-smoothstep(.1,.53,density));
    float color = 2.7+1.6*dx+2.6*coarse+detail+edge+spray*1.31;
    return vec2(clamp(floor(color+.5),0.,7.),floor(cap*9.+.5)/9.);
}

// Where reflected rays fold back on each other, brighten a narrow band
// of paint. H holds the unique entries of the wave Hessian. The small
// capillary system shares the local surface with impacts in the wake.
uniform sampler2D tide_tex : filter_linear, repeat_disable;
uniform vec4 tide_grid;
uniform vec2 world_eye;

vec3 curvature(vec2 x, vec2 k, float amplitude, float phi) {
    return amplitude*sin(dot(x,k)+phi)*vec3(k.x*k.x,k.x*k.y,k.y*k.y);
}
float return_light(vec2 pos,float line) {
    float rise = below ? (pos.y-line)*1.13 : line-pos.y;
    if (rise < -1. || rise > 72.) {return 0.;}
    vec2 slip = vec2((pos.x-disc.x)*.00075,.35+exposure.z*.29);
    vec2 world = vec2(pos.x,line)+world_eye+slip*rise;
    vec2 uv0 = (world-tide_grid.xy)/tide_grid.zw;
    vec2 d = vec2(3.2,0.)/tide_grid.zw;
    vec2 e = vec2(.0,3.2)/tide_grid.zw;
    float low = texture(tide_tex,uv0).r-.502;
    float dx = texture(tide_tex,uv0+d).r+texture(tide_tex,uv0-d).r-1.004-2.*low;
    float dy = texture(tide_tex,uv0+e).r+texture(tide_tex,uv0-e).r-1.004-2.*low;
    vec2 g = vec2(world.x,.79*world.y+rise*.86)*mix(1.71,.89,smoothstep(.33,.86,attributes.r));
    float k = cursor;
    vec2 u = g+vec2(.73*drift,0.);
    float curl = air_noise(g*vec2(.031,.082)+vec2(.19*k,-.44*k));
    u += vec2(3.4*curl+17.*low,1.3*curl+8.*low);
    vec3 H = curvature(u,vec2(.16,.364),.156,-2.36*k);
    H += curvature(u,vec2(-.137,.332),.198,2.25*k);
    H += curvature(u,vec2(.215,-.129),.217,-1.86*k);
    H += curvature(u,vec2(.093,.496),.071,2.94*k+1.6*curl);
    H += vec3(dx,.0,dy)*.17;
    float distance_up = 28.+.47*rise;
    vec3 deformation = vec3(1.,.0,1.)-distance_up*H;
    float jacobian = abs(deformation.x*deformation.z-deformation.y*deformation.y);
    float convergence = min(1.,.24/(.176+jacobian));
    float sheet = .26*convergence+.24*smoothstep(.12,.51,convergence)+.5*step(.693,convergence);
    float loss = exp(-rise*.043)*(1.-smoothstep(41.,71.,rise));
    return loss*(.093+sheet)*(.73+.8*curl);
}

void vertex() {
    attributes = COLOR;
}

void fragment() {
    vec2 pos = floor(SCREEN_UV*screen_size);
    vec4 mark = texture(TEXTURE, UV);
    if (attributes.g>.85 && attributes.g<.89) {
        int i = clamp(int(floor(attributes.b*255.+.5)),0,7);
        vec4 row = inkwells[i];
        vec2 key = vapour(pos, jets[i],row.z);
        mark = texelFetch(TEXTURE,ivec2(row.xy)+ivec2(int(key.x),0),0);
        mark.a *= key.y*row.w;
    }
    if (mark.a < 0.003) { discard; }
    ivec2 at = ivec2(floor(mark.rg*255.0+0.5));
    vec3 shade = texelFetch(swatches,at,0).rgb;
    vec3 evening = texelFetch(swatches,at+ivec2(256,0),0).rgb;
    vec3 day = texelFetch(swatches,at+ivec2(512,0),0).rgb;
    vec3 response = texelFetch(swatches,at+ivec2(768,0),0).rgb;
    vec3 ink = shade*exposure.x + evening*exposure.y + day*exposure.z;
    if (attributes.g>.77 && attributes.g<.81) {
        float fold = floor(attributes.b*6.+.5)/6.-.5;
        ink *= 1.+fold*.45;
        ink += vec3(.16,.098,.05)*max(0.,fold)*(evening.r+.27)*(1.-.7*exposure.x);
    }
    float depth = attributes.r;
    vec2 sky_pos = vec2(pos.x,below ? waterline-(pos.y-waterline)/.94 : pos.y)+camera;
    if (depth < .052) {
        float stars = heavens(sky_pos,1.)*exposure.x*smoothstep(.04,.51,exposure.x)
                *(1.-smoothstep(42.,177.,sky_pos.y));
        ink += vec3(.51,.68,.76)*stars*(1.-air.y);

    } else if (depth < .09) {
        ink = mix(mix(evening,day,exposure.z),shade,orbit.x);
        ink *= 1.-orbit.z*vec3(.033,.13,.24);
    }
    int channel = int(floor(mark.b*255.+.5));
    int medium = channel/16;
    float cap = float(channel-medium*16)/15.;
    vec2 local = floor(UV/TEXTURE_PIXEL_SIZE);
    if (medium>0) {
        ink = harvest(ink,medium,response,depth,cap,local,pos);
    }
    float pigment = dot(ink,vec3(.25,.62,.13));
    ink = slant(ink,medium,depth,sky_pos,pigment,response);
    float wet = water.z;
    float opening = 1.0-smoothstep(.03,.93,air.y);
    vec3 cold = mix(vec3(.47,.59,.78),vec3(.86,.95,1.),exposure.z);
    vec3 dull = mix(day*vec3(.65,.79,.87),cold*dot(day,vec3(.27,.56,.17)),.62);
    dull *= .45+.44*exposure.z+.22*exposure.y;
    vec3 cast = depth < .098 ? ink : shade;
    dull = mix(dull,cast*vec3(.67,.83,.98),.49+.15*exposure.y);
    if (medium == 6) {
        dull = ink;
    }
    ink = mix(ink,dull,air.y*(.69-.39*cap*water.w));
    if (depth < .18 && air.y > .11) {
        ink = weather_front(ink,sky_pos);
    }
    ink *= 1.0-.12*wet*(1.0-response.g)*smoothstep(.0,.45,depth);
    float reach = (.28+.72*orbit.y)*exp(-distance(pos,disc)*.0053);
    vec3 glint = exposure.x*vec3(.38,.72,.95) + exposure.y*vec3(1.,.51,.18) + exposure.z*vec3(1.,.9,.45);
    float on_edge = response.r*(.75+response.g*wet);
    float capacity = max(.0,1.0-pigment);
    float disk = 1.0-step(.098,depth);
    ink += (glint*on_edge*reach*.44+glint*pow(reach,1.52)*.082)*opening*capacity*(1.0-.82*disk);
    ink *= 1.0-.18*exposure.x*(1.-smoothstep(.0,.6,pigment));
    if (medium==6) {
        float emitter = (.51+.57*exposure.x+.32*exposure.y+.17*air.y);
        ink *= emitter;
    }
    float pulse = (.089+.317*max(0.,1.0-depth))*air.w;
    float sky_flash = .54+dot(ink,vec3(.21,.57,.11))+.41*air_noise(.013*sky_pos+drift*.48);
    float hard_flash = .46+pigment+1.23*response.g+.93*response.r;
    ink += pulse*vec3(.61,.78,1.)*(depth<.18 ? sky_flash : hard_flash);
    for (int i=0; i<wicks; i++) {
        vec4 wick = sources[i];
        vec4 key = colours[i];
        vec4 floor_line = grounding[i];
        vec2 delta = pos-vec2(wick.x,below ? floor_line.y : wick.y);
        delta.y /= below ? floor_line.z : 1.;
        float falloff = length(delta / vec2(floor_line.w,1.)) / wick.z;
        float reach_lamp = 1.-smoothstep(.01,.13,abs(depth-key.w));
        float warmth = pow(max(.0,1.-falloff*.76),2.)*reach_lamp*wick.w;
        ink += (key.rgb*vec3(.69,.45,.28))*warmth*(.29+response.g*.33+response.r*.48+pigment*.45);
    }
    if (depth>.32 && attributes.b>.001 && attributes.g<.76 && medium!=6) {
        float hinge = waterline+floor(attributes.b*255.+.5)-1.;
        float lift = return_light(pos,hinge);
        float reflectance = (.23+.94*response.g+.52*response.r+.5*pigment);
        vec3 reflected_sun = gamut(vec3(.33,.56,.82),vec3(1.,.42,.156),vec3(.29,.847,.89));
        ink += reflected_sun*lift*reflectance*(.07+.54*opening*orbit.y);
        if (study == 9) {ink=vec3(lift);}
    } else if (study == 9) {ink=vec3(0.);}
    if (attributes.g>.92 && attributes.g<.97) {
        float age = 1.28*attributes.b-.2;
        float trace = smoothstep(mark.b-.043,mark.b+.019,(age+.2)*5.97);
        float leader = (.085+smoothstep(-.068,.011,age)*.9)*trace;
        float stroke = exp(-max(age-.049,.0)*6.54);
        float remnant = .16*exp(-abs(age-.403)*15.);
        float sparkle = min(1.,.34+.95*mark.a);
        ink=day*vec3(1.,1.,1.16)+vec3(.11,.19,.162)*stroke*mark.a;
        mark.a *= leader*(stroke+remnant)*sparkle;
    }
    if (study == 1) {ink = evening;}
    if (study == 2) {ink = response;}
    if (study == 3) {ink = vec3(depth,mark.b,attributes.g);}
    COLOR = vec4(ink, mark.a*attributes.a);
}
