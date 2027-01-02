// Alpha prefix on the original integer ink grid. Each tile has a zero
// row and column. The hardware handles hidden RGB and clipped cels.
shader_type canvas_item;
render_mode unshaded,blend_disabled;
uniform float span;
void fragment() {
    int x=int(mod(floor(FRAGCOORD.x),span));
    ivec2 at=ivec2(floor(UV*vec2(textureSize(TEXTURE,0))));
    int weight=0;
    for(int k=0;k<x;k++) {
        weight+=int(round(255.*texelFetch(TEXTURE,at-ivec2(k,0),0).r));
    }
    COLOR=vec4(float(weight&255)/255.,float(weight>>8)/255.,0.,1.);
}
