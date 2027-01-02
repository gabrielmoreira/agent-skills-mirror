// Weighted coverage only. The ink pass still draws a single sharp cel.
shader_type canvas_item;
render_mode unshaded,blend_add;
varying float amount;
void vertex() {
    amount=COLOR.r;
}
void fragment() {
    float ink=texture(TEXTURE,UV).a;
    COLOR=vec4(ink*amount,0.,0.,1.);
}
