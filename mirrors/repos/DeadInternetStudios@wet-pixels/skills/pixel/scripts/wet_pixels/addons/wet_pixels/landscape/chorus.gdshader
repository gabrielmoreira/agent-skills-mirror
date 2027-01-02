// One chart for the living ember and one for the small reflected break
// underneath. Reconstruct the air gap in the atlas's ground coordinates.
shader_type canvas_item;
render_mode unshaded, blend_add;
uniform sampler2D matter:filter_nearest, repeat_disable;
uniform sampler2D terrain:filter_nearest, repeat_disable;
uniform vec2 eye;
uniform bool layered;
uniform float time;
uniform float waterline;
uniform float haze;
varying vec4 energy;

void vertex() {energy=COLOR;}

float visible(vec2 pixel, float ground, float depth){
    vec2 uv=pixel/vec2(textureSize(matter,0));
    vec4 tag=texture(matter,uv);
    if(layered) {
        return 1.-tag.a*smoothstep(depth+.012,depth+.065,tag.r);
    }
    float foot=floor(pixel.y)+round(255.*tag.r/max(.01,tag.a));
    return 1.-tag.a*smoothstep(ground+1.,ground+6.,foot);
}

void fragment() {
    vec2 q=round((UV-.5)*47.);
    vec2 pixel=floor(FRAGCOORD.xy)+.5;
    vec2 origin=pixel-q;
    float h=round(energy.r*128.);
    float face=energy.g;
    float id=round(energy.b*8.);
    float tint=mod(id,4.);
    bool reverse=id>=4.;
    float level=floor(origin.y)+(reverse?-round(h*.84):h);
    vec2 fly=vec2(origin.x,level+.5-h);
    float power=energy.a;
    vec3 dye=tint<.5?vec3(1.,.559,.064):(tint<1.5?vec3(.605,1.,.112):vec3(.19,1.,.653));
    float shelter=visible(fly,level,face);
    if(shelter<.01){discard;}
    float gain=visible(pixel,level,face);
    if(reverse) {
        vec2 point=eye+pixel;
        float coverage=texture(terrain,point/vec2(textureSize(terrain,0))).r;
        if(layered) {
            if(pixel.y<waterline){discard;}
            coverage=1.-texture(matter,SCREEN_UV).a;
        }
        if(coverage<.04){discard;}
        float wave=sin(time*2.83+floor(point.y*.44)*1.648+origin.x*.62);
        q.x+=round(wave*2.7+.6*sin(2.4*time+point.y*1.22));
        q*=vec2(1.34,.74);
        power*=.52*smoothstep(.03,.31,coverage)*(.83+.46*wave);
    }
    float r=length(q);
    float inner=1.-smoothstep(.76,1.56-.53*(1.-power),r);
    float shell=exp(-r*.556);
    float dust=exp(-r*.167)*(1.-smoothstep(7.,22.,r));
    vec3 warm=dye*(.58*shell+.17*dust*(1.+haze*.7))+
        (vec3(.79,.9,.57)+dye*.56)*inner;
    COLOR=vec4(warm*power*shelter*gain,1.);
}
