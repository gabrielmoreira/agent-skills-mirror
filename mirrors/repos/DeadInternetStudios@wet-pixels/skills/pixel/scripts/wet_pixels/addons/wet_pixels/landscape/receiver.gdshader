// Recover a point's elevation from the registered side view. Travel along
// the same ray as the caster to its coordinate on the sun's drawing plane.
// Ground lines are integers measured in the observer's plane in both passes.
shader_type canvas_item;
render_mode unshaded, blend_disabled;
uniform sampler2D sundial: filter_nearest, repeat_disable;
uniform sampler2D relief: filter_nearest, repeat_disable;
uniform sampler2D contact: filter_nearest, repeat_disable;
uniform sampler2D bounce: filter_linear, repeat_disable;
#include "canopy.gdshaderinc"
uniform vec2 inset;
uniform vec2 ray;
uniform float padding;

vec2 probe(vec2 pos, float foot) {
    vec4 mark = texture(sundial, pos/vec2(textureSize(sundial,0)));
    float root = dot(floor(mark.rg*255.+.5),vec2(1.,256.))-16384.;
    float dz = max(0.,(foot-root)/max(.13,ray.y));
    return vec2(mark.a*mark.b*smoothstep(1.0,3.8,foot-root),min(1.,dz/160.)*mark.a);
}

vec3 gather(vec2 pixel,float h) {
    vec2 grid=(pixel+inset+.5)*.25;
    vec2 res=vec2(textureSize(bounce,0));
    vec3 gain=vec3(0.);
    float w=0.;
    for(int y=-1;y<2;y++) {
        for(int x=-1;x<2;x++) {
            vec4 value=texture(bounce,(grid+vec2(float(x),float(y))*1.45)/res);
            float dz=(h+1.)-value.a*256.;
            float k=1./(1.+float(x*x+y*y)*.68+.021*dz*dz);
            gain+=k*(value.rgb-.5);
            w+=k;
        }
    }
    return .5+gain/max(.58,w);
}

void fragment() {
    vec4 here=texture(relief,UV);
    vec2 pixel=floor(FRAGCOORD.xy)+.5;
    float height=here.a>.56 ? round(here.r*255./here.a) : 0.;
    float foot=floor(pixel.y)+height;
    vec2 projected=pixel+vec2(padding,0.)+(ray+vec2(0.,1.))*height;
    vec2 sample0=probe(projected,foot);
    // Contact shadows stay sharp. The penumbra grows away from the caster.
    float soft=.91+3.46*sample0.y;
    float covered=sample0.x*2.;
    covered+=probe(projected+vec2(.72,.32)*soft,foot).x;
    covered+=probe(projected+vec2(-.72,-.32)*soft,foot).x;
    covered+=probe(projected+vec2(.32,-.72)*soft,foot).x;
    covered+=probe(projected+vec2(-.32,.72)*soft,foot).x;
    if(leafy) {
        vec2 dims=vec2(textureSize(sundial,0));
        float a=passage(projected/dims,height);
        a+=passage((projected+vec2(.71,.34))/dims,height);
        a+=passage((projected-vec2(.31,.67))/dims,height);
        covered=6.-(6.-covered)*(a/3.);
    }
    float coc=texture(contact,UV).a*(1.-smoothstep(.0,12.,height));
    vec3 reflected=gather(pixel,height);
    float shadow=1.-(1.-coc)*(1.-.94*(covered/6.));
    // The last three bits carry local contact, independent of the sun.
    float packed_mask=round(clamp(shadow,0.,1.)*31.)*8.+round(clamp(coc,0.,1.)*7.);
    COLOR=vec4(reflected,packed_mask/255.);
}
