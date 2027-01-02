// Silhouette, material and incident-light response at the selected exposure.
// Reuse the exact registered cel geometry, including the freely hanging cloth.
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D swatches : filter_nearest, repeat_disable;
varying vec4 attributes;
void vertex() { attributes=COLOR; }
void fragment() {
    vec4 mark = texture(TEXTURE, UV);
    if (mark.a < .125 || attributes.g>.92 || (attributes.g>.85 && attributes.g<.89)) { discard; }
    ivec2 at = ivec2(floor(mark.rg*255.0+0.5));
    vec3 surface = texelFetch(swatches,at+ivec2(768,0),0).rgb;
    COLOR=vec4(attributes.r,mark.b,.82*surface.r+.18*surface.g,1.);
}
