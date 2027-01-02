shader_type canvas_item;
render_mode unshaded, blend_disabled;
#include "stage.gdshaderinc"
uniform bool scatter = false;

// Each pixel is the outgoing diffuse radiance of one area of a mesh, before the next bounce.
void fragment() {
    int index = int(FRAGCOORD.x);
    vec3 outflow = vec3(0.);
    if (index < int(entry(0,CONFIG+1).x)) {
        int row = CONFIG + 2 + index;
        vec4 patch_pos = entry(0,row);
        int emitter = int(patch_pos.w);
        Face f = data_for(emitter);
        vec3 p = to_world(f,patch_pos.xy);
        vec3 n = horizontal(f) ? UP : FRONT;
        vec3 scales = entry(4,emitter).rgb;
        vec3 reflectance = entry(1,row).rgb;
        if (scatter) {
            // Sum the original emission and the diffuse light received from
            // other patches. Do not feed emission back into itself a second time.
            outflow = radiance(index) + indirect(emitter,f,p,n) * reflectance * .84 * scales.z;
        } else {
            vec3 shine;
            float visibility;
            vec3 incoming = direct(emitter,f,p,n,VIEW_DIR,0.,0.,shine,visibility);
            outflow = (incoming * reflectance * .84 + entry(2,row).rgb * 1.35 * scales.x) * scales.z;
        }
    }
    // A companded, bounded colour record for Compatibility's 8-bit viewport.
    COLOR = vec4(sqrt(outflow/(1.+outflow)),1.);
}
