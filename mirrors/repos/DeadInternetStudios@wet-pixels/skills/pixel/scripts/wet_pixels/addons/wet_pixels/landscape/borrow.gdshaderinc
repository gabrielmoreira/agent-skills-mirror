// A sphere borrows light from the key and visible practicals. Only the
// receiving surface pays for this short second leg of the light path.
uniform int reflector_count;
uniform vec4 orbs[8];
uniform vec4 inlay[8];

// Projected illuminated area of a diffuse sphere along an outgoing direction.
float phase_area(float mu) {
    float a=acos(clamp(mu,-1.,1.));
    return (sin(a)+(3.14159265-a)*mu)*.31830989;
}

vec3 secondary(vec2 pixel, float level, vec3 base, float height, float side, float sun, bool enamel) {
    vec3 out_light=vec3(.0);
    for(int j=0;j<8;j++) {
        if(j>=reflector_count) { break; }
        vec4 b=orbs[j];
        vec4 k=inlay[j];
        vec2 delta=pixel-b.xy;
        if(max(abs(delta.x),abs(delta.y))>b.w*5.) { continue; }
        float dh=level-b.z;
        vec3 span=vec3(delta.x,delta.y+dh,dh);
        float radius=b.w;
        float len=length(span);
        if(len>=radius*5.) { continue; }
        vec3 view=span/max(.01,len);
        vec3 source=normalize(vec3(-.91*side,.22+.24*abs(height),.21+.89*abs(height)));
        float exposed=1.-.84*field_at(clamp(b.xy,vec2(.5),screen_size-.5)).a;
        float clear=1.-.71*cloud_shadow(b.xy+camera+vec2(b.z*side,0.));
        float day=smoothstep(-.19,.28,height);
        float key=sun*exposed*clear;
        float moon=(1.-day)*(1.-air.y)*exposed;
        float incident=phase_area(dot(source,view));
        vec3 available=mix(vec3(.104,.185,.312),vec3(.243,.236,.205),day)*(.37+.44*day+.62*moon);
        available+=vec3(.97,.92,.78)*key*(.21+.64*incident);
        vec3 fire=vec3(0.);
        for(int i=0;i<48;i++) {
            if(i>=lamp_count) { break; }
            vec4 l=lamps[i];
            vec2 q=l.xy-b.xy;
            if(abs(q.x)>l.z*1.72 || abs(q.y)>l.z*1.72) { continue; }
            vec4 tint=tints[i];
            vec4 axis=directions[i];
            if(b.y+b.z>axis.w) {continue;}
            if(tint.w==5.) {q-=axis.xy*clamp(dot(q,axis.xy),-axis.z,axis.z);}
            float up=charts[i].y-b.z;
            vec3 ray=vec3(q.x,q.y+up,up);
            float d=length(ray)/(l.z*(tint.w==1.?1.48:1.));
            if(d>=1.) {continue;}
            float hit=visibility(i,b.xy,b.z);
            if(tint.w==4.) {hit*=smoothstep(axis.z-.12,axis.z+.06,dot(normalize(.001-q),axis.xy));}
            float part=phase_area(dot(ray/max(.01,length(ray)),view));
            fire+=tint.rgb*l.w*sq(1.-d)*(.36+.64*part)*hit;
        }
        // Multiple coloured platelets inside the nacre lift the blue
        // wavelengths. The edge briefly catches one facet on each turn.
        float angle=k.y+dot(view,vec3(-1.41,.4,1.1));
        vec3 spectra=.91+.24*cos(angle+vec3(.0,2.1,4.2));
        vec3 bounce=(available+fire*vec3(.81,1.,1.26))*spectra;
        float cut=1.-smoothstep(3.,5.,len/radius);
        float projected=1./max(1.,sq(len/radius));
        vec3 wash=mix(base,vec3(luma(base)),.65)*1.34+.16;
        out_light+=bounce*cut*projected*wash*k.x*.53;
        if(enamel && length(delta)<radius) {
            // Light transmitted near the rim stays coloured by the shell.
            float high=smoothstep(-.86,.75,-delta.y/radius);
            vec3 edge=mix(vec3(.21,.081,.235),vec3(.098,.24,.31),high);
            out_light+=base*k.x*edge*(.47+.19*day+.39*high);
        }
        float glint=pow(.5+.5*cos(k.y-1.6*side),13.);
        vec2 crease=abs(delta-round(vec2(-1.9*side,-2.36)));
        float D=max(crease.x,crease.y);
        float star=(1.-smoothstep(.0,.68,min(crease.x,crease.y)))*max(.0,1.-D/(radius*1.61));
        out_light+=vec3(1.,.93,.75)*star*glint*k.x*(.21+.82*key+.56*luma(fire)+.19*moon);
    }
    return out_light;
}
