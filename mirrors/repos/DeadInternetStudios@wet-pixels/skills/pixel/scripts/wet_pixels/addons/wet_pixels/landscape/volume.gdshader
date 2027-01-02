// Optical thickness at the scale of the air rather than the ink.
// R is direct transmission along the ray to the disc. G is river vapour.
// B measures incident energy diffused by the first few openings on that path.
shader_type canvas_item;
render_mode unshaded,blend_disabled;
uniform sampler2D matter_tex : filter_nearest, repeat_disable;
uniform sampler2D salt : filter_linear, repeat_enable;
uniform vec2 disc;
uniform vec2 eye;
uniform vec2 screen_size;
uniform float cursor;
uniform float drift;
uniform vec4 air;
uniform vec4 wet;
uniform vec4 orbit;
uniform vec4 other;
uniform float level;

float airmass(vec2 g) {
    return texture(salt,(g+.5)/256.).r-.5;
}

float vapour(vec2 p,float h) {
    vec2 g = vec2(p.x+eye.x*.54-17.*drift,h+2.*cursor);
    float billow = airmass(vec2(g.x*.011,h*.03+cursor*.07));
    float high = airmass(vec2(g.x*.023,h*.026+cursor*.15)*1.02);
    float upper = airmass(g*vec2(.016,.039)-billow*.83);
    float wisp = airmass(g*vec2(.032,.118)+vec2(-.045*cursor,high));
    float breakup = airmass(g*vec2(.083,.16)+upper*.73);
    vec2 q = vec2(g.x*.0061-drift*.035,.4*billow+g.y*.083);
    float haze = .43*upper+.336*high+.52*billow+.36*wisp+.17*breakup;
    float plane = h-high*48.+upper*17.;
    float foot = exp(-abs(plane)*.018);
    float surf = exp(-abs(h-billow*15.)*.084);
    float layer = .9*air.z+.36*wet.x+.31*wet.y;
    float rough = clamp((haze+.5)*1.17,0.,1.);
    float river = (.59*foot+.46*surf)*(.32+.79*rough);
    float band = airmass(q+vec2(-drift*.14,cursor*.068));
    float streamer = smoothstep(.18,.44,band+.48*wisp+upper*.23);
    river += streamer*exp(-abs(h-52.-high*51.)*.023)*(.52+.28*layer);
    river += .44*rough*layer;
    // At the water surface the moving lower bank stretches to filaments.
    // The thin filaments shear at a different speed to the upper sheet.
    vec2 wisps = vec2(g.x*.015-drift*.28,g.y*.227+.94*wisp+1.23*upper);
    float fret = airmass(wisps)+.41*airmass(wisps*vec2(4.21,.93)+.34*cursor);
    float stratus = smoothstep(.22,.37,fret)*(.69+.31*layer);
    river = river*.7+(.17*rough+.11)*stratus*exp(-abs(h)*.015);
    return clamp(river,0.,1.);
}

// Shelter under anything projecting over the water. Read up the overhang,
// including its near side, to retain holes under arches and between piers.
float lee(vec2 p,float h) {
    if (h<-.5) {return 1.;}
    float shade = 0.;
    float offset = clamp((disc.x-p.x)*.0011,-.28,.28);
    float near = clamp(h*.0029+.49,.566,.87);
    for (int j=0; j<14; ++j) {
        float step_up = 1.+2.8*float(j)+.193*float(j*j);
        float dx = fract(float(j)*.414)*2.-1.;
        vec2 step_xy = vec2(offset+.21*dx,-1.)*step_up;
        vec4 top = texture(matter_tex,(p+.5+step_xy)/screen_size);
        float occludes = top.a*smoothstep(near-.097,near+.012,top.r);
        shade += occludes*(1.-smoothstep(24.,73.,step_up));
    }
    return max(.06,exp(-shade*.31));
}

void fragment() {
    vec2 p = UV*screen_size;
    float h = p.y+eye.y-level;
    vec2 leg = p-disc;
    float span = length(leg);
    vec2 unit = leg/max(.5,span);
    vec2 crossway = vec2(-unit.y,unit.x);
    vec2 source = disc+unit*min(68.,span);
    vec2 full = p-source;
    // Evaluate a cone clipped by the actual painted silhouettes. Sample
    // different parts of its width, tapering to a single point at the eye.
    vec3 throughput = vec3(1.);
    float scattered = 0.;
    const int N = 22;
    for (int i=0; i<N; i++) {
        float f = (float(i)+.5)/float(N);
        vec2 at = source+full*f;
        float jitter = fract(float(i)*.618034)-.5;
        at += crossway*(20.*jitter*(1.-f)+.43);
        vec4 mark = texture(matter_tex,(at+.5)/screen_size);
        float behind = 1.-smoothstep(.0,.081,mark.r-(.106+.781*f));
        float matter = smoothstep(.168,.32,mark.r);
        float cloud = smoothstep(.091,.11,mark.r)*(1.-smoothstep(.166,.184,mark.r));
        float tau = mark.a*behind*(.87*matter+.24*cloud);
        float density = max(.3,min(1.38,(span-62.)*.0047));
        throughput.x *= 1.-tau*.39*density;
        throughput.y *= 1.-tau*.15*density;
        throughput.z *= 1.-tau*.063*density;
        scattered += dot(throughput,vec3(.69,.31,.0))*(.6+.84*f);
    }
    scattered /= float(N);
    // Wind transports occluding cloudlets over the light source. Polar
    // sampling leaves successive points on one ray in the same patch.
    vec2 iris = unit*77.+vec2(1.68*drift,.39*cursor);
    float veil = .69*airmass(iris*.075)+.32*airmass(iris*.174)+.13*airmass(iris*.37);
    float opening = clamp(.55+1.47*veil,.0,1.);
    float rays = (.46*throughput.x+.29*throughput.y+.25*throughput.z)*(.25+.75*opening);
    float soft = exp(-span*.002);
    float flux = (.36+.64*opening)*soft*scattered;
    float path = smoothstep(57.,133.,span);
    float extinction = vapour(p,h);
    COLOR = vec4(mix(.64,rays,path),extinction,mix(.49,flux,path),lee(p,h));
}
