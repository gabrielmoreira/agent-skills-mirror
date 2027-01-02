// A headrace has two signed channels in its surface plate. Keep depth
// and substrate in R and B, as on the river and tidal flats.
vec2 head_velocity(vec2 ga) {
    vec2 k=(round(ga*255.)-128.)/10.5;
    return k*abs(k);
}

// The two patches have the same age where either one starts to fold.
// Hand off before resetting the older patch's particle coordinates.
vec4 carried_ray(vec2 p,vec2 flow,float clock) {
    vec2 age=fract(vec2(clock,clock+.5))-.5;
    float t=.5+.5*cos(age.x*6.283185307);
    return mix(ray_ink(p-age.y*flow+vec2(67.,31.)),ray_ink(p-age.x*flow),t);
}

vec3 broken_light(vec2 p,vec2 lean,float ridge,float day) {
    vec3 shine=vec3(0.);
    vec2 at=p-camera;
    for(int i=0;i<48;i++) {
        if(i>=lamp_count) {break;}
        if(tints[i].a!=1.) {continue;}
        vec4 wick=lamps[i];
        vec2 d=at-wick.xy;
        if(abs(d.x)>wick.z || d.y<1.) {continue;}
        float lift=charts[i].y;
        float reach=wick.z*.65;
        d.y-=1.84*lift;
        float foot=exp(-abs(d.y)/(1.+reach*(d.y<0.?.46:1.)));
        float spread=1.77+charts[i].w*1.35+abs(d.y)*.055;
        float turn=abs(d.x+lean.x*2.7+lean.y*1.6);
        float reflection=foot*exp(-turn/spread);
        float bar=step(.49,ridge)*smoothstep(.10,.56,reflection);
        float trace=pow(reflection,.61)*(.168+.46*ridge)+.68*bar;
        vec3 hue=mix(tints[i].rgb*vec3(1.33,.79,.51),vec3(1.,.844,.363),bar);
        shine+=hue*wick.w*trace*(1.-day*.41);
    }
    return shine;
}

vec3 well_water(vec2 p,vec2 uv,vec3 bed,vec4 terrain,vec4 swell,
                float day,float sun,float direct,float ember,out vec3 glints) {
    vec2 ground_speed=head_velocity(terrain.ga);
    float speed=length(ground_speed);
    float rapids=smoothstep(4.,38.,speed);
    vec2 flow=ground_speed*vec2(1.,.411);
    vec2 grid=(p-tide_grid.xy)/tide_grid.zw;
    vec2 stepv=4./tide_grid.zw;
    float du=texture(tide_tex,grid+vec2(stepv.x,0.)).r-texture(tide_tex,grid-vec2(stepv.x,0.)).r;
    float dv=texture(tide_tex,grid+vec2(.0,stepv.y)).r-texture(tide_tex,grid-vec2(.0,stepv.y)).r;
    vec2 rings=vec2(du,dv)*27.+swell.gb*vec2(4.5,5.5);
    float phase=time*.68;
    // A broad change in depth steers the visible filaments in the bed.
    vec2 stratum=vec2(noise_at(p*vec2(.031,.054)),noise_at(p*vec2(.017,.041)+6.))-.5;
    vec4 ray=carried_ray(vec2(p.x+p.y*.3,p.y*1.38)+stratum*9.,flow*vec2(1.,1.38)/.68,phase);
    vec2 age=fract(vec2(phase,phase+.5))-.5;
    vec2 coord=p*vec2(.056,.41);
    vec2 drift=flow*vec2(.056,.41)/.68;
    float n1=noise_at(coord-age.x*drift+vec2(.16*time,-.37*time));
    float n2=noise_at(coord-age.y*drift+vec2(-.37*time,.33*time)+34.);
    float n=mix(n2,n1,.5+.5*cos(age.x*6.283185307));
    float fine=sin(p.x*.08+floor(p.y*.82)*2.65+time*2.1+4.*n);
    vec2 lean=vec2((n-.5)*8.+fine, fine*.53+(n-.5)*2.)*(.76+rapids);
    vec2 warp=lean+(ray.ba-.502)*vec2(11.,6.)+rings;
    float deep=smoothstep(.15,.83,terrain.r);
    vec4 reflected=image_on_water(uv+round(warp)/screen_size);
    vec2 at=clamp(p-round(warp*(.26+.26*deep)),vec2(0.),extent-1.);
    vec3 underneath=texelFetch(base_tex,ivec2(at),0).rgb;
    float flux=mix(ray.r,ray.g,deep);
    float beam=floor((flux-.203)*8.)*.146;
    float shaft=.28+.72*direct;
    float shafts=smoothstep(.22,.95,.43+stratum.x+.41*stratum.y);
    float clarity=sun*shaft*(.39+.61*shafts);
    vec3 bottom=mix(bed,underneath,.61)*vec3(.86,1.09,1.055);
    bottom+=vec3(.17,.28,.18)*beam*clarity;
    bottom+=vec3(.006,.137,.097)*day*(.35+.65*shafts);
    vec4 subject=below_water(p-camera,-warp*.39);
    bottom=immersed(bottom,subject,beam,day);
    float mirror=clamp(.24+.27*deep+.28*(.5-n)+.19*(ray.b-.5),.09,.73);
    vec3 reflection=reflected.rgb*vec3(.87,.98,1.08);
    vec3 color=bottom*(1.-reflected.a*mirror)+reflection*mirror;
    float ridge=clamp(.048+.79*n+.21*fine,0.,1.);
    color+=vec3(-.005,.046,.032)*floor((ridge-.4)*4.)*.52;
    vec2 brush=p*vec2(.17,.59)+vec2(.49*n,.21*lean.x);
    float stroke=noise_at(brush+vec2(time*.31,-.27*time));
    float sparkle=clamp(.65*ridge+.26*stroke+.49*(ray.b-.48)+.09*(1.-n),0.,1.);
    float white=floor(4.*smoothstep(.793-.07*rapids,.93,sparkle+.085*length(rings)))*.25;
    float froth=smoothstep(.19,.75,rapids)*smoothstep(.49,.9,ridge);
    float vein=smoothstep(.28,.62,flux)*smoothstep(.49,.85,stroke);
    color+=vec3(.67,.92,.82)*(.49*white+.23*froth+.094*vein);
    glints=broken_light(p,warp,ridge,day);
    glints+=mix(vec3(.71,.96,.96),vec3(1.,.74,.34),ember)*sun*shaft
            *(.62*white+.112*step(.76,flux)*shafts)*(.71+.28*deep);
    return color;
}
