// A pair of angular charts per flame. Invert the angular projection,
// undo the keel rotation, then test the source texel in the original cel.
shader_type canvas_item;
render_mode unshaded, blend_disabled;
uniform vec2 slot;
uniform float edge;
uniform vec4 crop[96];
uniform vec2 rotors[96];
varying vec4 card;
void vertex() {
    card=COLOR;
}
void fragment() {
    float depth=round(card.r*255.);
    vec2 polar=(fract((FRAGCOORD.xy-vec2(edge,0.))/slot)-.5)*3.14159265;
    vec2 offset=tan(polar)*depth;
    int index=254-int(round(card.a*255.));
    if(index>=0) {
        vec2 v=rotors[index];
        offset=vec2(dot(offset,v),dot(offset,vec2(-v.y,v.x)));
    }
    if(card.b>.49) {offset.x=-offset.x;}
    vec2 atlas=UV+offset*TEXTURE_PIXEL_SIZE;
    if(index>=0) {
        vec4 bounds=crop[index];
        vec2 ink_at=atlas/TEXTURE_PIXEL_SIZE;
        if(any(lessThan(ink_at,bounds.xy))||any(greaterThanEqual(ink_at,bounds.zw))) {discard;}
    }
    float ink=texture(TEXTURE,atlas).a;
    if(ink<.34) {discard;}
    COLOR=vec4(card.r,card.g*ink,0.,1.);
}
