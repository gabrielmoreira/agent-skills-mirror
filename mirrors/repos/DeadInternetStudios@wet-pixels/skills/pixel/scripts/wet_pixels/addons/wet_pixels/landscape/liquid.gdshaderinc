// A top layer can bend rays from the resolved scene. The ink itself
// never interpolates. Keep pigment addresses separate from surface normals.
uniform sampler2D liquid : filter_nearest, repeat_disable;
uniform sampler2D dyes : filter_nearest, repeat_disable;
uniform vec3 dye_key;
uniform bool has_liquid;
uniform int wick_count;
uniform vec4 wicks[48];
uniform vec4 wick_tints[48];

vec3 pour(vec2 pixel,vec3 behind) {
    ivec2 at=ivec2(pixel);
    vec4 raw=texelFetch(liquid,at,0);
    if(raw.a<.5) {return behind;}
    ivec2 extent=textureSize(scene,0);
    vec4 control=texelFetch(liquid,at+ivec2(extent.x,0),0);
    vec2 n=control.rg*2.-1.;
    vec3 normal=normalize(vec3(n,sqrt(max(.0,1.-dot(n,n)))));
    float code=round(control.b*255.);
    float tag=mod(code,4.);
    bool film=floor(code/16.)==10. && (tag==1. || tag==2.);
    float amount=film?(2.*floor(mod(code,16.)*.25)+tag-1.)/7.:.0;
    ivec2 pin=ivec2(round(raw.rg*255.));
    vec3 noon=texelFetch(dyes,pin+ivec2(512,0),0).rgb;
    if(study==1) {return noon;}
    if(study==2) {return film?vec3(control.rg,amount):vec3(1.);}
    vec3 dusk=texelFetch(dyes,pin+ivec2(256,0),0).rgb;
    vec3 blue=texelFetch(dyes,pin,0).rgb;
    vec3 color=blue*dye_key.x+dusk*dye_key.y+noon*dye_key.z;
    vec3 lamp=vec3(0.);
    for(int i=0;i<48;i++) {
        if(i>=wick_count) {break;}
        vec2 delta=wicks[i].xy-pixel;
        float range0=wicks[i].z;
        float proximity=length(delta)/range0;
        if(proximity>.99) {continue;}
        vec3 halfway=normalize(vec3(delta,range0*.51));
        float dot0=clamp(dot(halfway,normal),.0,1.);
        float spec=film?pow(dot0,22.):.34;
        lamp+=wick_tints[i].rgb*((1.-proximity)*(1.-proximity))*wicks[i].w*(.18+.91*spec);
    }
    float tint=dot(noon,vec3(.265,.623,.112));
    float day=smoothstep(-.17,.23,height);
    float bright=smoothstep(-.048,.23,height)*(1.-air.y);
    color*=.81+.12*bright+.17*tint;
    color+=lamp*(.14+.58*tint)+air.w*.47;
    // The blue byte of a liquid mark controls how far the painted
    // medium thins back to the lit background, independently of
    // optical thickness and displacement. Zero keeps a full stroke.
    if(!film) {return mix(color,behind,raw.b);}
    // One refracted ray per surface mark. The normal faces the eye.
    vec3 through=refract(vec3(0.,0.,-1.),normal,1./1.333);
    float span=1.2+9.4*amount*amount;
    vec2 shift=round(through.xy*span/max(.41,-through.z));
    ivec2 offset=clamp(at+ivec2(shift),ivec2(0),extent-ivec2(1));
    vec3 under=texelFetch(scene,offset,0).rgb;
    vec3 tint0=mix(vec3(.86,.95,1.),vec3(.35,.76,.95),amount);
    float glancing=.02+.98*pow(1.-normal.z,5.);
    float ink=smoothstep(.57,.948,tint);
    float scatter=clamp(.19+.28*amount+.31*glancing+.61*ink,.18,1.);
    vec3 cover=mix(under*tint0,color,scatter);
    vec3 key=normalize(vec3(-ray.x,-.82,.76));
    float gleam=smoothstep(.87,.982,dot(normal,key));
    cover+=vec3(.13,.21,.23)*glancing*(.31+.69*day);
    cover+=mix(vec3(.19,.28,.53),vec3(.97,.964,.75),day)*gleam*(.12+.32*bright);
    cover+=lamp*.32;
    return mix(cover,behind,raw.b);
}
