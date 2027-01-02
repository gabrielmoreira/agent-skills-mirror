// Flooded flats. Surface R carries optical depth, G addresses the portion
// of the painted dome that is visible at this point, B is 186. The same
// elevation film that carries a footfall in the river now bends the sky.
vec3 flooded(vec2 p,vec2 uv,vec3 soil,vec3 map,vec2 sun,vec2 moon,
             float day,float height,float direct,float ember,vec4 current) {
    vec2 grid=(p-tide_grid.xy)/tide_grid.zw;
    vec2 step0=4./tide_grid.zw;
    float wave=texture(tide_tex,grid).r-.502;
    float sx=texture(tide_tex,grid+vec2(step0.x,0.)).r-texture(tide_tex,grid-vec2(step0.x,0.)).r;
    float sy=texture(tide_tex,grid+vec2(0.,step0.y)).r-texture(tide_tex,grid-vec2(0.,step0.y)).r;
    // The local bed simulation resolves higher frequencies than the
    // interactive tide. Its gradients also bend the reflected canopy.
    float agitation=length(current.gb);
    wave+=current.r*.28;
    sx+=current.g*.43;
    sy+=current.b*.46;
    vec2 wind=vec2(transport*.49,time*.38);
    float a=noise_at(p*vec2(.064,.30)-wind);
    float b=noise_at(p*vec2(.16,.42)+wind*.94);
    float breeze=(.38+.69*abs(air.x)+wet.x*.54);
    vec2 flutter=vec2(a*.81+b*.19-.5,b*.62+a*.38-.5)*breeze;
    vec2 slope=vec2(sx,sy);
    vec2 drift=round(flutter*vec2(4.,3.)+slope*vec2(15.,18.));
    float pool=round(map.g*255.);
    float ray=clamp(round(.81*pool-26.)+drift.y*4.,2.,188.);
    vec2 address=vec2(floor(p.x+drift.x*4.)+.5,ray+.5);
    float blue=1.-smoothstep(-.32,.058,height);
    float bright=smoothstep(.034,.49,height)*(1.-blue);
    vec3 exposure=vec3(blue,1.-blue-bright,bright);
    vec4 sky=triad(address-vec2(floor(camera.x*.56),0.),0.,exposure);
    vec2 drift_sky=vec2(floor(camera.x*.36+time*2.84+transport*2.7),0.);
    vec4 cloud=triad(address-drift_sky+vec2(221.,.0),1.,exposure);
    vec4 rock=triad(address-vec2(floor(camera.x*.1),0.),2.,exposure);
    vec3 high=mix(sky.rgb,cloud.rgb,.94*cloud.a);
    high=mix(high,rock.rgb,rock.a*smoothstep(52.,109.,ray)*.98);
    high=mix(high,vec3(.69,.77,.71)*day+vec3(.16,.18,.27),air.y*.82);
    vec2 jewel=mix(moon,sun,smoothstep(-.25,.04,height));
    float flare=length((jewel-address)*vec2(.61,1.));
    high+=mix(vec3(.33,.56,1.),vec3(1.,.72,.35),day)*(1.-air.y)*(.24*exp(-flare*.014)+.58*exp(-flare*.071));
    vec4 picture=image_on_water(uv+drift/screen_size);
    // Ripples break the silhouette and reveal gaps of bright sky.
    float soft=clamp(.63+.21*(b-a)-.64*length(slope),.39,.81);
    vec3 field=high*(1.-picture.a*soft)+picture.rgb*soft;
    vec3 straw=soil*vec3(.82,.96,.96);
    straw=immersed(straw,below_water(p-camera,-drift*.48),.25*(a+b-1.),day);
    float depth=smoothstep(.107,.41,map.r);
    float facing=clamp(.411-1.42*sy-flutter.y*.24,.06,.91);
    float sheen=pow(1.-facing,5.);
    float reflection=clamp(.24+.43*depth+sheen*.64,.21,.92);
    vec3 hue=mix(straw,field,reflection);
    hue+=vec3(.09,.24,.21)*(wave*.77-.38*sx-.56*sy);
    float cut=.46*sx+sy;
    float gloss=smoothstep(.026,.127,cut)+.23*step(.74,a)*step(.71,b);
    hue+=gloss*mix(vec3(.86,1.,.91),vec3(1.,.61,.39),ember)*(.53+.33*direct);
    float foam=current.a*(.46+.76*a+.18*b);
    vec3 clear=mix(vec3(.12,.52,.57),vec3(.39,.8,.73),day);
    hue=mix(hue,clear,.64*clamp(.17*agitation+.42*current.r+.48*foam,0.,1.));
    vec3 breaking=mix(vec3(.49,.79,.96),vec3(.93,1.,.925),day);
    breaking=mix(breaking,vec3(1.,.82,.57),ember*.52);
    float line=smoothstep(.75,1.08,foam+.36*agitation+.21*sy);
    hue=mix(hue,breaking,line*.91);
    return hue;
}
