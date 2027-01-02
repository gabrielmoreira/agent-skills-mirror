// Paint the ground line of the frontmost blocker as seen from the sun.
// Order in this view runs from the nearest ground toward the horizon.
shader_type canvas_item;
render_mode unshaded, blend_disabled;
varying vec3 caster;

#include "stamp.gdshaderinc"
void vertex() {
    local_ink = VERTEX;
    first_mark = round(UV / TEXTURE_PIXEL_SIZE - VERTEX);

    caster=COLOR.rgb;
}

void fragment() {
    float coverage = texelFetch(TEXTURE,mark_at(),0).a;
    if(coverage < .30) { discard; }
    COLOR=vec4(caster.rg,caster.b*coverage,1.);
}
