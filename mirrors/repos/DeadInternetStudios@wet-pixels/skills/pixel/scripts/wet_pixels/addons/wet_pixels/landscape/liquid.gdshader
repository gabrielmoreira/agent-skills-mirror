shader_type canvas_item;
render_mode unshaded, blend_disabled;
varying flat vec4 plan;
#include "stamp.gdshaderinc"
void vertex() {
    local_ink = VERTEX;
    first_mark = round(UV / TEXTURE_PIXEL_SIZE - VERTEX);
    plan = COLOR;
}
void fragment() {
    bool relief=plan.r>.75;
    if(relief!=(FRAGCOORD.x*SCREEN_PIXEL_SIZE.x>.5)) {discard;}
    vec4 raw=texelFetch(TEXTURE,mark_at(),0);
    if(raw.a<.5) {discard;}
    if(relief) {
        float word=round(raw.g*255.);
        vec2 n=(vec2(floor(word/16.),mod(word,16.))-8.)/7.;
        if(plan.a<.75) {n.x=-n.x;}
        vec2 basis=normalize(plan.gb*2.-1.);
        vec2 normal=n.x*basis+n.y*vec2(-basis.y,basis.x);
        raw.rg=clamp(normal*.5+.5,vec2(.0),vec2(1.));
    }
    COLOR=plan.r<.25?vec4(0.):raw;
}
