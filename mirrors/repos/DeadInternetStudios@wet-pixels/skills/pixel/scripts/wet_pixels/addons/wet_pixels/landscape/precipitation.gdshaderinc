// A world-locked column, falling along signed wind transport. Rows are
// independent at each depth. Shelter and banks occlude the back rows.
vec2 jit(vec2 address) {
    return vec2(rain(address),rain(address+vec2(71.,179.)));
}

float shower(vec2 p,float plane,float near_z,float speed,vec2 spacing,float bias, float amount, float hail) {
    if (plane<near_z) {return 0.;}
    float side = .335+.023*plane;
    vec2 sample_at = p+vec2(eye.x*plane,eye.y)-vec2(side*drift,cursor)*speed+vec2(bias,12.-bias);
    vec2 cell = floor(sample_at/spacing);
    vec2 uv = fract(sample_at/spacing);
    vec2 slot = jit(cell);
    float gate = rain(cell-157.);
    vec2 center = .5+(slot-.5)*vec2(.62,.54);
    vec2 offset = (uv-center)*spacing;
    float slope = air.x*side*(.91+.18*gate);
    float reach = (1.69+5.08*plane)*(.62+.52*slot.x);
    float across = offset.x-slope*offset.y;
    float strength = .32+.48*(.5+.5*offset.y/reach);
    float stroke = step(abs(across),.51)*step(abs(offset.y),reach)*strength;
    if (hail>.001) {
        float s = .48+plane*.83;
        float core = step(abs(offset.x*.95-offset.y*slope),s)*step(abs(offset.y),1.25*s);
        stroke = mix(stroke,core,hail);
    }
    return stroke*(.29+slot.y*.71)*smoothstep(gate-.13,gate+.06,amount)*smoothstep(0.,.16,amount);
}

float flurry(vec2 p,float plane,float near_z,float speed,vec2 spacing,float bias,float amount) {
    if (plane<near_z) {return 0.;}
    vec2 g = p+vec2(eye.x*plane,eye.y)-vec2(drift*1.83,cursor)*speed+vec2(21.-bias,bias);
    float eddy = sin(g.y*.025+bias+cursor*.97)+.41*sin(g.y*.073+cursor*1.16);
    g.x -= eddy*4.64;
    vec2 cell = floor(g/spacing);
    vec2 seed = jit(cell);
    float gate = rain(cell+172.);
    vec2 f = (fract(g/spacing)-.5-(seed-.5)*.62)*spacing;
    float spin = cursor*(1.15+1.79*seed.y)+6.28*gate;
    f -= vec2(cos(spin),sin(spin*1.4))*min(2.4,.15*spacing.x);
    float size = (.43+plane*.85)*(.68+.56*seed.y);
    f.x -= air.x*f.y*.64;
    float flake = step(abs(f.x)+abs(f.y)*.86,1.19*size);
    flake += step(abs(f.x),.54*size)*step(abs(f.y),size*1.42)*.63;
    return min(1.,flake)*(.49+.38*seed.x+.11*cos(spin*2.7))
        *smoothstep(gate-.12,gate+.08,amount)*smoothstep(.0,.11,amount);
}

// Unroll a drop in local time. Each impact sends two pinprick beads up and
// a pair of ellipses across the surface. Adjacent drops do not share a clock.
vec2 splash_ring(vec2 p,vec2 spacing,float bias,float strength,float far) {
    vec2 u = p+vec2(bias,36.-bias);
    vec2 cell = floor(u/spacing);
    vec2 seeds = jit(cell);
    float t = cursor*(.79+.41*seeds.x)+seeds.y*2.;
    float age = fract(t);
    vec2 event = cell+vec2(19.,101.)*floor(t);
    vec2 j = jit(event);
    vec2 offset = (fract(u/spacing)-.5-(j-.5)*vec2(.49,.53))*spacing;
    float radius = (age*.74+.038)*spacing.x;
    float m = length(offset*vec2(1.,2.34));
    float fading = 1.-smoothstep(.048,.346,age);
    float ring = step(abs(m-radius),.81)*step(.02,age);
    float bright = step(.26,offset.y)*ring;
    float dark = step(.21,-offset.y)*ring;
    float phase = age*5.80;
    float turn = min(1.,phase);
    vec2 kick = vec2(3.*turn,-17.*turn*(1.-turn));
    vec2 drop = abs(vec2(abs(offset.x-.7*air.x)-kick.x,offset.y-kick.y));
    bright += step(drop.x,.54)*step(drop.y,1.-phase*.5)*step(phase,1.);
    float present = smoothstep(rain(event+113.)-.14,rain(event+113.)+.04,strength);
    return vec2(bright,dark)*fading*present*(.38+.62*j.y)*smoothstep(0.,.17,strength)*far;
}

vec3 precipitation(vec3 c,vec2 p,vec4 matter,vec3 glow,float height,float z,vec3 lamp) {
    float depth = mix(.49+z*.51,matter.r,matter.a);
    vec3 drop = sky_key(vec3(.44,.67,.91),vec3(.86,.64,.65),vec3(.71,.91,.98));
    drop += (.18+.36*air.w)*vec3(.42,.77,1.);
    float scatter = .26+.46*exposure.z+.23*exposure.y;
    drop = mix(drop,vec3(.53,.72,.92),air.y*.71)*(.87+air.w*.62)+lamp*.68;
    float hail = other.x;
    float rain_rate = max(hail*.89,wet.x);
    float pouring = 0.;
    if (rain_rate>.005) {
        pouring += shower(p,.32,depth,157.,vec2(14.,21.),71.,rain_rate,.0)*.26;
        pouring += shower(p,.56,depth,252.,vec2(18.,29.),19.,rain_rate,hail*.71)*.39;
        pouring += shower(p,.79,depth,336.,vec2(20.,36.),419.,rain_rate,hail*.83)*.55;
        pouring += shower(p,1.04,depth,471.,vec2(27.,48.),731.,rain_rate,hail)*.63;
        pouring += shower(p,1.25,depth,565.,vec2(36.,65.),842.,rain_rate*.71,hail)*.74;
        float burst = .86+.44*rain(vec2(.007*(p.x-drift*131.),.016*p.y-cursor*.91));
        float drop_tone = clamp(pouring*burst,0.,.91);
        c = mix(c,drop,drop_tone);
        if (height>0. && matter.a<.2) {
            vec2 ripple = splash_ring(p+eye,vec2(31.,16.),53.,rain_rate,smoothstep(.0,31.,height));
            ripple += splash_ring(p+eye,vec2(21.,13.),175.,rain_rate*.82,(1.-z*.59)*smoothstep(.0,12.,height));
            c *= 1.-ripple.y*.47;
            c += ripple.x*drop*.53;
        }
    }
    float snow_rate = wet.y;
    if (snow_rate>.005) {
        vec3 ice = sky_key(vec3(.67,.83,.951),vec3(1.,.823,.787),vec3(.967,.988,1.))+.45*lamp;
        float white = .0;
        white += flurry(p,.29,depth,17.,vec2(14.,15.),65.,snow_rate)*.42;
        white += flurry(p,.49,depth,23.,vec2(17.,20.),129.,snow_rate)*.53;
        white += flurry(p,.73,depth,33.,vec2(22.,20.),21.,snow_rate)*.64;
        white += flurry(p,.88,depth,42.,vec2(25.,29.),313.,snow_rate)*.75;
        white += flurry(p,1.05,depth,51.,vec2(32.,33.),42.,snow_rate)*.89;
        white += flurry(p,1.28,depth,68.,vec2(43.,49.),515.,snow_rate)*.99;
        c = mix(c,ice,clamp(white,0.,.98));
    }
    return c;
}
