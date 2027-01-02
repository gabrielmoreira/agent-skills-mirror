// Height-dependent sun transmittance in a moving crown.
// Three RGB panels cover seven overlapping receiver heights.
uniform sampler2D boughs: filter_linear, repeat_disable;
uniform bool leafy;
float passage(vec2 projected_uv,float height) {
    if(!leafy) { return 1.; }
    float level=clamp(height/45.,0.,6.);
    float panel=min(2.,floor(level*.5));
    float t=level-2.*panel;
    vec3 weight=max(vec3(0.),1.-abs(t-vec3(0.,1.,2.)));
    vec2 uv=vec2(projected_uv.x,(panel+clamp(projected_uv.y,.0007,.9993))/3.);
    vec3 path=texture(boughs,uv).rgb;
    return exp(-6.*dot(weight,path));
}
