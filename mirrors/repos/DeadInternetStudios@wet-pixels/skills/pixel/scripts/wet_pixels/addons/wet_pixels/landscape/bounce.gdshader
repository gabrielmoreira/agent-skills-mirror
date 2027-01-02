// Gather one diffuse bounce from the painted cards, in their ground-line
// coordinates. The sample lattice travels with the world when the camera pans.
// The output is signed irradiance centred at 1/2, plus receiver elevation.
shader_type canvas_item;
render_mode unshaded, blend_disabled;
uniform sampler2D sundial: filter_nearest, repeat_disable;
uniform sampler2D relief: filter_nearest, repeat_disable;
uniform sampler2D pigment: filter_nearest, repeat_disable;
uniform sampler2D soil: filter_nearest, repeat_disable;
#include "canopy.gdshaderinc"
uniform vec2 ray;
uniform vec2 camera;
uniform float padding;
uniform vec2 inset;

float sky(vec2 pixel, float height) {
    vec2 uv=(pixel+vec2(padding,0.)+vec2(ray.x,1.+ray.y)*height)/vec2(textureSize(sundial,0));
    vec4 mark=texture(sundial,uv);
    float base=dot(round(mark.rg*255.),vec2(1.,256.))-16384.;
    return passage(uv,height)*(1.-mark.a*mark.b*smoothstep(1.,4.,floor(pixel.y)+height-base));
}

void fragment() {
    vec2 dims=vec2(textureSize(relief,0));
    vec2 pixel=floor(FRAGCOORD.xy)*4.-inset+1.5;
    vec4 at=texture(relief,pixel/dims);
    float height=at.a>.59 ? round(255.*at.r/at.a) : 0.;
    float ground=1.-smoothstep(1.,12.,height);
    vec3 incoming=vec3(0.);
    float closed=.0;
    float total=.0;
    vec2 dir=vec2(.311,-.9504);
    // A golden-angle spiral samples narrow apertures near contact and wider
    // ones across a lane. Opposite faces do not exchange radiance in-plane.
    for(int i=0;i<30;i++) {
        float s=(float(i)+.5)/30.;
        float radius=5.+s*s*69.;
        vec2 delta=round(dir*radius);
        dir=vec2(-.73737*dir.x-.67549*dir.y,.67549*dir.x-.73737*dir.y);
        vec2 here=pixel+delta;
        if (min(here.x,here.y)<0. || max(here.x/dims.x,here.y/dims.y)>=1.) {continue;}
        vec2 uv=here/dims;
        vec4 data=texture(relief,uv);
        float z=data.a>.59 ? round(255.*data.r/data.a) : 0.;
        float up=z-height;
        float run=delta.y+up;
        vec3 displacement=vec3(delta.x,run*1.41,up);
        float span=length(displacement);
        float projection=max(.0,up/span);
        float weight=1.-smoothstep(24.,104.,span);
        float separate=smoothstep(.7,4.2,abs(run));
        float wall=max(0.,run/span)*.61;
        float facing=mix(wall,projection,ground);
        // Keep a little occlusion where a vertical plane meets the ground.
        float view=mix(separate,1.,ground);
        float f=weight*view*facing;
        total+=.61+.39*(1.-s);
        closed+=weight*max(projection,wall*.45)*view*smoothstep(.5,8.,up);
        if(f>.002) {
            vec4 source=texture(pigment,uv);
            vec3 tint=source.rgb+texture(soil,(camera+here)/vec2(textureSize(soil,0))).rgb*(1.-source.a);
            float light=sky(here,z);
            float kind=floor(round(data.b*255./max(.01,data.a))/16.);
            if(kind==11. || kind==12.) {light+=1.3;}
            incoming+=f*tint*tint*(.32+light);
        }
    }
    incoming/=max(1.,total);
    closed/=max(1.,total);
    vec3 diffuse=incoming*2.35-closed*vec3(.76,.72,.68);
    COLOR=vec4(clamp(.5+.75*diffuse,.02,.98),(height+1.)/256.);
}
