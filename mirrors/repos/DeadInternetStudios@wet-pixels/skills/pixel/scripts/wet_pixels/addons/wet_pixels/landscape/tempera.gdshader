// Resolve the scattered light on the visible surface, with a guide at the
// native pixel pitch. Do not scatter across silhouettes of different height.
shader_type canvas_item;
render_mode unshaded, blend_disabled;
uniform sampler2D scene:filter_nearest, repeat_disable;
uniform sampler2D relief:filter_nearest, repeat_disable;
uniform vec2 ray;
uniform sampler2D silt:filter_nearest, repeat_disable;
uniform vec2 camera;
uniform vec2 inset;
uniform float height;
uniform vec4 air;
uniform vec4 wet;
uniform vec4 extras;

uniform int study;
#include "liquid.gdshaderinc"

vec3 gather(vec2 pixel,float h) {
    vec2 grid=(pixel+inset-.5)*.5;
    vec2 res=vec2(textureSize(silt,0));
    vec3 gain=vec3(0.);
    float w=0.;
    for(int y=-1;y<2;y++) {
        for(int x=-1;x<2;x++) {
            vec2 sample0=round(grid)+vec2(float(x),float(y));
            vec2 d=sample0-grid;
            vec4 value=texture(silt,(sample0+.5)/res);
            float dz=(h+1.)-value.a*256.;
            float k=1./(1.+dot(d,d)*.78+.007*dz*dz);
            gain+=k*value.rgb;
            w+=k;
        }
    }
    return gain/max(w,.61);
}

float penumbra(vec2 pixel, float light,float mass) {
    vec2 grid=(pixel+inset-.5)*.5;
    vec2 res=vec2(textureSize(silt,0));
    vec2 tangent=normalize(vec2(1.+ray.y,-ray.x));
    float shelter=0.;
    float total=0.;
    for(int i=1;i<=5;i++) {
        vec2 delta=tangent*(float(i)*2.53+.47);
        vec4 a=texture(silt,(round(grid-delta)+.5)/res);
        vec4 b=texture(silt,(round(grid+delta)+.5)/res);
        vec4 v=vec4(a.rg,b.rg);
        vec2 contrast=max(vec2(0.),v.yw/.61-v.xz/.83);
        shelter+=contrast.x+contrast.y;
        total+=v.y+v.w;
    }
    float shade=1.-light/max(.015,mass);
    return clamp(shelter/max(.21,total/.61)-shade*.91,0.,1.);
}

void fragment() {
    vec2 pixel=floor(FRAGCOORD.xy)+.5;
    vec2 world=camera+pixel;
    vec4 tag=texture(relief,UV);
    vec3 color=texture(scene,UV).rgb;
    float z=tag.a>.59?round(tag.r*255./tag.a):0.;
    float ground=world.y+z;
    float area=smoothstep(119.,206.,ground);
    area=max(area,tag.a);
    if (study==0 || study==7) {
        vec3 s=gather(pixel,z);
        float mass=s.g/.61;
        float scatter=s.r/.83;
        float vapor=s.b;
        float halo=penumbra(pixel,scatter,mass);
        float shaft=max(0.,scatter-.72*mass);
        float open=clamp(scatter/max(.02,mass),0.,1.);
        float flecks=halo*(.48+mass*.91)*smoothstep(.0,.68,open);
        float dusk=exp(-19.*pow(abs(height-.086),2.));
        float day=smoothstep(-.17,.23,height);
        float after=exp(-28.*pow(abs(height-.04),2.));
        float strength=smoothstep(-.068,.17,height)*(1.-air.y);
        float glaze=(.091+.18*after+.14*wet.x);
        vec3 honey=mix(vec3(1.,.945,.61),vec3(1.,.52,.146),dusk);
        vec3 sky=mix(vec3(.104,.31,.554),vec3(.62,.85,.882),day);
        sky=mix(sky,vec3(.93,.492,.477),after*.74);
        float haze=(.008+.063*air.z)*mass+vapor*glaze;
        float material=floor(round(tag.b*255./max(.01,tag.a))/16.);
        float dry=1.-smoothstep(.034,.32,vapor);
        float figure=1.-tag.a*float(material==5. || material==8.)*.61;
        vec3 wet_air=mix(color,sky,haze*area);
        float exposed=clamp(.098*scatter+.94*shaft+flecks*2.35,0.,1.03);
        exposed*=figure*mix(.33,1.,dry);
        vec3 rays=mix(vec3(.14,.28,.538),honey,strength);
        rays*=((.112+.249*dusk)*strength+.078*(1.-day))+.055*extras.w;
        wet_air+=area*rays*exposed*(1.-.78*color);
        float high=max(wet_air.r,max(wet_air.g,wet_air.b));
        wet_air/=1.+.67*max(0.,high-.99);
        color=study==7?vec3(flecks*1.72,scatter*.8,mass*.45):wet_air;
    }
    if(has_liquid && study<=2) {color=pour(pixel,color);}
    COLOR=vec4(color,1.);
}
