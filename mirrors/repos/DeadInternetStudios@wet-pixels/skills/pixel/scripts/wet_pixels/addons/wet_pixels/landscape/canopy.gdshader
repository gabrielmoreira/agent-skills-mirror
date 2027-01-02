// The same painted tips as the colour pass, seen along the sun's ray.
// Store optical depth, not opacity. Independent overlapping strokes add.
// Adjacent layers share a knot, so reconstruction only needs one fetch.
shader_type canvas_item;
render_mode unshaded, blend_add;
varying flat vec3 stem;
#include "stamp.gdshaderinc"
void vertex() {
    local_ink = VERTEX;
    first_mark = round(UV / TEXTURE_PIXEL_SIZE - VERTEX);
    stem = COLOR.rgb;
}

void fragment() {
    vec4 leaf = texelFetch(TEXTURE,mark_at(),0);
    if(leaf.a<.08) { discard; }
    float level=floor(255.*stem.b+.5)-floor(local_ink.y);
    float course=floor(2.*stem.g+.5);
    float sheet=leaf.b==0.?1.:leaf.b;
    if(floor(3.*FRAGCOORD.y*SCREEN_PIXEL_SIZE.y)!=course) {discard;}
    vec3 receiver=(course*2.+vec3(0.,1.,2.))*45.;
    vec3 above=smoothstep(receiver+3.,receiver+18.,vec3(level));
    COLOR=vec4((.48*sheet*stem.r*leaf.a)*above,1.);
}
