shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;
#include "stage.gdshaderinc"
#include "stage_weather.gdshaderinc"
#include "stage_vfx.gdshaderinc"
uniform int face_id;
uniform int probe_lamp = 0;
uniform sampler2D interaction_map : filter_nearest, repeat_disable;
uniform vec4 interaction_area;
uniform float snow_shed;

// Differentiate real displacement. The one-cell dry rim permits centered
// differences right up to a bank without sampling outside the texture.
vec4 relief_at(vec3 point, float water, float snow, out vec2 gradient) {
    gradient = vec2(0.);
    vec2 local = floor(vec2(point.x,point.z*S)) - interaction_area.xy;
    if (any(lessThan(local,vec2(0.))) || any(greaterThanEqual(local,interaction_area.zw))) {
        return vec4(0.);
    }
    ivec2 uv = ivec2(local)+ivec2(1);
    vec4 dx = texelFetch(interaction_map,uv-ivec2(1,0),0)-texelFetch(interaction_map,uv+ivec2(1,0),0);
    vec4 dz = texelFetch(interaction_map,uv-ivec2(0,1),0)-texelFetch(interaction_map,uv+ivec2(0,1),0);
    vec4 height = vec4(.47*water,0.,-.61*snow,.45*snow);
    gradient = clamp(vec2(dot(dx,height),dot(dz,height)*S),vec2(-.58),vec2(.58));
    return texelFetch(interaction_map,uv,0);
}
// Compensate Compatibility's two different approximations at the dark end.
// Invert its display curve with Newton steps so authored 8-bit values survive.
// Coefficients match https://github.com/godotengine/godot/blob/master/drivers/gles3/shaders/tonemap_inc.glsl
vec3 to_output(vec3 value) {
    vec3 srgb = clamp(value, vec3(0.), vec3(1.));
    vec3 target = pow((srgb + .055) / 1.055, vec3(2.4));
    if (!OUTPUT_IS_SRGB) { return target; }
    vec3 x = max(srgb, vec3(.024));
    for (int i = 0; i < 3; i++) {
        vec3 error = x*(.012522878 + x*(.682171111 + .305306011*x))-target;
        x -= error/(.012522878 + x*(1.364342222 + .915918033*x));
    }
    return x;
}

void fragment() {
    Face face = data_for(face_id);
    vec2 p = floor(UV * face.span.xy) + 0.5;
    ivec2 cell = address(face,p);
    vec4 ink = pigment_at(art,face,cell);
    if (ink.a < 0.5) { discard; }
    vec3 p3 = to_world(face,p);
    vec3 n = facet(face,p,cell);
    vec3 props = pigment_at(surface_map,face,cell).rgb;
    vec3 cloth = cloth_at(face_id,face,cell);
    props.r += max(0., .86-props.r)*cloth.y;
    vec4 weather = entry(3,CONFIG);
    vec4 sky = entry(2,CONFIG);
    float snow_layer = deposit(face_id,face,p,p3,weather.a*(1.-snow_shed),sky.z*.48);
    float outside = exposed(face_id,p3,sky.z*.48);
    vec4 track = vec4(0.);
    vec2 gradient = vec2(0.);
    float pool = props.b*weather.z*outside;
    if (interaction_area.z > 0. && outside > .0) {
        track = relief_at(p3,pool*(1.-weather.a),snow_layer,gradient);
        n = normalize(n+vec3(gradient.x,0.,gradient.y));
        snow_layer = clamp(snow_layer*(1.-.86*track.b) + .28*track.a*weather.a,0.,1.);
        pool = clamp(pool+track.r*weather.z*(1.-weather.a),0.,1.);
    }
    vec3 shine;
    float visibility;
    vec3 ambient, solar, selected, key;
    int obstacle;
    vec3 energy = direct_terms(face_id,face,p3,n,VIEW_DIR,props.r,cloth.y,shine,visibility,
        probe_lamp,ambient,solar,selected,obstacle,key);
    vec3 secondary = indirect(face_id,face,p3,n);
    energy += secondary;
    vec3 mirror = vec3(0.);
    float film = pool*(1.-snow_layer)*(1.-cloth.z);
    vec3 ripple = vec3(0.);
    if (horizontal(face) && outside>.0) {
        ripple = ripples(p3,weather.x,film);
        ripple.xy += .19*gradient*film;
    }
    if (horizontal(face) && film>.001 && entry(1,CONFIG).z>.5) {
        vec4 trace;
        mirror = wet_mirror(face_id,p3,n,film,ripple.xy,trace);
        if (entry(3,CONFIG+1).z > .5) {
            mirror = vfx_pass(mirror,p3,true,true,trace,film);
        }
        shine *= .35;
    }
    float dry = 1.-film*(horizontal(face) ? .36 : .11);
    vec3 pigment = mix(ink.rgb*ink.rgb*dye(cloth),vec3(.69,.8,.93),snow_layer);
    vec3 rgb = pigment * (energy*dry+props.g*entry(4,face_id).x*1.35) + shine + mirror;
    int shift;
    rgb += ramp_delta(face,cell,ink.rgb*ink.rgb*dye(cloth),energy,key,shift)*(1.-snow_layer)*dry;
    // Keep a fine film of scattered light on rough dark surfaces.
    if (horizontal(face)) {
        rgb += energy*film*(.012+track.g*.46);
        rgb *= 1.+weather.a*(track.a*.20-track.b*.22);
    }
    // Soft shoulder only above paper white. Preserve the differences between lit inks.
    rgb += ripple.z*(energy+vec3(.1,.14,.2)*entry(1,CONFIG+1).rgb);
    if (horizontal(face)) { rgb *= contact(face_id,p3); }
    vec3 precipitation = storm(p3);
    float haze = sky.w * (1.-.86*clamp((p3.z*S-entry(0,CONFIG+1).y)/max(10.,entry(0,CONFIG).y*.26),0.,1.));
    vec3 horizon_glow;
    vec3 haze_color = skylight(sky.y,UP,horizon_glow)*vec3(.19,.27,.39)+horizon_glow*.13;
    rgb = mix(rgb,haze_color,haze*.52) + precipitation;
    float peak = max(rgb.r,max(rgb.g,rgb.b));
    if (peak>.76) { rgb *= (.76+.24*(1.-exp(-4.16*(peak-.76))))/peak; }
    vec3 color = sqrt(max(vec3(0.),rgb + bulb_glow(p3)));
    int mode = int(entry(1,CONFIG).x);
    if (mode == 1) { color = ink.rgb; }
    if (mode == 2) { color = n*.5+.5; }
    if (mode == 3) { color = vec3(visibility); }
    if (mode == 4) { color = sqrt(secondary); }
    if (mode == 5) { color = sqrt(mirror); }
    if (mode == 6) {
        color = vec3(snow_layer,max(max(ripple.z*5.,cloth.y),track.g*film),max(film,cloth.x))+sqrt(precipitation);
    }
    if (mode == 7) { color = vec3(face.origin.y / entry(0,CONFIG).y); }
    if (mode >= 8 && mode <= 11) {
        vec3 probe = mode == 8 ? ambient : (mode == 9 ? solar : (mode == 10 ? selected : secondary));
        color = sqrt(probe / (1. + probe));
    }
    // Zero denotes an unstepped material or a ray that reached its lamp.
    if (mode == 12) { color = vec3(float(max(0,shift)),0.,float(max(0,-shift)))/15.; }
    if (mode == 13) { color = vec3(float(max(0,obstacle))/255.); }
    if (mode == 14) { color = sqrt(key / (1. + key)); }
    if (mode == 15) { color = sqrt(energy / (1. + energy)); }
    if (mode <= 1 && entry(3,CONFIG+1).z > .5) {
        color = vfx_pass(color,p3,horizontal(face) && face_id == 1,false,vec4(0.),0.);
    }
    ALBEDO = to_output(color);
}
