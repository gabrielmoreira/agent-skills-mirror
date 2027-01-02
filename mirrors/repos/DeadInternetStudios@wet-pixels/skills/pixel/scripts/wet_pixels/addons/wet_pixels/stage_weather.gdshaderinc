// Precipitation lives in depth lanes. A lane is shared between the fall, splash and expanding ring.
// Occlusion comes from the same world data as the lamps, independent of the shadow switch.
float exposed(int self_id, vec3 point, float wind) {
    // Actors never shelter the ground. Stop at the last horizontal plane.
    int count = int(entry(3,CONFIG+1).x);
    // Fixed eaves protect the same part of a floor in either wind direction.
    float shear = entry(2,CONFIG+1).a > .5 ? 0. : wind;
    for (int j=2; j<count; j++) {
        if (j==self_id) { continue; }
        Face f = data_for(j);
        if (!horizontal(f) || f.origin.z <= point.y*C+.01) { continue; }
        vec2 st;
        vec3 upwind = vec3(-shear*4096.,4096./C,0.);
        if (hit(f,point,upwind,1.,st)>0.) { return 0.; }
    }
    return 1.;
}

float mound(vec2 p) {
    vec2 k = floor(p);
    vec2 f = smoothstep(vec2(0.), vec2(1.),fract(p));
    return mix(mix(hash2(k),hash2(k+vec2(1.,0.)),f.x),
        mix(hash2(k+vec2(0.,1.)),hash2(k+vec2(1.)),f.x),f.y);
}

float deposit(int self_id, Face f, vec2 st, vec3 point, float amount, float wind) {
    if (amount <= .001 || f.origin.w==0.) { return 0.; }
    float grain = hash2(floor(st / abs(f.span.z)));
    float result = 0.;
    if (horizontal(f)) {
        // Grow connected drifts, stretched by the foreshortening of a horizontal plane.
        float bank = mound(st*vec2(.037,.135) + vec2(2.3,1.8));
        float clump = mound(st*vec2(.182,.4)-2.);
        float seam = abs(texelFetch(slope_map,address(f,st),0).r-.5);
        float edge = .53*bank + .26*clump + .035*grain + .067 + .3*seam;
        float depth = smoothstep(-.095,.075,amount-edge);
        result = depth*(.79+.1*bank+.055*clump+.015*grain);
    } else {
        for (int k=1; k<=3; ++k) {
            vec2 test = st-vec2(0.,float(k)*abs(f.span.z));
            if (test.y<0. || texelFetch(art,address(f,test),0).a<.5) {
                result=step(float(k)-.95+grain*.57,amount*2.35);
                break;
            }
        }
    }
    if (result > 0.) { result *= exposed(self_id,point,wind); }
    return result;
}

const int LANES = 6;
// These drops pass in front of the nearest scenery and land beyond the frame.
// Only the ground lanes above have impact sites in the visible water grid.
const int FOREGROUND = 3;
const float WIDTH = 11.;
const float FALL = 47.;

float lane_depth(float layer, float fraction) {
    float horizon = entry(0,CONFIG+1).y;
    float bottom = entry(0,CONFIG).y;
    float spacing = (bottom-horizon)/float(LANES);
    if (layer >= float(LANES)) {
        return bottom + (layer-float(LANES)+fraction)*max(spacing,bottom*.12);
    }
    return horizon + (layer+fraction)*spacing;
}

vec4 column(float index, float layer) {
    vec2 k = vec2(index,layer);
    float x = (index+.15+.70*hash2(k+91.43))*WIDTH;
    float z = lane_depth(layer,.09+.82*hash2(k+33.15));
    return vec4(x,z,hash2(k+71.93),hash2(k+5.33));
}

float travel(vec4 stream, float time) {
    return stream.z*FALL + time*(86.+49.*stream.w);
}

float drop_gate(float flight, vec4 stream, float rain) {
    return step(hash2(vec2(flight+stream.z,stream.w)*177.3),rain);
}

vec3 storm(vec3 point) {
    vec4 climate = entry(3,CONFIG);
    if (climate.r+climate.g<.001) { return vec3(0.); }
    vec4 clock = entry(2,CONFIG);
    float wind = clock.z*.48;
    float time = clock.x;
    vec2 p = project_point(point);
    vec3 outflow = vec3(0.);
    for (int layer=0; layer<LANES+FOREGROUND; ++layer) {
        float layer_id = float(layer);
        float z = lane_depth(layer_id,.5);
        float depth = (layer_id+1.)/float(LANES+FOREGROUND);
        float shear = p.x-wind*(p.y-z);
        float lane = floor(shear/WIDTH);
        vec4 stream = column(lane,layer_id);
        if (stream.y<=point.z*S || p.y>=stream.y) { continue; }
        float h = stream.y-p.y;
        float intensity = 0.;
        bool flake = false;
        if (climate.r>.001 && abs(shear-stream.x)<.54) {
            float phase = travel(stream,time)+h;
            float age = mod(phase,FALL);
            float tail = 2.+4.*depth;
            if (age<tail) {
                intensity = drop_gate(floor(phase/FALL),stream,climate.r) *
                    (.39+.52*depth)*(1.-age/tail*.78);
            }
        }
        if (climate.g>.001) {
            float phase = h + stream.z*39. + time*(10.+10.*stream.w);
            float y = mod(phase+1.,39.)-1.;
            float drift = 2.*sin(phase*.041+2.*time+stream.z*15.0);
            float radius = .6+step(.86,stream.z)*.42;
            if (abs(y)<radius && abs(shear-stream.x-drift)<radius &&
                drop_gate(floor((phase+1.)/39.),stream,climate.g)>0.) {
                flake=true;
                intensity=.42+.52*depth;
            }
        }
        if (intensity<.001) { continue; }
        vec3 hit_pos = vec3(p.x,h/C,stream.y/S);
        if (exposed(-1,hit_pos,wind)<.5) { continue; }
        vec3 sunlight;
        vec3 incident = skylight(clock.y,UP,sunlight)+sunlight*.60;
        int nlights = int(entry(0,CONFIG).w);
        for (int i=0; i<nlights; ++i) {
            vec4 source = lamp_entry(0,i);
            float strength = reach(distance(hit_pos,source.xyz),source.w);
            if (strength>.001) {
                incident += lamp_entry(1,i).rgb*strength*visible(-1,-1,hit_pos,source.xyz);
            }
        }
        outflow += intensity * incident * (flake ? vec3(.5,.62,.75) : vec3(.16,.23,.31));
    }
    return outflow;
}

// Timer rings can outlive the shower. Only a wet floor receives the reflected disturbance.
vec3 ripples(vec3 point, float rain, float film) {
    vec4 config = entry(0,CONFIG+1);
    int count = int(config.a);
    vec3 impact = vec3(0.);
    if (count > 0 && film > .001 && point.y < .01) {
        int base = textureSize(world_table,0).y-2;
        for (int i=0; i<count; i++) {
            vec4 source = entry(i%4,base+i/4);
            vec2 offset = vec2(point.x,point.z*S)-source.xy-.5;
            offset.y *= 2.25;
            float radius = length(offset);
            if (radius > 9.) { continue; }
            float age = source.z/800.;
            float delta = radius-7.5*sqrt(age);
            float crest = max(0.,1.-abs(delta)*1.12)*(1.-age)*film*min(1.5,source.w/1.5);
            impact.xy += crest*sign(delta)*offset/max(.8,radius)*.065;
            impact.z += crest*(.12+.14*step(age,.15));
        }
    }
    if (rain<.001) { return impact; }
    vec4 clock = entry(2,CONFIG);
    float wind = clock.z*.48;
    float horizon = config.y;
    float step_z = (entry(0,CONFIG).y-horizon)/float(LANES);
    float z = point.z*S;
    float middle = clamp(floor((z-horizon)/step_z),0.,float(LANES-1));
    float result = 0.;
    vec2 bend = vec2(0.);
    for (int layer=-1;layer<=1;++layer) {
        float band=middle+float(layer);
        if (band<0. || band>=float(LANES)) { continue; }
        float center = horizon + (band+.5)*step_z;
        float lane = floor((point.x-wind*(z-center-point.y*C))/WIDTH);
        for (int across=-1;across<=1;++across) {
            vec4 stream=column(lane+float(across),band);
            vec2 offset=vec2(point.x-stream.x-wind*(stream.y-center-point.y*C),(z-stream.y)*2.25);
            if (abs(offset.x)>5. || abs(offset.y)>5.) { continue; }
            float phase = (travel(stream,clock.x)+point.y*C)/FALL;
            float age=fract(phase);
            if (age > .82 || drop_gate(floor(phase),stream,rain)<.5) { continue; }
            float radius=length(offset);
            float delta=radius-5.3*age;
            float ring = max(0.,1.-abs(delta)*1.12)*(1.-age);
            result += ring*(.065+.14*step(age,.15));
            bend += ring*sign(delta)*offset/max(.8,radius)*.048;
        }
    }
    return vec3(bend,result)+impact;
}
