// Assign a painted pigment to a projected sprite before depth and water resolve.
// Texture addresses never enter the colour, reflection or blend operations.
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D pigments: filter_nearest, repeat_disable;
uniform vec3 exposure;
uniform bool beneath;
uniform int lamp_count;
uniform vec4 lamps[48];
uniform vec4 tints[48];
uniform vec4 axes[48];
varying vec4 instance_ink;

#include "stamp.gdshaderinc"
void vertex() {
    local_ink = VERTEX;
    first_mark = round(UV / TEXTURE_PIXEL_SIZE - VERTEX);

    instance_ink = COLOR;
}

void fragment() {
    bool underwater = (instance_ink.b>.03 && instance_ink.b<.095) ||
                      (instance_ink.b>.68 && instance_ink.b<.79);
    if(beneath && underwater!=(FRAGCOORD.y*SCREEN_PIXEL_SIZE.y>.5)) {discard;}
    vec4 raw = texelFetch(TEXTURE,mark_at(),0);
    vec3 surface = raw.rgb;
    if (instance_ink.b < .5 && raw.a > 0.) {
        ivec2 at = ivec2(floor(raw.rg*255.+.5));
        vec3 night = texelFetch(pigments,at,0).rgb;
        vec3 low = texelFetch(pigments,at+ivec2(256,0),0).rgb;
        vec3 day = texelFetch(pigments,at+ivec2(512,0),0).rgb;
        // The downstream lamp pass already has sky fill. Balance the keyed
        // swatch against its receiver, leaving room for direct light.
        night *= vec3(1.95,1.91,1.49);
        low *= vec3(1.19,1.22,1.18);
        surface = night*exposure.x + low*exposure.y + day*exposure.z;
        // A lantern warms the local dye before illumination. Sample the same
        // physical point when resolving its image on the underside of a wave.
        float hinge = dot(floor(instance_ink.rg*255.+.5), vec2(1.,256.))-16384.;
        vec2 point = FRAGCOORD.xy;
        if (beneath) {
            if(underwater) {
                point.y-=.5/SCREEN_PIXEL_SIZE.y;
            } else {
                point.y=hinge-(point.y-hinge)/.84;
            }
        }
        float heat=0.;
        float blue=0.;
        for(int i=0;i<48;i++) {
            if(i>=lamp_count) { break; }
            vec4 source = lamps[i];
            vec4 tint = tints[i];
            vec4 axis = axes[i];
            vec2 delta = point-source.xy;
            if(hinge>axis.w+.1) { continue; }
            if(tint.w==5.) { delta -= axis.xy*clamp(dot(delta,axis.xy),-axis.z,axis.z); }
            if(tint.w==3.) { delta.y*=2.; }
            if(tint.w==2.) { delta.y*=1.24; }
            float distance_lamp = length(delta)/(source.z*(tint.w==1.?1.41:1.));
            if(distance_lamp>=1.) { continue; }
            float fall = 1.-smoothstep(.0,.97,distance_lamp);
            if(tint.w==4.) { fall*=smoothstep(axis.z-.12,axis.z+.06,dot(normalize(delta+.001),axis.xy)); }
            heat += fall*source.w*max(0.,tint.r-tint.b*.69);
            blue += fall*source.w*max(0.,tint.b-tint.r*.93);
        }
        vec3 response=texelFetch(pigments,at+ivec2(768,0),0).rgb;
        float warmth = clamp(heat*(.87+.28*response.r),0.,1.);
        surface=mix(surface,mix(low,day,.52+.24*warmth),warmth);
        surface=mix(surface,mix(night,day,.34),min(.68,blue));
        if(instance_ink.b>.488) {
            // Light through a lamina. Thin sunward cuts keep more of
            // the bright key while pigment near a vein stays dense.
            float tissue=raw.b==0.?1.:raw.b;
            float fraction=exp(-2.87*tissue);
            vec3 sky=day*(.22*exposure.z+.13*exposure.x)+low*.158*exposure.y;
            surface+=fraction*sky*smoothstep(.04,.55,response.r*3.1);
        } else if(instance_ink.b>.125) {
            // Light coming through scales on a thin membrane. Retain the
            // dark veins, and let the markings approach the backlight.
            float dye=smoothstep(.04,.44,response.r);
            float pearl=dye*(.28*exposure.x+.21*exposure.y+.084);
            surface+=day*pearl + vec3(1.,.684,.22)*dye*warmth*.24;
        }
    }
    COLOR = vec4(surface,raw.a*instance_ink.a);
}
