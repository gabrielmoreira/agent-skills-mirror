// The upper nibble identifies the material. The lower nibble is a painted
// catchment mask. Lighting keys remain independent of seasonal changes.
uniform float drift;
uniform vec2 camera;
uniform float waterline;
uniform vec4 other;
uniform vec4 orbit;
float heavens(vec2 pos,float phase) {
    vec2 sample_at = pos+vec2(phase*53.,phase*29.);
    vec2 area = vec2(19.,13.);
    vec2 cell = floor(sample_at/area);
    vec2 noise = vec2(air_noise(cell+vec2(241.,63.)),air_noise(cell+vec2(136.,30.)));
    float weight = .5+air_noise(cell-vec2(189.,83.));
    vec2 uv = (fract(sample_at/area)-.5-.81*noise)*area;
    float twinkle = .61+.31*sin(.91*cursor+noise.x*41.)+.08*cos(4.5*cursor+weight*31.);
    float core = step(abs(uv.x),.51)*step(abs(uv.y),.51);
    float glow = .27*exp(-dot(uv,uv)*.32);
    if (weight>.967) {
        glow += step(min(abs(uv.x),abs(uv.y)),.32)*step(length(uv),1.6)*.52;
    }
    return twinkle*(core+glow)*smoothstep(.42,.91,weight);
}
// The last indirect light changes hue at a different speed to the direct
// light. Preserve a red channel in the horizon through the blue hour.
vec3 rose(float f) {
    vec3 out0 = mix(vec3(.035,.026,.097),vec3(.118,.083,.237),smoothstep(.0,.24,f));
    out0 = mix(out0,vec3(.305,.142,.345),smoothstep(.21,.48,f));
    out0 = mix(out0,vec3(.626,.252,.397),smoothstep(.45,.65,f));
    out0 = mix(out0,vec3(.951,.361,.324),smoothstep(.62,.82,f));
    out0 = mix(out0,vec3(1.,.693,.314),smoothstep(.78,.97,f));
    return mix(out0,vec3(1.,.925,.674),smoothstep(.94,1.14,f));
}

vec3 slant(vec3 c, int medium, float d, vec2 world, float value, vec3 response) {
    float pink = min(1.,orbit.z*.5+2.49*exposure.x*exposure.y);
    float peach = 4.*exposure.y*exposure.z;
    float east = step(orbit.w,.5);
    float light = clamp(value*1.11+.18*response.r,0.,1.16);
    float t = clamp((world.y+33.)/341.,0.,1.);
    float span = world.x-(446.+(east-.5)*122.);
    float aura = clamp(1.-span*span*.000009,0.,1.);
    float grain = .021*air_noise(world*vec2(.017,.168))+.013*air_noise(world*vec2(.028,.341));
    float pupil = floor((.157+.654*t+.13*aura+grain)*45.+.5)/45.;
    vec3 twilight = rose(pupil);
    vec3 gold = mix(vec3(.169,.491,.742),vec3(.988,.524,.445),smoothstep(.0,.711,t));
    gold = mix(gold,vec3(1.,.892,.524),smoothstep(.497,.803,t));
    float quiet = 1.-.44*air.y;
    if (d<.052) {
        c = mix(c,gold,peach*.61);
        c = mix(c,twilight,pink*.92);
    } else if (d>=.09 && d<.18) {
        c = mix(c,mix(rose(light*.64+.046),gold,light),peach*.51);
        c = mix(c,rose(.21+.41*light+.19*pupil),pink*.92);
    } else if (d>=.18 && medium!=6) {
        float near = smoothstep(.267,.61,d);
        vec3 sienna = rose(.084+.71*light);
        vec3 indigo = mix(vec3(.047,.036,.105),vec3(.252,.196,.413),smoothstep(.0,.45,value));
        indigo = mix(indigo,vec3(.774,.293,.471),smoothstep(.36,.79,light));
        indigo = mix(indigo,vec3(.987,.63,.524),smoothstep(.77,1.09,light));
        vec3 tone = mix(sienna,indigo,near*.84);
        c = mix(c,tone,pink*quiet*(.87-.51*near));
        // Green and red can cancel in a linear dissolve. Let sky fill
        // arrive a little before gold leaves the cloud-facing edges.
        vec3 robin = vec3(.425,.701,.707)*(.3+.81*value);
        vec3 low = mix(c*vec3(.78,1.01,1.14),robin,smoothstep(.103,.49,value)*.24);
        low += vec3(.29,.097,.012)*clamp(2.*response.r,0.,1.);
        c = mix(c,low,peach*(.88-.36*near));
    }
    if (medium!=6 && d>.089) {
        float mist = east*exposure.y*smoothstep(.0,.21,d);
        c += mist*vec3(-.052,.085,.133)*(.28+.74*value);
    }
    return c;
}

vec3 gamut(vec3 night, vec3 raking, vec3 noon) {
    return night*exposure.x+raking*exposure.y+noon*exposure.z;
}

vec3 harvest(vec3 c, int medium, vec3 metal, float d, float cap, vec2 local, vec2 pos) {
    float value = dot(c,vec3(.27,.58,.15));
    float light = clamp(.22*metal.r+value*.93,0.,1.);
    float breakup = air_noise(local*vec2(.044,.067));
    if (medium==2 || medium==3) {
        float opening = clamp(1.37*light+.19*breakup,0.,1.);
        vec3 straw = mix(gamut(vec3(.073,.073,.193),vec3(.197,.068,.168),vec3(.345,.117,.134)),
                         gamut(vec3(.466,.404,.506),vec3(1.,.51,.055),vec3(.98,.741,.126)),opening);
        vec3 red = mix(gamut(vec3(.09,.062,.157),vec3(.223,.047,.124),vec3(.215,.057,.151)),
                       gamut(vec3(.75,.404,.467),vec3(1.,.256,.11),vec3(1.,.442,.052)),opening);
        vec3 autumn = mix(red,straw,smoothstep(-.23,.27,breakup+.21*metal.r));
        autumn *= .52+.84*smoothstep(.03,.54,value);
        vec3 spring = c*vec3(1.,1.02,.92) + gamut(vec3(.033,.073,.07),vec3(.22,.102,.056),vec3(.132,.12,-.077))*(.2+.92*light);
        vec3 flower = mix(vec3(.196,.061,.16),vec3(1.,.69,.706),opening)*(.47+exposure.z*.62+exposure.y*.41);
        if (medium==3) {
            spring = flower;
            autumn = mix(autumn,c,.34);
        }
        vec3 twig = vec3(.91,.90,1.08)*value+vec3(.019,.017,.041);
        c = c*seasons.y+spring*seasons.x+mix(c,autumn,.82)*seasons.z+mix(c,twig,.79)*seasons.w;
    }
    float winter = water.w;
    if (winter>.003 && cap>.001) {
        float load = cap*.77+winter*.8+breakup*.081;
        float coverage = smoothstep(.83,.952,load)*smoothstep(.012,.28,winter);
        vec3 blue = gamut(vec3(.119,.213,.382),vec3(.283,.205,.384),vec3(.312,.495,.701));
        vec3 white = gamut(vec3(.597,.817,.96),vec3(1.,.82,.746),vec3(1.,1.,.967));
        float thickness = floor(6.*clamp(cap*.45+light*.64+breakup*.22+.035,0.,1.)+.5)/6.;
        vec3 snow = mix(blue,white,thickness);
        float edge = step(.90,cap);
        snow += edge*vec3(.145,.115,.115)*(.38+.62*metal.r);
        c = mix(c,snow,coverage*(.78+.22*cap));
    }
    return c;
}

// A ceiling of travelling banks breaks the opening in front of the orbit.
// Take the same section through it from the view below the water.
vec3 weather_front(vec3 c, vec2 p) {
    vec2 g = p-vec2(drift*12.7,-cursor*.74);
    float knots = air_noise(g*vec2(.011,.028));
    float layer = air_noise(g*vec2(.0064,.014)+knots*.64);
    float billows = air_noise(g*vec2(.028,.053)+layer*.71);
    float low = air_noise((g+vec2(-cursor,0.))*vec2(.079,.10));
    float tufts = air_noise(g*vec2(.171,.216));
    float base = .51*knots+.61*layer+.28*billows+.12*low+.054*tufts;
    float gradient = smoothstep(-16.,277.,p.y);
    float line = base+.41-.65*gradient;
    float sun = exp(-distance(disc+camera,p)*.0063);
    float threshold = line+air.y*1.04+tufts*.054;
    float occlusion = floor(smoothstep(.633,.795,threshold)*6.+.5)/6.;
    float tone = .78-line*.66+.31*gradient+.152*billows+.086*low+.06*tufts-.39*air.y;
    float bright_rim = max(0.,1.-occlusion*1.14)*sun;
    tone = clamp(floor(tone*13.+.5)/13.,0.,1.);
    vec3 belly = gamut(vec3(.052,.073,.181),vec3(.131,.091,.221),vec3(.126,.179,.303));
    vec3 silver = gamut(vec3(.244,.44,.67),vec3(.88,.52,.45),vec3(.756,.85,.882));
    float squall = smoothstep(.68,.95,air.y);
    vec3 cloud = mix(belly,mix(silver,vec3(.43,.58,.812),squall*.45*exposure.y),tone);
    cloud += gamut(vec3(.23,.41,.61),vec3(.64,.354,.17),vec3(.36,.36,.33))*sun*(.23+bright_rim*.69);
    float through = smoothstep(.11,.82,air.y);
    return mix(c,cloud,occlusion*through);
}
