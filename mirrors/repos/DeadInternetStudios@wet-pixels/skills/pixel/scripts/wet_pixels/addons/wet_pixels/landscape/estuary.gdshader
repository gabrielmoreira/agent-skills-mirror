// A long view over shallow water. Resolve the incident colour at an integer
// reflected coordinate after combining free waves with the local contact field.
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D air_tex : filter_linear, repeat_disable;
uniform sampler2D ink_tex : filter_nearest, repeat_disable;
uniform sampler2D beads : filter_nearest, repeat_disable;
uniform sampler2D matter_tex : filter_nearest, repeat_disable;
uniform vec4 other;
uniform sampler2D mirror_tex : filter_nearest, repeat_disable;
uniform sampler2D salt : filter_linear, repeat_enable;
uniform sampler2D tide_tex : filter_linear, repeat_disable;
uniform vec4 tide_grid;
uniform vec2 disc;
uniform vec2 screen_size;
uniform vec2 eye;
uniform vec3 exposure;
uniform vec4 orbit;
uniform vec4 air;
uniform vec4 wet;
uniform vec4 seasons;
uniform float cursor;
uniform float drift;
uniform float level;
uniform int wicks;
uniform vec4 sources[8];  // projected x, y, radius, brightness
uniform vec4 colours[8];  // flame, plane depth
uniform vec4 grounding[8]; // contact, reflected y, vertical ratio, stretch
uniform int study;
uniform int ring_count;
uniform vec4 touches[16];

float rain(vec2 p) {
    return texture(salt,(p+vec2(.5))/256.).r;
}
vec3 sky_key(vec3 a,vec3 b,vec3 c) {
    return a*exposure.x+b*exposure.y+c*exposure.z;
}

#include "precipitation.gdshaderinc"

// Heat rolls the horizon in coherent horizontal steps. A refracted sample
// can only replace another distant mark. Edges in front of the hot layer
// therefore keep their exact one-pixel contours.
vec2 shimmer(vec2 where,vec2 world,float h,vec4 matter) {
    if (other.y<.01 || matter.r>.49 || h>1.) {return where;}
    vec2 uv0 = world*vec2(.017,.041)+vec2(-.83*drift,.66*cursor);
    float warp = rain(uv0);
    float curl = rain(uv0*vec2(1.62,3.54)+vec2(.23*cursor,.73*warp));
    float low = rain(uv0*vec2(1.31,7.76)+vec2(-.48*cursor,.69*curl));
    float sheet = rain(world*vec2(.014,.017)+vec2(.038*cursor,.33*cursor));
    float waning = step(.0,1.-h)*smoothstep(-246.,-58.,h)*(1.-smoothstep(-17.,3.,h));
    float energy = other.y*waning*(.27+.73*exposure.z+.51*exposure.y)*(.74+.86*sheet);
    vec2 displacement = vec2((warp-.5)*3.58+1.86*(curl-.5),2.71*(low-.5)+3.6*(curl-.5));
    vec2 test = where+round(displacement*energy)/screen_size;
    vec4 post = texture(matter_tex,test);
    if (post.r>.49 || post.a<.5) {return where;}
    return test;
}

float travelling_shade(vec2 p,float h) {
    // Scale a horizontal plane along the sightline and advect the two
    // levels separately. The lower broken layer catches up in a gust.
    vec2 g = vec2((p.x-.27*disc.x),h*1.67-.22*disc.y);
    g -= vec2(23.4*drift,-1.7*cursor);
    float fold = rain(g*vec2(.013,.029));
    float patch = rain(g*vec2(.0043,.009)+.38*fold);
    float torn = rain(g*vec2(.022,.056)+vec2(-.075*drift,.71*patch));
    float lip = smoothstep(.57,.806,.62*patch+.29*fold+.16*torn);
    return floor(lip*6.+.5)/6.;
}

void fragment() {
    vec2 p = floor(UV * screen_size);
    vec2 source = p+eye;
    float t = cursor;
    vec4 matter = texture(matter_tex,UV);
    vec2 register_uv = UV;
    if (other.y>.001 && study==0) {
        register_uv = shimmer(UV,vec2(p.x+eye.x*.29,source.y),source.y-level,matter);
        matter = texture(matter_tex,register_uv);
    }
    vec4 paint = texture(ink_tex,register_uv);
    float open = 1.0-smoothstep(.04,1.,air.y);
    vec3 glow = sky_key(vec3(.59,.87,1.),vec3(1.,.51,.19),vec3(.94,1.,.75));
    vec3 horizon = sky_key(vec3(.18,.37,.59),vec3(.99,.52,.33),vec3(.41,.78,.73));
    vec3 sea = sky_key(vec3(.023,.07,.19),vec3(.073,.102,.23),vec3(.036,.235,.32));
    float dawn = 4.*exposure.y*exposure.z;
    float dusk = min(1.,orbit.z*.5+2.49*exposure.x*exposure.y);
    horizon=mix(horizon,vec3(.944,.359,.384),dusk*.82);
    horizon=mix(horizon,vec3(.492,.793,.822),dawn*.67);
    sea=mix(sea,vec3(.083,.059,.204),dusk*.69);
    vec3 bottom = sea;
    float height = source.y-level;
    float z = smoothstep(-1.,277.,height);
    float waves = 0.;
    float bell = 0.;
    if (height >= 0.) {
        vec2 uv = (source-tide_grid.xy)/tide_grid.zw;
        vec2 du = 3./tide_grid.zw;
        float spot = texture(tide_tex,uv).r;
        vec2 slope = vec2(texture(tide_tex,uv+vec2(du.x,0.)).r-texture(tide_tex,uv-vec2(du.x,0.)).r,
            texture(tide_tex,uv+vec2(0.,du.y)).r-texture(tide_tex,uv-vec2(0.,du.y)).r);
        float wavetime = t*.91;
        float far_y = .63*height - .00081*height*height;
        vec2 loc = vec2(source.x,far_y);
        float bend = rain(loc*vec2(.010,.105)-vec2(.24*t,.51*t));
        float low = rain(loc*vec2(.018,.28)+vec2(.35*t,.21*t)-vec2(drift*.4,bend*.77));
        vec2 across = loc*vec2(.049,.87)+vec2(.27*t-.22*drift,.55*t)-vec2(bend,.84*low);
        float high = rain(across);
        float teeth = rain(loc*vec2(.145,2.4)-vec2(.78*t,.89*t));
        float line = sin(1.84*far_y+.032*source.x+4.35*low+1.06*high-wavetime*2.+4.22*bend);
        float swell = (low-.5)*1.58+(high-.5)*1.24+(teeth-.5)*.49+(bend-.5)*.89;
        float rings = 0.;
        for (int j=0; j<ring_count; j++) {
            vec4 r = touches[j];
            float age = cursor-r.z;
            float radius = length((source-r.xy)*vec2(1.,2.36));
            float separation = (radius-age*56.);
            float pulse = exp(-abs(separation)*.129-age*1.77)*r.w;
            rings += pulse*cos(separation*.63);
        }
        float power = (.42+abs(air.x)*.69);
        waves = swell*power+.36*line+rings*.92;
        float span = (3.85+z*13.)*smoothstep(.0,24.,height);
        float offset = (spot-.502)*17.;
        vec2 reflect_p = p+round(vec2((high-.5)*.94+waves*.19,waves)*span+vec2(slope.x*29.,slope.y*34.+offset));
        reflect_p.y = max(reflect_p.y,level-eye.y);
        vec3 image = texture(mirror_tex,(reflect_p+.5)/screen_size).rgb;
        float light = dot(image,vec3(.264,.62,.116));
        vec3 tint = sky_key(vec3(.64,.82,.98),vec3(.85,.69,.79),vec3(.46,.79,.87));
        tint += vec3(.112,-.066,.173)*dusk+vec3(-.068,.022,.136)*dawn;
        tint += vec3(.34,-.063,-.05)*seasons.z*exposure.z;
        tint += vec3(.137,.025,.048)*seasons.w*exposure.z;
        vec3 water_tone = mix(horizon,sea,.66+.30*z);
        float reflection = .9-.46*z+.12*light+.21*(low-.5);
        bottom = mix(water_tone,image*tint,clamp(reflection,.11,.98));
        vec3 fresnel = sky_key(vec3(.15,.43,.68),vec3(.6,.32,.49),vec3(.24,.83,.80));
        float cap = .28*low+.34*high+.21*bend+.17*teeth;
        float heel = .048*smoothstep(.6,.89,cap);
        bottom += fresnel*(heel+.31*step(.793,cap)+.084*step(.71,cap));
        bottom *= .937+.08*high+.023*line;
        float dy = .42*abs(height-(level-disc.y-eye.y)*.94);
        float dd = abs(p.x-disc.x+(bend-.5)*(28.+76.*z));
        bell = exp(-dd*dd/(2390.+5500.*z)-dy*dy*.00031);
        float swell_angle = .66*waves+(teeth-.5)*.55+.6*slope.y;
        float glaze = exp(-abs(swell_angle)*7.7)*bell;
        float streak = step(.26,glaze)+.58*step(.48,glaze)+.26*step(.61,glaze);
        float sun = (bell*.085+glaze*.49+streak*.44)*(1.-z*.48);
        float accents = step(.83,teeth)*step(.81,high);
        sun += glow.r*accents*(.072+.7*bell);
        sun *= open*smoothstep(.1,.77,light)*(.14+.86*orbit.y);
        bottom += glow*sun+vec3(.28,.29,.45)*sun*sun;
        bottom += glow*max(0.,rings)*(.13+.19*light);

        bottom *= 1.+min(0.,rings)*.41;
        bottom += glow*max(0.,abs(slope.y)*.66+abs(slope.x)*.32-.09)*(.5+light);
        bottom += sky_key(vec3(.2,.34,.73),vec3(.42,.23,.36),vec3(.31,.57,.67))*smoothstep(.0,.11,abs(spot-.502))*.27;
    }
    vec3 c = mix(bottom,paint.rgb,paint.a);
    vec3 flame_air = vec3(0.);
    for (int i=0; i<wicks; i++) {
        vec4 wick = sources[i];
        vec3 flame = colours[i].rgb*vec3(1.,.69,.55);
        vec4 foundation = grounding[i];
        vec2 to_light = (p-wick.xy)/vec2(foundation.w,1.);
        float d = length(to_light)/wick.z;
        float core = exp(-d*6.2)*.91+.24*exp(-d*d*5.)+.038*exp(-d*d);
        float uncovered = 1.-smoothstep(.013,.072,matter.r-colours[i].w);
        c += core*wick.w*flame*(.081+.919*uncovered);
        flame_air += exp(-d*d*1.52)*wick.w*flame;
        if (p.y>=foundation.x && paint.a<.97) {
            vec2 d2 = p-vec2(wick.x,foundation.y);
            d2.x += 3.2*waves;
            vec2 wide = d2 / (wick.z*vec2(.28*foundation.w,1.32));
            float back = exp(-dot(wide,wide));
            float broken = step(.36,back*exp(-abs(waves)*3.2));
            c += flame*wick.w*(broken*.52+(.18+.1*waves)*back)*(1.-paint.a);
        }
    }
    float dist = length(p-disc);
    float scattering = exp(-dist*.0083);
    float luma = dot(c,vec3(.25,.62,.13));
    c += glow * (.32*scattering+.56*exp(-abs(dist-72.)*.059))*open*(.18+luma*.82)*orbit.y
        *max(0.,1.0-luma)*mix(.15,1.,smoothstep(66.,76.,dist));
    vec4 shaft = texture(air_tex,UV);
    float sheltered = (1.-shaft.a)*(1.-paint.a);
    c *= vec3(1.)-sheltered*vec3(.29,.276,.195);
    float fringe = rain(vec2((source.x-12.*drift)*.064,source.y*.463+t*.77));
    float thin = rain(vec2((source.x-9.*drift)*.117,source.y*.84+t*.7+fringe));
    float band = clamp(shaft.g*(.83+.24*fringe+.11*thin),0.,1.);
    float mist_ink = mix(band,floor(band*9.+.47)*.1111,.69);
    float plane = mix(.51+.49*z,matter.r,matter.a);
    float occlusion = 1.-smoothstep(.365,.97,plane);
    float relief = smoothstep(.19,.62,plane)*(.21+.79*exposure.z+.38*exposure.y);
    float sheet = travelling_shade(source,height);
    float veil = sheet*relief*open*(.164+.24*air.y);
    c *= vec3(1.)-vec3(1.,.79,.59)*veil;
    float hot = other.y*exposure.z*(1.-smoothstep(.4,.99,plane));
    c += hot*vec3(.073,.035,-.007)*(.6+sheet*.3);
    vec3 mist = sky_key(vec3(.414,.69,.937),vec3(1.,.616,.352),vec3(.69,.961,.97));
    mist = mix(mist,vec3(.888,.342,.415),dusk*.61);
    mist = mix(mist,sky_key(vec3(.186,.323,.535),vec3(.587,.511,.675),vec3(.681,.813,.889)),air.y*.79);
    float bank = (.39+1.17*air.z+.072*wet.x)*mist_ink*(1.-.84*sheltered);
    float near = (1.-.94*smoothstep(.552,.81,plane));
    float veiling = bank*near;
    float ray = shaft.b*(.35+.71*mist_ink);
    float morning = smoothstep(.0,.68,exposure.z);
    float shadow = (1.-shaft.r)*.051*open*orbit.y;
    c *= 1.-shadow*(.43+.58*morning);
    float airlight = open*orbit.y*(.18+.82*occlusion);
    c += glow*ray*airlight*(.097+.34*scattering+.19*morning);
    c = mix(c,mist,clamp(veiling*(.291+.24*shaft.b+.48*air.z),0.,.85));
    // The thin plane facing the light catches it before the centre.
    if (matter.a>.5 && plane>.26) {
        vec2 vec = (disc-p)/max(1.,dist);
        vec2 outward = sign(vec)*floor(abs(vec)*1.46+.16);
        vec4 adjoin = texture(matter_tex,UV+outward/screen_size);
        float edge_lit = smoothstep(.068,.27,plane-adjoin.r)*matter.a;
        float diffuse = (.083+.17*shaft.r)*(1.-.41*air.y)*orbit.y*open;
        c += glow*diffuse*edge_lit*(.25+1.44*matter.b);
        c += vec3(.57,.77,.94)*air.w*edge_lit*(.19+.44*matter.b);
    }
    float edge = smoothstep(.34,.81,length(UV-.5));
    c *= vec3(1.017,1.006,1.025)-edge*vec3(.23,.27,.15);
    c = mix(c,mist*.93,air.z*(.098+.33*occlusion));
    c = precipitation(c,p,matter,glow,height,z,flame_air);
    if (wet.z>.06 || wet.x>.01 || other.x>.01 || study==7) {
        vec2 droplet = texture(beads,UV).rg;
        float on_top = step(matter.r,droplet.x+.01);
        vec3 fleck = sky_key(vec3(.59,.83,1.),vec3(1.,.79,.65),vec3(.69,.98,1.))+.57*flame_air;
        float shine = droplet.y*on_top;
        c = mix(c,fleck,shine*.77);
        if (study==7) {c=vec3(shine);}
    }
    if (study == 8) {c=vec3(shaft.r,shaft.g,shaft.b)*shaft.a;}
    if (study == 10) {c=vec3(sheet,relief,veil*5.);}
    if (study == 6) { c=vec3(matter.r,matter.g,matter.b); }
    if (study == 1 || study == 9) { c=paint.rgb; }
    if (study == 2 || study == 3) { c=paint.rgb; }
    if (study == 4) { c=texture(mirror_tex,UV).rgb; }
    if (study == 5) { c=vec3(.5+waves*.28,bell,paint.a); }
    COLOR=vec4(clamp(c,0.,1.),1.);
}
