// A cel's baked relief is measured at rest. Recover the whole moving body
// above the same world foot when its support is in the air, tails included.
shader_type canvas_item;
render_mode unshaded;
varying vec3 support;
#include "stamp.gdshaderinc"
void vertex() {
    local_ink = VERTEX;
    first_mark = round(UV / TEXTURE_PIXEL_SIZE - VERTEX);
    support=COLOR.rgb;
}
void fragment() {
    vec4 data=texelFetch(TEXTURE,mark_at(),0);
    if(support.b<.5) {
        float ground=dot(round(support.rg*255.),vec2(1.,256.))-16384.;
        data.r=clamp((ground-floor(FRAGCOORD.y))/255.,0.,1.);
        if(support.b>.36) {
            data.b=mod(round(data.b*255.),16.)/255.;
        }
    }
    if(support.b>.54 && support.b<.58) {
        // Ordinary slope nibbles are 1 to 15. A zero high nibble
        // distinguishes a hand-coloured, transmitting leaf surface.
        data.g=mod(round(data.g*255.),16.)/255.;
    }
    COLOR=data;
}
