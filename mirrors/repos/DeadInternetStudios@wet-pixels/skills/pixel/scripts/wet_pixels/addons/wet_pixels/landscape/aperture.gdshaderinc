// Near a broad flame, one source pixel can subtend a large solid angle.
// Integrate the projected luminous rectangle in the caster's own lattice.
// Bilinear interpolation of the exact prefix integrates partial pixels.
// No filtering of the character's colour or the receiver is involved.
uniform vec4 aperture[80];
uniform vec4 planes[80];
uniform int plane_count[48];

float mass_at(ivec2 p) {
    vec3 count=round(texelFetch(cast_tex,p,0).rgb*255.);
    return dot(count,vec3(1.,256.,65536.));
}
float integrated(vec2 corner,vec4 pane) {
    vec2 pos=clamp(corner,vec2(0.),abs(pane.zw));
    vec2 lo=max(ceil(pos)-1.,vec2(0.));
    vec2 f=pos-lo;
    ivec2 at=ivec2(pane.xy+lo);
    float a=mix(mass_at(at),mass_at(at+ivec2(1,0)),f.x);
    float b=mix(mass_at(at+ivec2(0,1)),mass_at(at+ivec2(1)),f.x);
    return mix(a,b,f.y);
}
float covered(vec2 center,vec2 half_box,vec4 pane) {
    vec2 lo=center-half_box;
    vec2 hi=center+half_box;
    float north=integrated(vec2(hi.x,lo.y),pane)-integrated(lo,pane);
    float south=integrated(hi,pane)-integrated(vec2(lo.x,hi.y),pane);
    return clamp((south-north)/(1020.*half_box.x*half_box.y),0.,1.);
}

float through_flame(int track,vec2 delta,float axis,float softness) {
    float weight=1.;
    int start=plane_count[track]>>3;
    int count=plane_count[track]&7;
    for(int k=0;k<4;k++) {
        if(k>=count) {break;}
        int layer=start+k;
        vec4 cut=planes[layer];
        float ratio=cut.z/axis;
        if(ratio<=0. || ratio>=1.) {continue;}
        vec4 pane=aperture[layer];
        vec2 center=cut.xy+delta*ratio;
        if(pane.z<0.) {center.x=-pane.z-center.x;}
        vec2 window=vec2(1.,.86)*softness*(1.-ratio);
        // Keep the receiver's own footprint as the light contracts.
        window=sqrt(window*window+vec2(.31)*ratio*ratio);
        if(any(lessThan(center,-window))||any(greaterThan(center-window,abs(pane.zw)))) {continue;}
        float area=covered(center,window,pane);
        weight*=1.-cut.w*area*smoothstep(.35,2.1,abs(axis-cut.z));
    }
    return weight;
}
