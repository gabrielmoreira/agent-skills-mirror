// Follow a camera ray up from the registered surface, testing each interval
// against the moving blocker field seen by the sun. Coordinates on the floor
// advance in y as height increases. The phase stays locked to world pixels.
shader_type canvas_item;
render_mode unshaded, blend_disabled;
uniform sampler2D sundial:filter_nearest, repeat_disable;
uniform sampler2D relief:filter_nearest, repeat_disable;
uniform sampler2D surface:filter_nearest, repeat_disable;
uniform float padding;
#include "canopy.gdshaderinc"
uniform vec2 ray;
uniform vec2 camera;
uniform vec2 inset;
uniform float time;
uniform float transport;
uniform vec4 sky;
uniform vec4 wet;

float pin(vec2 p) {
    vec3 n=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    return fract((n.x+n.y)*n.z+dot(n,n.yzx+13.63));
}

float veil(vec2 p) {
    vec2 i=floor(p);
    vec2 q=fract(p);
    q=q*q*(3.-2.*q);
    return mix(mix(pin(i),pin(i+vec2(1.,0.)),q.x),
               mix(pin(i+vec2(0.,1.)),pin(i+1.),q.x),q.y);
}

float visibility(vec2 uv, float foot,float height) {
    vec4 mark=texture(sundial,uv);
    float base=dot(round(mark.rg*255.),vec2(1.,256.))-16384.;
    return passage(uv,height)*(1.-mark.a*mark.b*smoothstep(.86,3.8,foot-base));
}

void fragment() {
    vec2 step0=floor(FRAGCOORD.xy)*2.-inset;
    vec2 pixel=step0+.5;
    vec2 pos=camera+pixel;
    vec2 dims=vec2(textureSize(relief,0));
    vec4 at=texture(relief,pixel/dims);
    float z=at.a>.59?round(255.*at.r/at.a):0.;
    vec2 sd=vec2(textureSize(sundial,0));
    vec2 ud=vec2(textureSize(surface,0));
    vec2 start=(pixel+vec2(padding,0.))/sd;
    vec2 pitch=vec2(ray.x,1.+ray.y)/sd;
    float phase=fract(dot(mod(floor(pos/2.),vec2(16.)),vec2(.75487766,.56984029)));
    // Two offsets straddle the reconstructed footprint, breaking up thin
    // slits through foliage. Opposite samples trade sides at each step.
    vec2 shift=vec2(.63,-.44)/sd;
    float lit=0.;
    float mass=0.;
    float vapor=0.;
    float depth=max(0.,164.-z);
    float dp=depth/32.;
    float high=exp(-dp/77.);
    float base=exp(-(z+phase*dp)/77.)*.0137*dp;
    vec2 flow=vec2(transport*20.,time*1.1);
    float falloff=1.;
    for(int i=0;i<32;i++){
        float h=z+(float(i)+phase)*dp;
        float foot=pixel.y+h;
        float v=visibility(start+pitch*h+shift,foot,h);
        if(i%4==0) {
            vec2 ground=pos+vec2(0.,h);
            vec2 local=ground-flow;
            float river=texture(surface,ground/ud).r;
            float humid=smoothstep(.019,.37,river);
            float coarse=veil(local*vec2(.0087,.021));
            float fine=veil((ground-flow*1.54)*vec2(.019,.064));
            float cloud=clamp(.65*coarse+.45*fine,0.,1.);
            float drops=humid*exp(-h/39.)*smoothstep(.26,.84,cloud);
            float cover=1.-smoothstep(.32,.85,veil((ground-flow*1.04)*vec2(.003,.006)));
            falloff=(.23+1.57*cloud*cloud)*(1.-.55*cover)+drops*(1.+sky.z);
            vapor+=drops*.25;
        }
        float weight=base*falloff;
        lit+=v*weight;
        mass+=weight;
        shift=-shift;
        base*=high;
    }
    COLOR=vec4(lit*.83,mass*.61,vapor,(z+1.)/256.);
}
