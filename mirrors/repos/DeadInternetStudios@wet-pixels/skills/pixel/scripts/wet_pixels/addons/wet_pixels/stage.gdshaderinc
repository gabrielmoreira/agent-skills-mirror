// Plan coordinates are (x, projection of foot, lift). Physical coordinates are (x, Y up, Z forward).
const float C = 0.894427191;
const float S = 0.4472135955;
const int MAX_FACES = 32;
const int MAX_LIGHTS = 8;
const int CONFIG = MAX_FACES + MAX_LIGHTS;
uniform sampler2D world_table : filter_nearest, repeat_disable;
uniform sampler2D art : filter_nearest, repeat_disable;
uniform sampler2D slope_map : filter_nearest, repeat_disable;
uniform sampler2D surface_map : filter_nearest, repeat_disable;
uniform sampler2DArray pose_pages : filter_nearest, repeat_disable;
const int PAGE_BASE = 8192;

vec4 entry(int column, int row) {
    return texelFetch(world_table, ivec2(column, row), 0);
}

// Columns 0 and 1 retain the eight original lamp records. Excess
// transient lamps use columns 2 and 3 without moving the patch table.
vec4 lamp_entry(int column, int i) {
    return entry(column+2*(i/MAX_LIGHTS),MAX_FACES+i%MAX_LIGHTS);
}

struct Face {
    vec4 origin;
    vec4 span;
    vec4 box;
};

Face data_for(int index) {
    return Face(entry(0,index), entry(1,index), entry(2,index));
}

vec4 pigment_at(sampler2D source, Face f, ivec2 uv) {
    vec4 initial = texelFetch(source,uv,0);
    if (f.origin.w == 0.) {
        vec4 variant = entry(3,0);
        if (variant.w>.5) {
            return mix(initial,texelFetch(source,uv+ivec2(variant.xy),0),variant.z);
        }
    }
    return initial;
}

bool horizontal(Face f) {
    return f.origin.w == 1.0 || f.origin.w == 3.0;
}

vec3 to_world(Face f, vec2 p) {
    vec3 base = vec3(f.origin.x + p.x, f.origin.z / C, f.origin.y / S);
    float d = f.span.y - p.y;
    return base + (horizontal(f) ? vec3(0,0,-d/S) : vec3(0,d/C,0));
}

ivec2 cell_of(Face f, vec2 p) {
    vec2 cell = mod(floor(p / abs(f.span.z)), f.box.zw);
    // The same lookup drives paint, material, normals, shadows and reflections.
    // Offset in stage direction before mirroring. Either edge has a clear guard.
    if (abs(f.span.w) > 1.5) {
        int group = int(cell.y)/4;
        vec4 shifts = entry(group%5, int(abs(f.span.w))+group/5);
        cell.x = clamp(cell.x-shifts[int(cell.y)%4],0.,f.box.z-1.);
    }
    if (f.span.z < 0.) { cell.x = f.box.z - 1.0 - cell.x; }
    return ivec2(cell);
}

bool composed(Face f) {
    return f.box.x >= float(PAGE_BASE);
}

ivec3 page_coord(Face f, ivec2 cell) {
    int bx = int(f.box.x);
    return ivec3(ivec2(bx % PAGE_BASE, int(f.box.y)) + cell, bx / PAGE_BASE - 1);
}

ivec2 address(Face f, vec2 p) {
    ivec2 cell = cell_of(f,p);
    if (composed(f)) {
        ivec3 t = ivec3(texelFetch(pose_pages,page_coord(f,cell),0).rgb * 255. + .5);
        return ivec2(t.r | ((t.b & 15) << 8), t.g | ((t.b >> 4) << 8));
    }
    return ivec2(f.box.xy) + cell;
}

bool covered(Face f, vec2 p) {
    ivec2 cell = cell_of(f,p);
    if (composed(f)) {
        return texelFetch(pose_pages,page_coord(f,cell),0).a >= .5;
    }
    return texelFetch(art,ivec2(f.box.xy)+cell,0).a >= .5;
}

const vec3 VIEW_DIR = vec3(0.,S,C);
const vec3 UP = vec3(0.,1.,0.);
const vec3 FRONT = vec3(0.,0.,1.);

vec2 project_point(vec3 p) {
    return vec2(p.x,p.z*S-p.y*C);
}

// Analytic intersections on pixel boundaries, with a second lookup in the actual frame.
// The shade of a transparent spoke or the gap between a character's boots is never filled in.
float hit(Face f, vec3 a, vec3 ray, float nearest, out vec2 local) {
    bool plane_y = horizontal(f);
    float num = plane_y ? f.origin.z/C - a.y : f.origin.y/S - a.z;
    float den = plane_y ? ray.y : ray.z;
    local = vec2(0.);
    if (abs(den) < .00001) { return -1.; }
    float t = num/den;
    if (t <= .0001 || t >= nearest) { return -1.; }
    vec3 pos = a + t*ray;
    local = vec2(pos.x - f.origin.x, f.span.y - (plane_y ? f.origin.y - pos.z*S : pos.y*C - f.origin.z));
    if (any(lessThan(local,vec2(0.))) || any(greaterThanEqual(local,f.span.xy))) { return -1.; }
    return covered(f,local) ? t : -1.;
}

// A segment can only hit a face that starts before its right end and finishes after its left.
// Two 15-bit halves fit exactly in the world table. This is only a broad phase for bounce rays.
int candidates(float a, float b) {
    float bins = 32. / entry(0,CONFIG).x;
    int lo = int(clamp(floor(min(a,b)*bins),0.,31.));
    int hi = int(clamp(floor(max(a,b)*bins),0.,31.));
    ivec2 start = ivec2(entry(3,CONFIG+2+hi).rg);
    ivec2 end = ivec2(entry(3,CONFIG+2+lo).ba);
    ivec2 both = start & end;
    return both.x | (both.y << 15);
}

int blocker(int owner, int target, vec3 a, vec3 b) {
    if (entry(1,CONFIG).y < .5) { return -1; }
    int count = int(entry(0,CONFIG).z);
    if (target >= 0 && count > 8) {
        int mask = candidates(a.x,b.x);
        while (mask != 0) {
            // Visit the lowest remaining bit first, including on WebGL 2 without findLSB.
            int bit = mask & -mask;
            mask -= bit;
            int id = 2 + int(log2(float(bit)) + .5);
            if (id==owner || id==target) { continue; }
            vec2 st;
            if (hit(data_for(id),a,b-a,.9999,st) > 0.) { return id; }
        }
        return -1;
    }
    for (int j=2; j<count; j++) {
        if (j==owner || j==target) { continue; }
        Face f = data_for(j);
        if (f.span.w < .5) { continue; }
        vec2 st;
        if (hit(f,a,b-a,.9999,st) > 0.) { return j; }
    }
    return -1;
}

float visible(int owner, int target, vec3 a, vec3 b) {
    return blocker(owner,target,a,b) < 0 ? 1. : 0.;
}

float sq(float v) { return v*v; }

float coverage(ivec3 origin, int dx, int dy) {
    return texelFetch(pose_pages,origin+ivec3(dx,dy,0),0).a;
}

// Match the 8-bit Sobel bevel of a flattened cel, including when a neighbouring part owns the ink.
vec2 page_slope(ivec3 at) {
    float tl = coverage(at,-1,-1);
    float tr = coverage(at,1,-1);
    float bl = coverage(at,-1,1);
    float br = coverage(at,1,1);
    float gx = tr + 2.*coverage(at,1,0) + br - tl - 2.*coverage(at,-1,0) - bl;
    float gy = bl + 2.*coverage(at,0,1) + br - tl - 2.*coverage(at,0,-1) - tr;
    return floor(vec2(-gx,gy)*255./11. + 128.5);
}

vec3 facet(Face f, vec2 p, ivec2 uv) {
    vec2 packed_slope;
    if (composed(f)) {
        packed_slope = page_slope(page_coord(f,cell_of(f,p))) / 255.;
    } else {
        packed_slope = pigment_at(slope_map,f,uv).rg;
    }
    vec2 d = (packed_slope*255.-128.)/127.;
    if (f.span.z < 0.) { d.x *= -1.; }
    float z = sqrt(max(.03, 1.-dot(d,d)));
    return normalize(horizontal(f) ? vec3(d.x,z,-d.y) : vec3(d,z));
}

float reach(float distance_to, float radius) {
    float q = distance_to/radius;
    return sq(max(0.,1.-q*q)) / (1. + 4.*q*q);
}

vec3 sun_direction(float hour) {
    float a = (hour-6.)*0.261799388;
    return normalize(vec3(-cos(a),max(.04,sin(a)),.52));
}

vec3 skylight(float hour, vec3 n, out vec3 sunlight) {
    float altitude = sin((hour-6.)*.261799388);
    float day = smoothstep(-.19,.33,altitude);
    float clouds = max(entry(3,CONFIG).x, entry(3,CONFIG).y);
    float dusk = 1.-smoothstep(.0,.56,abs(altitude));
    vec3 light = mix(vec3(1.,.945,.84),vec3(1.3,.51,.22),dusk);
    sunlight = light * smoothstep(-.10,.14,altitude) * (1.-clouds*.82);
    vec3 sky = mix(vec3(.054,.092,.192),vec3(.39,.50,.66),day);
    sky += dusk*vec3(.16,.047,.03);
    vec4 environment_energy = entry(1,CONFIG+1);
    sunlight *= environment_energy.a;
    return sky*(.85+.22*n.y)*(1.-.25*clouds)*environment_energy.rgb;
}

// A small, fixed, cosine-weighted quadrature of the upper hemisphere. The
// radius is in world pixels. Only obstruction of *diffuse sky* is measured
// here. Sun and local lamps retain their separate, full-resolution rays.
const vec3 SKY_RAYS[12] = {
    vec3(.408248,.912871,0.), vec3(-.408248,.912871,0.),
    vec3(0.,.912871,.408248), vec3(0.,.912871,-.408248),
    vec3(.5,.707107,.5), vec3(-.5,.707107,.5),
    vec3(.5,.707107,-.5), vec3(-.5,.707107,-.5),
    vec3(.863951,.408248,.294723), vec3(-.863951,.408248,-.294723),
    vec3(-.294723,.408248,.863951), vec3(.294723,.408248,-.863951)
};

float open_sky(int owner, vec3 point) {
    vec2 settings = entry(2,CONFIG+1).xy;
    if (settings.x <= 0. || entry(1,CONFIG).y < .5) { return 1.; }
    float radius = settings.y;
    float covered = 0.;
    int count = int(entry(0,CONFIG).z);
    // Check bounds once for all twelve rays. Every ray component is smaller than one,
    // so a plane farther than the radius cannot hit. Keep the original intersection order.
    int first = count;
    int last = 1;
    int nearby = 0;
    for (int j=2; j<count; ++j) {
        if (j == owner) { continue; }
        Face f = data_for(j);
        if (f.span.w < .5) { continue; }
        bool level = horizontal(f);
        float top = f.origin.z + (level ? 0. : f.span.y);
        if (top <= point.y*C) { continue; }
        float plane = level ? f.origin.z/C - point.y : f.origin.y/S - point.z;
        if (abs(plane) > radius) { continue; }
        if (abs(point.x - f.origin.x - f.span.x*.5) > radius + f.span.x*.5 + .01) { continue; }
        nearby |= 1 << (j-2);
        first = min(first,j);
        last = j;
    }
    if (nearby == 0) { return 1.; }
    for (int k=0; k<12; ++k) {
        float nearest = radius;
        vec3 ray = SKY_RAYS[k];
        for (int j=first; j<=last; ++j) {
            if ((nearby & (1 << (j-2))) == 0) { continue; }
            vec2 st;
            float d = hit(data_for(j),point,ray,nearest,st);
            if (d > 0.) { nearest = d; }
        }
        covered += 1.-smoothstep(.06,1.,nearest/radius);
    }
    return 1.-settings.x*covered/12.;
}

// The face of a cutout preserves a little fill. Its bevel responds to both lamp directions.
float diffuse(float kind, vec3 n, vec3 l) {
    float nl = dot(n,l);
    if (kind == 4.) {
        float wrap = max(0.,.36+.64*nl);
        float edge = max(0.,dot(n.xy,l.xy))*max(0.,.35-l.z);
        return .085+wrap+.94*edge;
    }
    return max(0.,nl);
}

vec3 direct_terms(int idx, Face f, vec3 p, vec3 n, vec3 dir, float specular, float beads,
            out vec3 glint, out float occlusion, int probe, out vec3 ambient,
            out vec3 solar, out vec3 selected, out int obstacle, out vec3 key) {
    selected = vec3(0.);
    solar = vec3(0.);
    obstacle = -1;
    vec4 clock = entry(2,CONFIG);
    vec3 sun_power;
    vec3 energy = skylight(clock.y,n,sun_power);
    if (idx == 0 && entry(0,CONFIG+1).z > .5) {
        // A skyline sees the sky and sun. A local lamp or a nearby roof
        // cannot light it or throw a shadow across the painted distance.
        glint = vec3(0.);
        occlusion = 1.;
        ambient = energy;
        solar = sun_power * max(0.,dot(n,sun_direction(clock.y)));
        key = energy + solar;
        return key;
    }
    if (f.origin.w == 4.) { energy += vec3(.138,.134,.152)*entry(1,CONFIG+1).rgb; }
    key = energy;
    energy *= open_sky(idx,p);
    ambient = energy;
    vec3 sun = sun_direction(clock.y);
    occlusion = 1.;
    // A wet ridge catches the open sky even on stages with no local lamps.
    // Use the same sky occlusion and sun shadow as the diffuse term.
    float facing = clamp(dot(n,dir),0.,1.);
    float fresnel = .022 + .38 * pow(1.-facing,5.);
    glint = energy*beads*fresnel*(.32+.68*max(0.,n.y));
    if (sun_power.r > .001) {
        float open = visible(idx,-1,p,p+sun*12000.);
        vec3 full = sun_power*diffuse(f.origin.w,n,sun);
        key += full;
        solar = full*open;
        energy += solar;
        if (beads > 0.) {
            vec3 halfway = normalize(sun+dir+vec3(.0001));
            float sun_glint = pow(max(0.,dot(n,halfway)),36.);
            glint += sun_power * open * beads * sun_glint * (.20+fresnel);
        }
        occlusion = min(occlusion,open);
    }
    float lamp_scale = entry(4,idx).y;
    if (lamp_scale <= 0.) { return energy; }
    int count = int(entry(0,CONFIG).w);
    for (int i=0; i<count; i++) {
        vec4 lamp = lamp_entry(0,i);
        vec3 delta = lamp.xyz-p;
        float dist = max(length(delta),.001);
        if (dist >= lamp.w) { continue; }
        vec3 l = delta/dist;
        vec3 power = lamp_entry(1,i).rgb * reach(dist,lamp.w) * lamp_scale;
        if (dot(power, power) == 0.) { continue; }
        int stopped = blocker(idx,-1,p,lamp.xyz);
        float open = stopped < 0 ? 1. : 0.;
        occlusion = min(occlusion,open);
        vec3 e = power*mix(.02,1.,open);
        vec3 contribution = e*diffuse(f.origin.w,n,l);
        energy += contribution;
        if (probe == i) {
            selected = contribution;
            obstacle = stopped;
        }
        vec3 half_vec = normalize(l+dir+vec3(.0001));
        float highlight = pow(max(dot(n,half_vec),0.),mix(9.,68.,specular));
        glint += e * specular * (.13+specular) * highlight;
        if (f.origin.w == 4.) {
            float edge = max(0.,dot(n.xy,l.xy));
            float grazing = sq(1.-clamp(n.z,0.,1.));
            float rim = sq(edge)*(.32+.6*grazing);
            glint += e*rim*(.57+specular);
            float spec = reach(dist, lamp.w * 1.65) * sq(edge) * open;
            glint += spec * lamp_entry(1,i).rgb * .139 * lamp_scale;
        }
    }
    return energy;
}

vec3 direct(int idx, Face f, vec3 p, vec3 n, vec3 dir, float specular, float beads,
            out vec3 glint, out float occlusion) {
    vec3 ambient, solar, selected, key;
    int obstacle;
    return direct_terms(idx,f,p,n,dir,specular,beads,glint,occlusion,-1,ambient,solar,
        selected,obstacle,key);
}

// A halo is visible when its source is visible. Testing the depth of each
// receiving pixel instead chops a circle off where it crosses the floor.
bool hidden_bulb(vec3 lamp) {
    int count = int(entry(0,CONFIG).z);
    for (int j=0; j<count; ++j) {
        vec2 st;
        if (hit(data_for(j),lamp,VIEW_DIR,65536.,st)>0.) { return true; }
    }
    return false;
}

vec3 bulb_glow(vec3 p) {
    vec3 radiance = vec3(0.);
    int count = int(entry(0,CONFIG).w);
    for (int i=0; i<count; i++) {
        vec3 lamp = lamp_entry(0,i).xyz;
        vec4 light = lamp_entry(1,i);
        if (light.a < .001) { continue; }
        vec2 d = abs(project_point(p-lamp));
        float r2 = dot(d,d);
        if (r2 > 4096. || hidden_bulb(lamp)) { continue; }
        vec3 core = light.rgb*light.a;
        float halo = .22*exp(-r2*.023) + .032*exp(-r2*.0035);
        float star = max(0.,1.-min(d.x,d.y)*1.25)*max(0.,1.-max(d.x,d.y)/4.3);
        float hot = exp(-r2*.36) + star*.56;
        radiance += core*(halo + hot*2.) + vec3(dot(core,vec3(.26)))*hot*hot;
    }
    return radiance;
}

// World-anchored variation. No history or frame number is needed for an arbitrary seek.
float hash2(vec2 xy) {
    vec3 q = fract(vec3(xy.xyx)*vec3(.1031,.1030,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}

uniform sampler2D radiance_map : filter_nearest, repeat_disable;

vec3 radiance(int index) {
    vec3 encoded = texelFetch(radiance_map,ivec2(index,0),0).rgb;
    return encoded*encoded / max(1.-encoded*encoded,vec3(.001));
}

vec3 indirect(int receiver, Face face, vec3 point, vec3 n) {
    if (receiver == 0 && entry(0,CONFIG+1).z > .5) { return vec3(0.); }
    float reception = entry(4,receiver).w;
    if (reception <= 0.) { return vec3(0.); }
    int count = int(entry(0,CONFIG+1).x);
    vec3 energy = vec3(0.);
    for (int i=0; i<count; i++) {
        int row = CONFIG + 2 + i;
        vec4 info = entry(0,row);
        int emitter = int(info.w);
        if (emitter == receiver) { continue; }
        // Same arithmetic as to_world(), with per-patch inputs cached by the stage.
        vec4 geometry = entry(4,row);
        float kind = entry(2,row).a;
        bool level = kind == 1. || kind == 3.;
        vec3 other = vec3(geometry.x,geometry.y/C,geometry.z/S);
        other += level ? vec3(0.,0.,-geometry.w/S) : vec3(0.,geometry.w/C,0.);
        vec3 delta = other-point;
        float distance2 = max(dot(delta,delta),.001);
        vec3 dir = delta*inversesqrt(distance2);
        float cosine = dot(n,dir);
        if (face.origin.w == 4.) { cosine = abs(cosine)*.86+.14; }
        float exit_cos = level ? -dir.y : -dir.z;
        if (kind == 4.) { exit_cos = abs(exit_cos); }
        float form = max(cosine,0.)*max(exit_cos,0.)*info.z/(PI*distance2+info.z);
        if (form<.00028) { continue; }
        vec3 exitance = radiance(i);
        if (max(exitance.r,max(exitance.g,exitance.b))*form<.000025) { continue; }
        energy += exitance*form*visible(receiver,emitter,point,other);
    }
    return energy * entry(1,CONFIG).w * reception;
}

// Only opted-in actor frames use the spare normal-map channel as a dye
// mask. The lower nibble marks ridges. The upper one mixes two water stores.
vec3 cloth_at(int owner, Face f, ivec2 uv) {
    if (f.origin.w != 4.) { return vec3(0.); }
    vec4 water = entry(3, owner);
    if (water.w < .5) { return vec3(0.); }
    float code = floor(texelFetch(slope_map,uv,0).b*255.+.5);
    if (code < 16.) { return vec3(0.); }
    float exposure = (floor(code/16.)-1.)/14.;
    float depth = mix(water.y,water.x,exposure);
    float ridge = mod(code,16.)/15.;
    return vec3(depth, ridge*(.30*depth+.70*water.z), 1.);
}

vec3 dye(vec3 cloth) {
    return vec3(1.) - cloth.x*vec3(.74,.69,.60);
}

uniform sampler2D tone_map : filter_nearest, repeat_disable;
uniform sampler2D ramp_table : filter_nearest, repeat_disable;
uniform vec3 tone_mode = vec3(0.);
const vec3 LUMA = vec3(.2126,.7152,.0722);

// Only the reflected diffuse term moves along a ramp. The delta is zero at open exposure.
vec3 ramp_delta(Face f, ivec2 uv, vec3 pigment, vec3 energy, vec3 key, out int shift) {
    shift = 0;
    if (tone_mode.x < .5 || all(equal(energy,key))) { return vec3(0.); }
    if (f.origin.w == 0.) {
        vec4 variant = entry(3,0);
        if (variant.w>.5 && variant.z>0.) {
            // A cross-fade is a mixture of two inks with no unique identity.
            if (variant.z<1.) { return vec3(0.); }
            uv += ivec2(variant.xy);
        }
    }
    ivec3 code = ivec3(texelFetch(tone_map,uv,0).rgb*255.+.5);
    if (code.r == 0) { return vec3(0.); }
    int row = code.r-1;
    float yk = max(dot(key,LUMA),1e-4);
    float ye = max(dot(energy,LUMA),1e-4);
    float stops = log2(ye/yk);
    vec2 g = floor(texelFetch(ramp_table,ivec2(15,row),0).rg*255.+.5);
    shift = clamp(int(floor((g.r+g.g/256.)*stops+.5)),-(code.b >> 4),code.b & 15);
    vec3 ink = texelFetch(ramp_table,ivec2(code.g+shift,row),0).rgb;
    float base = max(dot(pigment*key,LUMA),1e-6);
    float gain = log2(max(dot(pigment*energy,LUMA),1e-6)/base);
    if (tone_mode.z>0.) { gain = floor(tone_mode.z*gain+.5)/tone_mode.z; }
    float t = 1.-exp2(-max(0.,stops));
    vec3 d = ink*ink*mix(key/yk,vec3(1.)+tone_mode.y*(energy/ye-1.),t);
    return d*(base*exp2(gain)/max(dot(d,LUMA),1e-6)) - pigment*energy;
}

vec3 mirror_ray(int owner, vec3 point, vec3 ray, out float distance_to) {
    int count = int(entry(0,CONFIG).z);
    distance_to = 1e5;
    int first = -1;
    vec2 sample_st = vec2(0.);
    for (int j=0; j<count; j++) {
        if (j==owner || j==1) { continue; }
        vec2 st;
        float t = hit(data_for(j),point,ray,distance_to,st);
        if (t>0.) {
            first = j;
            sample_st = st;
            distance_to = t;
        }
    }
    if (first < 0) { return vec3(0.); }
    Face f = data_for(first);
    ivec2 uv = address(f,sample_st);
    vec3 col = pigment_at(art,f,uv).rgb;
    vec3 mat = pigment_at(surface_map,f,uv).rgb;
    vec3 cloth = cloth_at(first,f,uv);
    mat.r += max(0., .86-mat.r)*cloth.y;
    vec3 shine;
    float blocked;
    vec3 n = facet(f,sample_st,uv);
    vec3 ambient, solar, selected, key;
    int obstacle;
    vec3 light = direct_terms(first,f,point+ray*distance_to,n,-ray,mat.r,cloth.y,shine,blocked,
        -1,ambient,solar,selected,obstacle,key);
    if (entry(2,CONFIG+1).z > .5) {
        light += indirect(first,f,point+ray*distance_to,n);
    }
    vec3 pigment = col*col*dye(cloth);
    int shift;
    return pigment*(light+mat.g*entry(4,first).x*2.)+shine+ramp_delta(f,uv,pigment,light,key,shift);
}

vec3 wet_mirror(int owner, vec3 pos, vec3 n, float film, vec2 ripples, out vec4 trace) {
    vec2 grid = floor(vec2(pos.x,pos.z*S));
    float t = entry(2,CONFIG).x;
    float wave = sin(grid.y*2.7 + grid.x*.17 + t*1.9);
    float jitter = hash2(grid)-.5;
    vec2 spread = vec2(wave*.015+jitter*.014, jitter*.022);
    spread += vec2(n.x,n.z)*.18 + ripples;
    vec3 ray = normalize(vec3(spread.x,S+spread.y,-C));
    float path;
    vec3 reflected = mirror_ray(owner,pos,ray,path);
    trace = vec4(ray,path);
    float fade = 1.-smoothstep(8.,145.,path);
    reflected *= .18+.48*fade;
    int count = int(entry(0,CONFIG).w);
    for (int i=0; i<count; i++) {
        vec4 lamp = lamp_entry(0,i);
        vec3 delta = lamp.xyz-pos;
        if (delta.y < .01) { continue; }
        vec3 l = normalize(delta);
        // Uneven stone spreads a lamp into a ribbon down the floor.
        float d = max(.01,length(delta));
        float dx = (l.x-ray.x)*max(d,6.);
        float dy = dot(l,vec3(0.,C,S))-spread.y;
        float streak = exp(-sq(dx/(1.1 + .014*d))-sq(dy*2.65));
        float sheen = exp(-sq(dx/(3.+.04*d))-sq(dy*1.95));
        vec4 bulb = lamp_entry(1,i);
        float energy = (.68*streak+.26*sheen)*reach(d,lamp.w*1.75)*entry(4,owner).y;
        if (energy>.0002) {
            reflected += (bulb.rgb+.09*vec3(length(bulb.rgb))*streak)*
                energy*visible(owner,-1,pos,lamp.xyz);
        }
    }
    return film*reflected*(.82+.25*jitter+.11*wave);
}

// Contact occlusion is spatially limited. An airborne cel leaves the floor clear.
float contact(int owner, vec3 point) {
    if (entry(1,CONFIG).y < .5) { return 1.; }
    float shade = 0.;
    int count = int(entry(0,CONFIG).z);
    for (int j=2; j<count; j++) {
        if (j==owner) { continue; }
        Face f = data_for(j);
        if (f.span.w<.5 || horizontal(f)) { continue; }
        float dz = point.z*S - f.origin.y;
        float x = point.x-f.origin.x;
        float y = f.span.y + f.origin.z-point.y*C;
        if (abs(dz)>3. || x< -2. || x>f.span.x+2. || y<0. || y>f.span.y+4.) { continue; }
        float weight=0.;
        for (int k=-1; k<=1; ++k) {
            float u = floor(x)+.5+float(k);
            if (u<0. || u>=f.span.x) { continue; }
            for (int h=0; h<5; ++h) {
                vec2 st = vec2(u,y-.5-float(h));
                if (st.y<0. || st.y>=f.span.y) { continue; }
                if (covered(f,st)) {
                    weight += (k==0 ? .50:.25)*(1.-float(h)*.18);
                    break;
                }
            }
        }
        shade = max(shade,weight*exp(-dz*dz*.54));
    }
    return 1.-.84*shade;
}
