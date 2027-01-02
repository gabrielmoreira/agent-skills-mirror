shader_type canvas_item;
render_mode unshaded;

// Integer-grid buffers. The scene and material passes use the same poses.
uniform sampler2D ink_tex: filter_nearest, repeat_disable;
uniform sampler2D data_tex: filter_nearest, repeat_disable;
uniform sampler2D cast_tex: filter_nearest, repeat_disable;
uniform sampler2D mirror_tex: filter_nearest, repeat_disable;
uniform sampler2D base_tex: filter_nearest, repeat_disable;
uniform sampler2D surface_tex: filter_nearest, repeat_disable;
uniform sampler2D horizon_tex: filter_nearest, repeat_enable;
uniform sampler2D tide_tex: filter_linear, repeat_disable;
uniform vec4 tide_grid;
uniform vec4 extras;
uniform vec2 camera;
uniform vec2 extent;
uniform vec2 screen_size;
uniform float flight_strip;
uniform float time;
uniform float transport;
uniform float hour;
uniform vec4 air; // wind, overcast, fog, flash
uniform vec4 wet; // rain, snow, ground film, snowpack
uniform vec4 season;
uniform int study;
uniform int lamp_count;
uniform vec4 lamps[48];
uniform vec4 tints[48];
uniform vec4 directions[48];
uniform int print_count;
uniform vec4 print_boxes[12];
uniform vec2 print_at[12];
#include "brim.gdshaderinc"

float cell_rand(vec2 p) {
    vec3 n = fract(vec3(p.xyx) * vec3(0.1031, 0.11369, 0.13787));
    n += dot(n, n.yzx + 19.19);
    return fract((n.x + n.y) * n.z);
}

float noise_at(vec2 p) {
    vec2 i = floor(p);
    vec2 q = fract(p);
    q = q * q * (3.0 - 2.0 * q);
    return mix(mix(cell_rand(i), cell_rand(i + vec2(1.0,0.0)), q.x),
               mix(cell_rand(i + vec2(0.0,1.0)), cell_rand(i + 1.0), q.x), q.y);
}

float sq(float x) { return x * x; }
float luma(vec3 x) { return dot(x, vec3(0.265, 0.623, 0.112)); }
float sat(float x) { return clamp(x, 0.0, 1.0); }

vec4 image_on_water(vec2 view) {
    vec2 sample_at=clamp(floor(view*screen_size),vec2(0.),screen_size-1.);
    return texelFetch(mirror_tex,ivec2(sample_at),0);
}

// A second, refracted image is seen through the moving surface.
// Sample on the authored pixel lattice; no blends across adjacent cels.
vec4 below_water(vec2 pixel,vec2 warp) {
    vec2 at=floor(pixel)+round(warp);
    if(any(lessThan(at,vec2(0.))) || any(greaterThanEqual(at,screen_size))) {return vec4(0.);}
    return texelFetch(mirror_tex,ivec2(at+vec2(0.,screen_size.y)),0);
}

vec3 immersed(vec3 bed, vec4 body, float flux, float day) {
    vec3 dye=body.rgb*vec3(.69,.98,1.1)+body.a*vec3(.018,.074,.096);
    dye+=vec3(.07,.17,.13)*body.a*max(-.39,flux)*day;
    return bed*(1.-body.a*.87)+dye*.87;
}
#include "surf.gdshaderinc"

vec4 distant(vec2 p, float band) {
    return texture(horizon_tex, (p + vec2(0.0, band * 256.0)) / vec2(extent.x, float(textureSize(horizon_tex,0).y)));
}

vec4 triad(vec2 p,float band,vec3 key) {
    vec4 ink=distant(p,band);
    // Three keyed skies share exactly one alpha mask. Preserve that boundary
    // through every blend, including a cloud crossing the solar limb.
    vec3 neutral=ink.rgb*key.z + distant(p,band+4.).rgb*key.y + distant(p,band+8.).rgb*key.x;
    if (textureSize(horizon_tex,0).y>3072) {
        // At the two complementary crossings, take a path through an
        // artist-defined colour scale indexed by the day painting's value.
        int index=int(round(255.*luma(ink.rgb)));
        ivec2 at=ivec2(index,3072+int(band));
        int offset=key.x>key.z?4:0;
        vec3 value=texelFetch(horizon_tex,at+ivec2(0,offset),0).rgb;
        float turn=max(key.x,key.z)*key.y*4.;
        neutral=mix(neutral,value,turn*.93);
    }
    ink.rgb=neutral;
    return ink;
}

vec3 overhead(vec2 p,float day,float height,vec2 solar,vec2 lunar,bool raw) {
    float blue=1.-smoothstep(-.32,.058,height);
    float bright=smoothstep(.034,.49,height);
    float low=(1.-blue)*(1.-bright);
    bright*=(1.-blue);
    float dawn=1.-smoothstep(8.,11.,hour);
    vec3 exposure=raw?vec3(0.,0.,1.):vec3(blue,low,bright);
    vec2 slip=vec2(floor(camera.x*.56),0.);
    vec2 space=p-slip;
    vec2 flow=vec2(floor(camera.x*.36+time*2.84+transport*2.7),0.);
    vec4 sky=triad(raw?p:space,0.,exposure);
    vec4 cloud=triad(raw?p:p-flow,1.,exposure);
    vec4 rock=triad(raw?p:p-vec2(floor(camera.x*.10),0.),2.,exposure);
    vec4 rim=triad(raw?p:p-vec2(floor(camera.x*.04),0.),3.,exposure);
    vec3 dome=sky.rgb;
    if (raw) {
        dome=mix(dome,cloud.rgb,cloud.a);
        dome=mix(dome,rock.rgb,rock.a);
        return mix(dome,rim.rgb,rim.a);
    }
    vec2 q=p-solar;
    vec2 m=p-lunar;
    float r=length(q);
    float moon=length(m);
    float sun_up=smoothstep(-.14,.02,height);
    float moon_up=1.-smoothstep(-.17,.085,height);
    float clean=1.-air.y;
    float pink=low*dawn;
    float afterglow=exp(-sq((height+.168)*7.));
    float altitude=sat(1.-p.y/117.);
    vec3 sun_glow=mix(vec3(1.,.648,.148),vec3(.99,.664,.624),pink)*clean;
    float sunbeam=exp(-r*.0064);
    float lunarbeam=exp(-moon*.013);
    vec3 pearl=vec3(.211,.55,1.);
    float point=cell_rand(floor(space));
    if(point>.9981){
        float pulse=.31+.55*(point-.9981)/.0019+.105*sin(time*1.72+space.x);
        dome+=pulse*blue*altitude*clean;
    }
    dome=mix(dome,dome.bgr*vec3(.7,.8,.99)+vec3(.2,.07,.15),pink*altitude*.39);
    dome+=vec3(.08,-.013,.051)*afterglow*(.48+altitude*.59);
    dome+=sun_glow*sun_up*(.145*sunbeam+.67*exp(-r*.021));
    dome+=pearl*blue*clean*(.226*lunarbeam+.19*exp(-moon*.038));
    if (r<17.5) {
        dome=mix(dome,vec3(1.,1.,.816)+.12*bright,clean*sun_up);
    }
    if (moon<13.5 && length(m+vec2(7.,4.))>12.5) {
        dome=mix(dome,vec3(.773,.982,1.),clean*moon_up);
    }
    cloud.rgb+=sun_glow*sun_up*(.115*sunbeam+.47*exp(-r*.03));
    cloud.rgb+=pearl*blue*clean*.24*lunarbeam;
    cloud.rgb+=vec3(.023,.081,.235)*pink;
    float opening=.24*sun_up*smoothstep(0.,.5,luma(cloud.rgb)-.36)*exp(-r*.018);
    dome=mix(dome,cloud.rgb,cloud.a*(1.-opening));
    vec3 cold=mix(vec3(.067,.10,.197),vec3(.46,.606,.704),day);
    dome=mix(dome,cold*(.46+luma(dome)),air.y*.79);
    vec3 mountain=rock.rgb;
    vec3 forest=rim.rgb;
    mountain+=vec3(-.06,.08,.20)*pink;
    forest+=vec3(-.032,.04,.125)*pink;
    vec3 haze=vec3(1.,.433,.175)*low+vec3(.65,.82,.824)*bright+pearl*blue;
    mountain+=haze*(.33*sunbeam*sun_up+.12*lunarbeam*moon_up)*clean;
    forest+=haze*(.1*sunbeam*sun_up+.063*lunarbeam*moon_up)*clean;
    float snowline=max(season.w,wet.w*.94);
    vec3 ice=mix(vec3(.21,.32,.59),vec3(.91,.96,1.),day);
    vec3 chalk=mix(vec3(.48,.63,.83),vec3(.976,.99,.998),smoothstep(.31,.91,luma(mountain)));
    mountain=mix(mountain,chalk*ice,snowline*.82);
    vec4 green=distant(p-vec2(floor(camera.x*.04),0.),3.);
    float grove=smoothstep(.0,.117,green.g-green.b);
    forest=mix(forest,forest*vec3(1.59,.77,.71)+vec3(.086,.032,.016)*day,season.z*grove);
    forest=mix(forest,ice*(.83*luma(green.rgb)+.27),snowline*.82);
    mountain=mix(mountain,cold*(.27+luma(mountain)),.55*air.y);
    forest=mix(forest,cold*(.10+luma(forest)),.48*air.y);
    vec2 sample_flight=p-camera;
    if(sample_flight.y<flight_strip) {
        sample_flight.y+=screen_size.y;
        vec4 stroke=texture(cast_tex,sample_flight/vec2(textureSize(cast_tex,0)));
        if(stroke.a>.05) {
            vec3 ink=stroke.rgb/max(.001,stroke.a);
            float rise=1.-smoothstep(.013,.18,blue-.76);
            float rimlight=smoothstep(.12,.49,luma(ink));
            vec3 hue=mix(ink*vec3(.69,.75,.9),ink*vec3(1.34,.73,.77),low);
            hue+=rimlight*sunbeam*sun_up*vec3(.42,.23,.09);
            float alpha=rise*(1.-air.z*.57)*(1.-air.y*.36);
            if(stroke.a<.81) {
                dome=mix(dome,hue,alpha*.52);
            } else {
                dome=mix(dome,hue,alpha*.91);
                mountain=mix(mountain,hue,alpha*.87);
            }
        }
    }
    dome=mix(dome,mountain,rock.a);
    return mix(dome,forest,rim.a);
}

vec3 horizon(vec2 p, float day, float height, float ember, vec2 orb, bool raw) {
    vec2 delta = p - orb;
    float distance_sun = length(delta);
    float up = sat(p.y / 98.0);
    float night = 1.0 - day;
    float clear_air = 1.0 - air.y;
    vec3 paper = distant(p, 0.0).rgb;
    vec3 sky = mix(vec3(0.026,0.058,0.167), vec3(0.26,0.48,0.68), up);
    vec3 fire = mix(vec3(0.40,0.25,0.56), vec3(1.0,0.55,0.236), sat(up * 1.35));
    if (hour < 12.0) { fire = mix(vec3(0.23,0.42,0.65), vec3(1.0,0.63,0.55), sat(up * 1.7)); }
    sky = mix(sky, paper, day);
    sky = mix(sky, fire, ember * 0.95);
    sky = mix(sky, mix(vec3(0.075,0.11,0.18), vec3(0.50,0.61,0.69),day), air.y * 0.83);
    float pin = cell_rand(floor(p));
    if (pin > 0.9978) {
        sky += (0.32 + (pin - 0.998) * 218.0 + 0.1 * sin(time * 2.0 + p.x)) * night * clear_air;
    }
    vec3 glow = mix(vec3(0.19,0.49,0.89), vec3(1.0,0.74,0.29), day);
    sky += (0.16 * exp(-distance_sun * 0.008) + 0.36 * exp(-distance_sun * 0.028)) * glow * clear_air;
    if (distance_sun < 16.0 && height > -0.02) {
        sky = mix(sky, vec3(1.0,0.99,0.78), clear_air);
    }
    if (distance_sun < 12.0 && height <= -0.02 && length(delta + vec2(7.0, -4.0)) > 11.0) {
        sky = mix(sky, vec3(0.89,0.98,1.0), clear_air);
    }
    vec2 slide = vec2(floor(time * (3.7 + air.x * 2.6)), 0.0);
    vec4 cloud = distant(p - (raw ? vec2(0.0) : slide), 1.0);
    vec3 cloud_tint = mix(vec3(0.22,0.33,0.53), vec3(1.0), day);
    cloud_tint = mix(cloud_tint, vec3(1.0,0.69,0.53), ember);
    cloud_tint *= 1.0 - air.y * 0.45;
    sky = mix(raw ? paper : sky, raw ? cloud.rgb : cloud.rgb * cloud_tint, cloud.a);
    vec4 ranges = distant(p, 2.0);
    vec4 woods = distant(p, 3.0);
    vec3 hills = ranges.rgb;
    vec3 forest = woods.rgb;
    if (!raw) {
        vec3 ambient = mix(vec3(0.14,0.24,0.46), vec3(1.0), day);
        ambient = mix(ambient, vec3(0.72,0.48,0.61), ember);
        ambient *= 1.0 - air.y * 0.27;
        hills = hills * ambient + vec3(0.03,0.068,0.15) * night;
        hills = mix(hills, sky, 0.08 + 0.47 * ember + air.z * 0.28);
        forest = forest * ambient + vec3(0.017,0.027,0.088) * night;
        forest = mix(forest, sky, 0.038 + 0.18 * ember + air.z * 0.36);
    }
    if (!raw) {
        float snowline = max(season.w, wet.w * 0.94);
        float grove = smoothstep(0.0,0.12,woods.g - woods.b);
        vec3 misted = mix(vec3(0.48,0.63,0.83),vec3(0.98,0.98,1.0),smoothstep(0.44,0.96,luma(ranges.rgb)));
        hills = mix(hills, misted * mix(vec3(0.21,0.32,0.59),vec3(0.91,0.96,1.0),day) * (1.0 - 0.24 * air.y), snowline * 0.83);
        forest = mix(forest, forest * vec3(1.37,0.93,0.85) + vec3(0.086,0.032,0.016) * day, season.z * grove);
        forest = mix(forest, vec3(0.44,0.57,0.72) * (luma(woods.rgb)+0.29) * (0.32 + day * 0.68), snowline * 0.81);
    }
    sky = mix(sky, hills, ranges.a);
    return mix(sky, forest, woods.a);
}

float cloud_shadow(vec2 p) {
    vec2 at = p + vec2(-time * (6.0 + 14.0 * air.x), time * 0.47);
    float angle = at.x - at.y * 0.74;
    float a = noise_at(vec2(angle, at.y) * vec2(0.0045, 0.008));
    float b = noise_at(vec2(angle, at.y) * vec2(0.012, 0.019));
    return smoothstep(0.35,0.69,a*.77+b*.23);
}

uniform vec4 charts[48]; // light foot, height, pair of charts, apparent width
uniform vec2 fan_size;
uniform float columns;
vec4 field_at(vec2 pixel) {
    vec4 c=texture(cast_tex,pixel/vec2(textureSize(cast_tex,0)));
    return vec4(c.rgb,floor(round(c.a*255.)/8.)/31.);
}
float fan_occluder(vec2 card,vec2 at,float span) {
    vec2 sample_at=card+clamp(at,vec2(.5),fan_size-.5);
    vec4 cutout=texture(cast_tex,sample_at/vec2(textureSize(cast_tex,0)));
    float bias=span-round(cutout.r*255.);
    return cutout.g*cutout.a*smoothstep(1.,3.8,bias);
}

#include "aperture.gdshaderinc"
float visibility(int index,vec2 pixel,float h) {
    vec4 slot=charts[index];
    if(slot.z<0.) {return 1.;}
    float axis=floor(pixel.y)+h-slot.x;
    float span=abs(axis);
    if(span<2.1) {return 1.;}
    float n=slot.z*2.+step(.0,axis);
    vec2 offset=vec2(screen_size.x,0.)+vec2(mod(n,columns),floor(n/columns))*fan_size;
    vec2 delta=vec2(pixel.x-lamps[index].x,slot.y-h);
    vec2 at=(atan(delta,vec2(span))*.31830988618+.5)*fan_size;
    float center=fan_occluder(offset,at,span);
    vec2 pitch=vec2(.71,.64)*(fan_size/vec2(192.,134.))*slot.w;
    float coverage=2.*center;
    coverage+=fan_occluder(offset,at+vec2(pitch.x,.29),span);
    coverage+=fan_occluder(offset,at+vec2(-pitch.x,-.29),span);
    coverage+=fan_occluder(offset,at+vec2(.32,-pitch.y),span);
    coverage+=fan_occluder(offset,at+vec2(-.32,pitch.y),span);
    float transmittance=through_flame(int(slot.z),delta,axis,slot.w);
    return .16+.84*transmittance*(1.-coverage/6.);
}

#include "borrow.gdshaderinc"

vec3 lamps_at(vec2 pixel, vec3 paint, float level, float gloss, bool water) {
    vec3 lit = vec3(0.0);
    vec3 smoke=vec3(0.);
    for(int i = 0; i < 48; i++) {
        if(i >= lamp_count) { break; }
        vec4 lamp = lamps[i];
        vec4 tint = tints[i];
        vec4 axis = directions[i];
        // The red relief channel gives a foreground pixel's original ground line.
        if (level > 0.5 && pixel.y + level > axis.w) { continue; }
        vec2 delta = pixel - lamp.xy;
        float span = tint.w == 5.0 ? axis.z : 0.0;
        if(abs(delta.x) > lamp.z * 1.56 + span) { continue; }
        if(water && delta.y > 0.0) {
            float lift=max(.0,charts[i].y);
            float dy=delta.y-lift*1.84;
            float splashy=noise_at(vec2(pixel.x*.027,pixel.y*.34+time*1.75));
            float bend=5.*sin(pixel.y*.4+time*3.5)+floor((splashy-.5)*17.);
            float streak=exp(-abs(delta.x+bend)*.085);
            float exposure=exp(-abs(dy)*(.011+.012*float(dy<0.)));
            float split_light=.45+.94*smoothstep(.22,.74,splashy);
            lit+=tint.rgb*lamp.w*streak*exposure*split_light*.53;
        }
        if(abs(delta.y) > lamp.z * 1.8 + span) { continue; }
        float spot = 1.0;
        if(tint.w == 2.0) {
            delta.y *= 1.2;
        } else if(tint.w == 3.0) {
            delta.y *= 1.8;
            spot = 0.80 * (1.0 - smoothstep(5.0, 32.0, level));
        } else if(tint.w == 4.0) {
            float cone = dot(normalize(delta + 0.001), axis.xy);
            spot = smoothstep(axis.z - 0.12, axis.z + 0.06, cone);
        } else if(tint.w == 5.0) {
            delta -= axis.xy * clamp(dot(delta, axis.xy), -axis.z, axis.z);
        }
        float d = length(delta) / (lamp.z * (tint.w == 1.0 ? 1.48 : 1.0));
        if(d > 1.0) { continue; }
        // A wick hanging above deep water and the colour behind it can
        // share a screen pixel without sharing a point in the world.
        if (tint.w==1. || tint.w==0. || tint.w==7.) {
            float dz=level-charts[i].y;
            vec3 offset3=vec3(delta.x,delta.y+dz,dz);
            float weight=smoothstep(.15,.83,charts[i].y/lamp.z);
            float physical=length(offset3)/(lamp.z*(tint.w==1.?1.48:1.));
            d=min(1.,mix(d,physical,weight));
        }
        float k = lamp.w * spot * visibility(i,pixel,level);
        float falloff = sq(1.0 - d) / (1.0 + d * d * 0.45);
        vec3 pigment=mix(paint,vec3(luma(paint)),.36);
        vec3 diffuse = tint.rgb * (0.207 + pigment * 1.1);
        // Trace the short luminous column in humid air in front of the wick.
        // Leave the painted core and the silhouette of a nearer wall intact.
        if(tint.w==1. || tint.w==6.) {
            float stop=charts[i].x;
            float clear=level<.5 || stop<.1 ? 1.: 1.-smoothstep(3.,25.,pixel.y+level-stop);
            float wetness=clamp(.17*wet.x+.4*wet.z+.82*air.z,.0,1.);
            float width=clamp(.21*lamp.z,9.,17.)*(1.+.6*wetness);
            float q=length(delta*vec2(1.,.92))/width;
            vec3 gold=tint.rgb*vec3(1.,.63,.37);
            float bloom=(.18+.13*wetness)*exp(-1.3*q)+.09*exp(-5.*q*q);
            smoke+=clear*gold*lamp.w*bloom;
        }
        lit += diffuse * falloff * k + tint.rgb * (0.18 + gloss * 0.6) * exp(-9.0 * d) * k;
    }
    return smoke + lit / (1.0 + 0.63 * max(lit.r, max(lit.b,lit.g)));
}

#include "stillwater.gdshaderinc"
#include "shallows.gdshaderinc"

vec3 river(vec3 bed, vec2 p, vec2 uv, float depth, float day, float ember, vec2 orb, float sun, vec4 swell) {
    vec2 g = p * vec2(0.030, 0.21);
    float v1 = noise_at(g + vec2(-time * 0.56, time * 0.24));
    float v2 = noise_at(g * vec2(2.4,1.28) + vec2(time * 0.55, -time * 0.81));
    float phase = time * 1.7 + 3.2 * v1;
    float waves = sin(p.y * 0.29 + phase) + sin(p.x * 0.032 + p.y * 0.17 + phase);
    float fine = sin(floor(p.y * 0.56) * 1.69 + 1.7 * phase + p.x * 0.03);
    vec2 offset = round(vec2(waves * 1.24 + fine * 1.26, (v2 - 0.5) * 2.8 + fine * 0.5));
    vec2 grid = (p - tide_grid.xy) / tide_grid.zw;
    vec2 stride = 4.0 / tide_grid.zw;
    float wave = texture(tide_tex, grid).r - 0.502;
    float sx = texture(tide_tex, grid + vec2(stride.x,0.0)).r - texture(tide_tex, grid - vec2(stride.x,0.0)).r;
    float sy = texture(tide_tex, grid + vec2(0.0,stride.y)).r - texture(tide_tex, grid - vec2(0.0,stride.y)).r;
    // Resolve the fine flow separately from the interactive grid, whose
    // normal is a chord over eight drawing pixels. An object crossing the
    // river follows the same changing surface as its reflected image.
    vec2 tilt=swell.gb;
    offset += round(vec2(sx, sy) * 31.0+tilt*vec2(4.5,5.5));
    vec4 reflected = image_on_water(uv + offset / screen_size);
    vec3 surface = bed * vec3(0.84,1.018,1.06);
    surface += vec3(-0.02,0.06,0.05) * floor(waves * 1.4) * 0.17;
    vec2 local=p-shore.xy;
    float near_scale=.0;
    if(any(lessThan(local,vec2(0.))) || any(greaterThanEqual(local,shore.zw))) {
        // A fish at the meniscus has almost no refracted path left.
        // Fall back to the full excursion as the layer sinks away.
        vec4 under=below_water(p-camera,vec2(0.));
        vec4 swaying=below_water(p-camera,-.34*offset);
        near_scale=smoothstep(.22,.96,under.a);
        vec4 fish=mix(swaying,under,smoothstep(.115,.47,max(under.a,swaying.a)));
        surface=immersed(surface,fish,.25*waves,day);
        // Scales turn the light of the sky window into a narrow band
        // of returned colour even when the sun is behind the bridge.
        surface+=fish.rgb*near_scale*vec3(.84,.71,.37)*(.53+.45*day+.33*ember);
    }
    float fresnel=.022+.978*pow(1.-clamp(.411+.12*sy+.044*fine,.1,.9),5.);
    float m = mix(.46+.09*v2,fresnel,near_scale);
    vec3 deep_tint = reflected.rgb * vec3(0.82,0.91,1.0);
    surface = mix(surface * (1.0 - reflected.a * m) + deep_tint * m, vec3(0.16,0.74,0.72), 0.08);
    float facets = floor(v1 * 4.1 + v2 * 1.7) - 2.5;
    surface += facets * vec3(0.019, 0.030, 0.022);
    float horizontal = abs(p.x - orb.x + 28.0 * waves + 9.0 * fine);
    float beam = exp(-horizontal * 0.014);
    float sparkle = v2 * 0.55 + v1 * 0.4 + 0.087 * fine + 0.064 * waves;
    float spec = 0.90 - beam * 0.15;
    float glint = smoothstep(spec, spec + 0.03, sparkle) * (0.62 + beam);
    glint += step(0.77, v2) * step(0.79, fine) * 0.11;
    // Capillary wave crests can chop the sun into two colours over a
    // handful of pixels. Carry them through the parent wave's envelope.
    float cusp=cos(.177*p.x+.819*p.y+phase*1.6-2.*time+.45*waves);
    float strand=cos(.117*p.x-.617*p.y+phase+2.34*time+.67*fine);
    float fray=.62*cusp+.38*strand;
    float needle=smoothstep(.54,.65,fray);
    glint*=.21+.35*smoothstep(-.28,-.19,fray)+.44*needle;
    glint+=smoothstep(.77,.82,sparkle)*needle*.44;
    glint*=1.-.91*near_scale;
    surface += vec3(0.37,0.61,0.53) * step(0.81, v1) * (1.0 - depth) * 0.28;
    surface += mix(vec3(0.85,1.0,0.87), vec3(1.0,0.76,0.43), ember) * glint * (0.74 + sun * 0.37);
    surface += beam * vec3(0.185,0.17,0.12) * (0.72 + ember);
    surface += (wave * 1.4 - sx * 0.62 - sy * 1.2) * vec3(0.59,0.87,0.83);
    surface += vec3(0.36,0.62,0.60) * smoothstep(0.024,0.124,sx+sy);
    float ridge=-tilt.y*.84+tilt.x*.47;
    float sail=.47+.61*v1+.17*fine;
    float curve=.29*swell.r+.37*ridge;
    float ink=sign(curve)*floor(abs(curve)*9.+.18)*.111;
    surface+=vec3(.18,.36,.33)*ink;
    float scrape=.11*(v1-.5)+.086*fine;
    float cut=smoothstep(.438,.506,ridge*sail+scrape);
    float cap=swell.a*(.54+.71*v2+.16*fine)+.14*ridge+scrape;
    float froth=.38*step(.362,cap)+.48*step(.515,cap)+.14*step(.73,cap);
    vec3 gleam=mix(vec3(.66,.93,1.),vec3(.92,1.,.88),day);
    gleam=mix(gleam,vec3(1.,.78,.53),ember*.65);
    surface=mix(surface,gleam,min(.97,.31*cut+.74*froth));
    return meniscus(surface, p, v2, fine);
}


vec3 garden(vec3 base, vec2 p, bool ground, float medium, float response, vec3 map, float cover) {
    // Leaf temperature follows the pigment mask without tinting timber or skin.
    float autumn = season.z;
    float spring = season.x;
    float winter = season.w;
    float lum = luma(base);
    float green = smoothstep(0.012, 0.091, base.g - max(base.r * 0.89, base.b * 1.09));
    float warmth = noise_at(p * vec2(0.013,0.008));
    if (medium == 3.0) { autumn *= 0.06; spring *= 0.12; }
    if (medium == 15.0) { autumn *= 0.52; }
    float field = float(ground && map.b < 0.15 && map.r < 0.05);
    if (medium == 2.0 || medium == 3.0 || medium == 4.0 || field > 0.0 || medium == 15.0) {
        vec3 amber = mix(vec3(0.22,0.074,0.17),vec3(0.87,0.24,0.13),smoothstep(0.06,0.59,lum));
        amber = mix(amber,vec3(1.0,0.874,0.30),smoothstep(0.46,0.92,lum));
        amber.g += (warmth - 0.4) * 0.38;
        if (field > 0.0) {
            amber = mix(vec3(0.42,0.33,0.23),vec3(0.95,0.75,0.32),smoothstep(0.35,0.83,lum));
        }
        base = mix(base,amber,green * autumn * (0.20 + 0.76 * smoothstep(0.03,0.60,warmth)));
        base = mix(base,vec3(0.16,0.29,0.35) + lum * vec3(0.31,0.40,0.46),green * winter * 0.84);
        vec3 young = mix(vec3(0.035,0.30,0.21),vec3(0.79,0.96,0.38),smoothstep(0.11,0.82,lum));
        if (medium == 2.0) {
            float blossom = smoothstep(0.59,0.77,warmth) * smoothstep(0.3,0.63,lum);
            young = mix(young,vec3(0.61,0.075,0.16) + lum * vec3(0.62,0.93,0.935),blossom);
        }
        base = mix(base,young,green * spring * 0.78);
    }
    if (wet.w > 0.005 && !(medium == 11.0 || medium == 12.0 || medium == 5.0 || medium == 8.0)) {
        float grain = noise_at(p * 0.21);
        float drift = grain * 0.15 + noise_at(p * vec2(0.044,0.096)) * 0.36;
        float cap = 0.0;
        if (ground) {
            float walk = map.b > 0.28 && map.b < 0.4 ? 0.48 : 0.0;
            cap = smoothstep(0.631,0.659,wet.w * 0.89 + drift - walk + cell_rand(p) * 0.055);
            if (map.b > 0.57 && map.b < 0.77) { cap = 0.0; }
            if (map.b > 0.81) { cap *= 0.12; }
        } else {
            float slope = response;
            if (medium == 9.0) { slope = 0.72 + smoothstep(0.13,0.3,lum) * 0.18 + response * 0.09; }
            cap = smoothstep(0.85, 0.91, slope * 0.93 + drift * 0.63 - (1.0 - wet.w) * 0.59);
            if (medium == 2.0 || medium == 3.0) {
                cap = smoothstep(0.67,0.74, slope * 0.49 + lum * 0.33 + drift * 0.91 - (1.0 - wet.w) * 0.72);
            }
        }
        vec3 powder = mix(vec3(0.46,0.66,0.81),vec3(0.99,0.992,1.0),sat(0.10 + drift * 0.72 + lum * 0.98));
        powder = floor(powder * 26.0 + 0.5) / 26.0;
        base = mix(base,powder,cap * smoothstep(0.06,0.4,wet.w));
    }
    return base;
}

vec3 storm_film(vec3 ink, vec2 p, vec2 uv, vec3 map, float cover, float slope, float day) {
    float moisture = wet.z;
    if (moisture < 0.003) { return ink; }
    float soil = map.b > 0.29 && map.b < 0.39 ? 1.0 : 0.0;
    float low = (1.0 - map.g) * 0.89 + noise_at(p * vec2(0.035,0.11)) * 0.25;
    float puddle = smoothstep(0.72,0.778,low + (moisture - 1.0) * 0.65 + soil * 0.072);
    float d = smoothstep(0.08,0.42,moisture);
    if (cover < 0.5) {
        float rim = max(0.0, 1.0 - abs(low - 0.714 - (1.0 - moisture) * 0.65 + soil * 0.072) * 53.0);
        vec3 reflection = image_on_water(uv + vec2(round(sin(p.y*0.7+time*2.7))*0.002,0.0)).rgb;
        vec3 burn = ink * vec3(0.62,0.77,0.83);
        ink = mix(ink,burn,moisture * (0.76 + soil * 0.24));
        vec3 reflected = reflection * 0.8 + vec3(0.18,0.32,0.42);
        ink = mix(ink,reflected, puddle * d * (0.44 + soil * 0.23));
        ink += vec3(0.19,0.29,0.31) * rim * d;
    } else {
        ink *= 1.0 - moisture * 0.13;
        ink += vec3(0.19,0.28,0.34) * pow(max(0.0,slope),3.0) * d;
    }
    return ink;
}

// Enamel rides on unused low-bit patterns of the metal response.
// Interference between the two returns is measured at three wavelengths.
// Keep the broad hue in shallow steps and the white shoulder very narrow.
vec3 pearl(vec2 slope, float film, vec3 base, vec3 lamp, float side, float altitude,
           float sky, float direct, float snow, float damp) {
    vec3 n=normalize(vec3(slope, sqrt(max(.0004,1.-dot(slope,slope)))));
    vec3 sun=normalize(vec3(-side*.91,-.21-.89*abs(altitude),.22+.24*abs(altitude)));
    vec3 h=normalize(sun+vec3(0.,0.,1.));
    float l=max(0.,dot(n,sun));
    float half_angle=max(.0,dot(n,h));
    float ci=clamp(.59*l+.41*n.z,0.,1.);
    float ct=sqrt(max(0.,1.-(1.-ci*ci)/(1.61*1.61)));
    float inside=2.*1.61*ct*(273.+film*38.+damp*17.);
    vec3 rays=.5+.5*cos(6.2831853*inside/vec3(641.,538.,453.));
    rays=floor(rays*4.+.5)/4.;
    float shoulder=smoothstep(.78,.97,half_angle);
    float bright=smoothstep(.961,.997,half_angle);
    float reflected=mix(.3,1.,smoothstep(.05,.81,luma(base)));
    float return_light=(.012+.019*sky)+direct*(.021+.102*shoulder);
    float up=smoothstep(.39,.91,-n.y);
    float wash=1.-snow*up;
    vec3 color=vec3(.78,.97,1.08)*(.72+.42*rays);
    vec3 gleam=color*(.041+.32*shoulder)+bright*vec3(.92,.87,.69);
    vec3 ink=(rays-.46)*return_light*reflected;
    ink+=direct*gleam*(.21+damp*.25);
    ink+=lamp*(rays-.15)*(.093+.27*up);
    return ink*wash;
}

void fragment() {
    vec2 pixel = floor(UV * screen_size) + 0.5;
    vec2 p = pixel + camera;
    vec2 texel = 1.0 / screen_size;
    vec4 ground = texelFetch(base_tex,clamp(ivec2(p),ivec2(0),ivec2(extent)-ivec2(1)),0);
    vec4 floor_map = texelFetch(surface_tex, ivec2(p), 0);
    vec3 terrain = floor_map.rgb;
    vec4 paint = texture(ink_tex, UV);
    vec4 data = texture(data_tex, UV);
    float cover = paint.a;
    vec3 pigment = paint.rgb / max(0.001, cover);
    vec3 code = round(data.rgb * 255.0 / max(0.001, data.a));
    float level = code.r;
    float material = floor(code.b / 16.0);
    float response = mod(code.b, 16.0) / 15.0;
    vec2 normal = (vec2(floor(code.g / 16.0), mod(code.g, 16.0)) - 8.0) / 7.0;
    bool canopy=cover>.56 && material==2. && code.g<16.;
    if(canopy) {normal.x=.0;}
    normal *= step(0.5, cover);
    float tag=mod(code.b,4.);
    bool enamel=(material==10. || material==5.) && (tag==1. || tag==2.) && cover>.998;
    float film=0.;
    if (enamel) {
        film=floor(mod(code.b,16.)*.25)*2.+tag-1.;
        response=smoothstep(.28,.92,-normal.y);
    }
    float clock = (hour - 6.0) * 6.2831853 / 24.0;
    float height = sin(clock);
    float side = cos(clock) * mix(-1.0, 1.0, smoothstep(-0.25, 0.03, height));
    float day = smoothstep(-0.19, 0.28, height);
    float night = 1.0 - day;
    float ember = exp(-sq((height - 0.032) * 4.74));
    float clear_air = 1.0 - air.y;
    float sun = smoothstep(-0.045, 0.26, height) * clear_air;
    float gold = exp(-sq((height - 0.15) * 2.65)) * clear_air;
    // The solar disc and crescent follow separate, continuous orbits.
    vec2 solar=vec2(camera.x+screen_size.x*(.371-.201*cos(clock)),62.-169.*height);
    vec2 lunar=vec2(camera.x+screen_size.x*(.47+.332*cos(clock)),75.+55.*height);
    vec2 orb=mix(lunar,solar,smoothstep(-.25,.04,height));
    bool raw = study == 1;
    bool water = terrain.r > 0.08 && cover < 0.5;
    float intensity = 1.0 - 0.72 * air.y;
    float dusk = max(1.0 - smoothstep(-0.02,0.32,height), 0.53 * air.y);
    vec3 color = ground.rgb;
    if (ground.a < 0.5) {
        if (textureSize(horizon_tex,0).y > 1024) {
            color=overhead(p,day,height,solar,lunar,raw);
        } else {
            color=horizon(p,day,height,ember,orb,raw);
        }
    }
    if (study == 0) {
        float cloud = cloud_shadow(p + vec2(level * side, 0.0));
        vec4 field = field_at(pixel);
        float contact=mod(round(texture(cast_tex,pixel/vec2(textureSize(cast_tex,0))).a*255.),8.)/7.;
        float occlusion=field.a;
        vec3 bounced=(field.rgb-.5)*1.33333;
        float direct = (1.0 - occlusion * .87) * (1.0 - .71 * cloud);
        vec3 imprint = vec3(0.);
        bool standing=round(terrain.b*255.)==186.;
        bool spring=round(terrain.b*255.)==187.;
        vec3 pool_light=vec3(0.);
        vec4 current=vec4(0.);
        if (cover < .999 && print_count > 0) {
            for (int j=0; j<12; j++) {
                if (j>=print_count) { break; }
                vec2 at = p - print_boxes[j].xy;
                if (all(greaterThanEqual(at,vec2(0.))) && all(lessThan(at,print_boxes[j].zw))) {
                    vec4 code_at = texelFetch(base_tex,ivec2(at+print_at[j]),0);
                    vec3 press=(code_at.rgb*255.-128.)/127.;
                    if(terrain.r>.08) { current+=vec4(press,1.-code_at.a); }
                    else { imprint+=press; }
                }
            }
            imprint *= (1.-cover)*(1.-wet.y*.27-wet.x*.58);
            normal += imprint.gb*1.35;
        }
        float facing = dot(normal, vec2(-side * 0.9, -0.77));
        direct *= 1.0 + facing * 0.34;
        if (terrain.r > .08 && cover < .999) {
            if(standing) {
                color=flooded(p,UV,color,terrain,solar,lunar,day,height,sun,ember,current);
            } else if(spring) {
                color=well_water(p,UV,color,floor_map,current,day,sun,direct,ember,pool_light);
            } else {
                color = river(color, p, UV, terrain.r, day, ember, orb, sun, current);
            }
        }
        vec2 coast_at = p - shore.xy;
        vec3 glow = vec3(0.);
        bool toe=littoral && material==7. && level<36. && terrain.r>.08;
        if (!standing && !spring && (cover < .999 || toe) && all(greaterThanEqual(coast_at, vec2(0.))) && all(lessThan(coast_at,shore.zw))) {
            float splash;
            vec4 rolled = surf_ink(coast_at,p,ground.rgb,color,float(terrain.r>.08),day,ember,orb,glow,splash);
            color=rolled.rgb;
            if(toe && cover>0.) {
                cover*=1.-splash;
                level*=cover;
                material*=step(.5,cover);
            }
            water=rolled.a>.5 && cover < .5;
        }
        if (ground.a > 0.5 || cover > 0.0) {
            vec3 base = mix(color, pigment, cover);
            if (!water) {
                base = garden(base,p,cover < 0.5,canopy?1.:material,response,terrain,cover);
                if (print_count > 0) {
                    float pit = max(0.,-imprint.r);
                    float bank = max(0.,imprint.r);
                    base *= 1.+.23*bank-.46*pit;
                    base += vec3(-.082,-.124,-.11)*wet.z*pit;
                }
                base = storm_film(base,p,UV,terrain,cover,max(0.0,-normal.y),day);
            } else {
                float ice = wet.w * (1.0 - smoothstep(0.12,0.49,terrain.r + noise_at(p * 0.16) * 0.22));
                base = mix(base,vec3(0.64,0.84,0.87),ice * 0.83);
            }
            vec3 shade = mix(vec3(.158,.246,.433), vec3(.355,.48,.671), day);
            shade = mix(shade, vec3(.34,.26,.49), ember * .73);
            shade += air.y * day * vec3(.245,.264,.216);
            vec3 ambient = base * shade + vec3(0.012,0.023,0.065) * night;
            vec3 radiance = mix(vec3(.785,.672,.41), vec3(.99,.53,.127), gold);
            vec3 lit = ambient + base * radiance * direct * sun;
            lit += night * base * direct * vec3(0.064,0.109,0.199) * clear_air;
            lit += ember * (1.0 - sun) * base * vec3(0.27,0.088,0.036) * (0.3 + direct);
            lit += vec3(0.028,0.013,0.009) * sun * (1.0 - cloud);
            float recess = occlusion * (0.30 + 0.70 * clear_air);
            lit *= 1.0 - 0.10 * recess;
            lit += vec3(0.032,0.052,0.091) * recess * day;
            if (!water && cover < 0.5) {
                vec3 penumbra = mix(vec3(0.064,0.08,0.25),vec3(0.25,0.28,0.49), day);
                lit = mix(lit, penumbra * (0.67 + 0.58*luma(base)), recess * (0.26 + gold*0.18));
            }
            lit += clamp(bounced,vec3(-.175),vec3(.21))*(.11+.53*base)*(day*.94+.12)*mix(vec3(1.),vec3(1.,.75,.54),gold);
            if (material==15.) {
                lit+=base*vec3(.043,.16,.21)*(.27+.66*day+.43*ember);
            }
            if (material==8. || material==5.) {
                float grazing=(.20+.57*occlusion+.21*cloud);
                lit+=grazing*base*(day*.39+ember*.26+night*.14);
                if (material==8.) {
                    lit+=base*vec3(.12,.17,.18)*smoothstep(.42,.89,luma(base));
                }
            }
            if (material == 5.0) {
                lit += base * (night * .13 + .055 + air.y * .18);
            }
            float edge = max(0.0, facing) * smoothstep(0.62, 1.03, facing);
            float reflectivity = material == 10.0 || material == 12.0 ? 0.54 : 0.10;
            if (enamel) { reflectivity=.082; }
            lit += vec3(1.0,0.80,0.44) * edge * reflectivity * sun * (0.5 + gold);
            lit += night * vec3(0.08,0.14,0.22) * edge * clear_air;
            if (material == 11.0 || material == 12.0) {
                vec3 fire = mix(vec3(0.88,0.22,0.038), vec3(1.34,0.937,0.48), response);
                // Painted emitters keep their hue. Window glass warms as the sky fades.
                if (material == 11.0) { fire = base * (1.36 + response * 0.31) + 0.04 * response; }
                lit = mix(lit, fire, dusk * (0.59 + response * 0.38));
            }
            vec3 local = lamps_at(pixel, base, level, reflectivity, water);
            float mask = material == 11.0 || material == 12.0 ? 0.15 : 1.0;
            lit += local * mask * (material == 5.0 ? 0.61 : 1.0);
            if(reflector_count>0) {
                lit+=secondary(pixel,level,base,height,side,sun,enamel);
            }
            if(enamel) {
                lit+=pearl(normal,film,base,local,side,height,
                    day*clear_air,direct*sun,wet.w,wet.z);
            }
            lit = mix(lit, 0.78 + (lit - 0.78) / (1.0 + max(vec3(0.0), lit - 0.78) * 2.3), dusk);
            if (water) { lit += vec3(0.016,0.055,0.092) * night; }
            if (!water && material != 5.0 && material != 11.0) {
                float height_in_air = smoothstep(12.0,215.0,level);
                vec3 skylight = mix(vec3(0.26,0.43,0.60),vec3(0.93,0.58,0.39),ember);
                float leaf = float(material == 2.0 || material == 3.0);
                // Sky return ties the value of high, distant canopies together.
                float diffuse=day*(.031+height_in_air*.11)*(1.+leaf*.52);
                lit=mix(lit,skylight,diffuse*(canopy?.31:1.));
                if(canopy) {
                    vec3 sky_diffuse=vec3(.269,.203,.131);
                    lit+=base*sky_diffuse*(.72*day+.24*ember+.17*night);
                }
                float return_light = day * (1.0 - smoothstep(0.0,42.0,level)) * cover;
                lit += vec3(0.028,0.030,0.002) * return_light * (1.0 - occlusion);
            }
            // The plane behind the buildings catches the colour of the air.
            // Use ground depth so translation and waving branches do not wash
            // individual strokes in and out of the atmosphere.
            float line = p.y+level;
            float leaf = float(material==2. || material==3. || material==15.);
            float range = (1.-smoothstep(193.,314.,line))*mix(.39,1.,leaf);
            float groves = (1.-smoothstep(236.,331.,line))*leaf;
            float firstlight = 1.-smoothstep(7.,10.,hour);
            vec3 far_tint=mix(vec3(.064,.167,.355),vec3(.29,.592,.618),day);
            far_tint=mix(far_tint,mix(vec3(.86,.344,.287),vec3(.91,.466,.403),firstlight),ember*.94);
            float airy = clamp(.41*range+.124*groves,0.,.68)*(canopy?.15:1.);
            if(material==15.) {
                float falls=smoothstep(.04,.19,base.b-base.r);
                airy*=.62-.50*falls;
                far_tint=mix(far_tint,vec3(.213,.433,.53),falls*.7);
            }
            if(material==5. || material==8.) { airy*=.15; }
            if(water) { airy*=.09; }
            lit=mix(lit,far_tint*(.81+.34*luma(lit)),airy);
            if(material==5.) {
                 lit+=vec3(.07,.058,.027)*day*smoothstep(.35,.76,luma(base));
            }
            if(cover>.56 && material==0.) {
                // Very thin suspended films can transmit light through
                // the reverse face. Preserve the ink of the vein network.
                float dye=smoothstep(.22,.91,response);
                vec3 silk=mix(vec3(.69,.972,1.),vec3(1.,.945,.61),day*.93);
                lit+=silk*(.42+.26*night+.19*ember)*dye;
                lit+=base*(.16+.17*night);
            }
            // Small steps on the bright shoulder keep warm grain and white
            // blossoms apart on the sun-facing side.
            float high=max(lit.r,max(lit.g,lit.b));
            float peak=max(.0,high-.790);
            lit*=1.-.86*peak/max(.01,high)*(peak*2.35)/(1.+peak*2.35);
            float heel=(1.-smoothstep(.0,.8,cover))*contact;
            if(!water) {
                lit*=1.-vec3(.48,.46,.36)*heel;
                lit+=vec3(.012,.009,.021)*heel;
            }
            if(material==8. && night>.01 && littoral && !standing && !spring && terrain.r>.08
                   && all(greaterThanEqual(coast_at,vec2(0.))) && all(lessThan(coast_at,shore.zw))) {
                // A drop of sea water carries a little of the same living light.
                float tiny=cell_rand(floor(p));
                float crest=smoothstep(.33,1.12,luma(pigment))*(.46+.63*tiny);
                lit+=night*vec3(.098,.737,.819)*crest*cover;
            }
            color=lit+(glow+pool_light)*(1.-cover);
        }
        if (air.z > 0.01) {
            float vapor = noise_at(p * vec2(0.007,0.042) + vec2(-time * air.x * 0.24, time * 0.01));
            float curtain = (0.27 + 0.91 * (1.0 - smoothstep(128.0,472.0,p.y)) + 0.44 * vapor);
            vec3 fog = mix(vec3(0.22,0.29,0.48), vec3(0.83,0.87,0.88),day);
            color = mix(color, fog, sat(air.z * curtain * (0.93 - 0.45 * cover)));
        }
        color += vec3(0.36,0.43,0.54) * air.w * (0.62 + 0.42 * max(0.0,-normal.y));
        color = mix(color, vec3(luma(color)) * vec3(0.83,0.96,1.10), air.y * (material == 5.0 ? 0.13 : 0.29));
    } else {
        color = color * (1.0 - cover) + paint.rgb;
        if (study == 2) { color = data.rgb; }
        if (study == 3) { color = vec3(field_at(pixel).a); }
        if (study == 6) { color = (field_at(pixel).rgb-.5)*2.8+.43; }
        if (study == 4) { color = image_on_water(UV).rgb; }
        if (study == 5) { color = terrain; }
        if (study == 8) {
            vec3 masked=vec3(0.);
            float total=0.;
            for(int i=0;i<48;i++) {
                if(i>=lamp_count) {break;}
                vec4 lamp=lamps[i];
                float fall=max(0.,1.-length(lamp.xy-pixel)/(lamp.z*1.23));
                if(fall<=.001 || charts[i].z<0.) {continue;}
                float vis=visibility(i,pixel,level);
                total+=fall*lamp.w;
                masked+=fall*lamp.w*vec3(vis*.88,vis*.74,.16+.52*vis);
            }
            color=.071*color+masked/(1.+total*.51);
        }
    }
    COLOR = vec4(color, 1.0);
}
