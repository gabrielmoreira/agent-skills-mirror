// Sum the row coverage into a 24-bit table in the unoccupied part
// of the lighting viewport. Read back only from the light shader.
shader_type canvas_item;
render_mode unshaded,blend_disabled;
void fragment() {
    ivec2 at=ivec2(floor(UV*vec2(textureSize(TEXTURE,0))));
    int weight=0;
    for(int k=1;k<=at.y;k++) {
        vec2 halves=texelFetch(TEXTURE,ivec2(at.x,k),0).rg;
        ivec2 value=ivec2(round(halves*255.));
        weight+=value.x+(value.y<<8);
    }
    COLOR=vec4(float(weight&255),float((weight>>8)&255),float(weight>>16),255.)/255.;
}
