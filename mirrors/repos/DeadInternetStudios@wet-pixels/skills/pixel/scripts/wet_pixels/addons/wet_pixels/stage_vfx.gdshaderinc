// Transparent, emissive planes. An effect never contributes solid geometry
// to the material map, collision queries, shadows or the indirect light cache.
uniform sampler2D vfx_map : filter_nearest, repeat_disable;

bool vfx_inside(Face actor, vec2 p) {
    if (any(lessThan(p,vec2(0.))) || any(greaterThanEqual(p,actor.span.xy))) { return false; }
    if (actor.origin.w == 5.) {
        return texelFetch(vfx_map,ivec2(actor.box.xy)+cell_of(actor,p),0).a >= .5;
    }
    return covered(actor,p);
}

// Live silhouettes sample the same frame, drape and flip as the actor shader.
vec4 vfx_mask(vec2 pixel, vec4 style, vec4 tint, float facing) {
    Face actor = data_for(int(style.y));
    vec2 p = pixel - vec2(actor.origin.x,actor.origin.y-actor.origin.z-actor.span.y);
    float t = style.z;
    float envelope = (1.-smoothstep(.63,1.,t))*style.w;
    int mode = int(style.x);
    if (mode == 2) {
        for (int i=1; i<=4; i++) {
            float step_x = facing*round((float(i)*9.+12.*t)*tint.w);
            if (vfx_inside(actor,p+vec2(step_x,0.))) {
                float amount = .60-.11*float(i);
                return vec4(tint.rgb*(.25+1.35*amount),envelope*amount);
            }
        }
        return vec4(0.);
    }
    if (p.y < -18. || p.y > actor.span.y+1. || p.x < -2. || p.x > actor.span.x+2.) {
        return vec4(0.);
    }
    bool inside = vfx_inside(actor,p);
    if (mode == 4) {
        float flicker = sin(t*18.84956+floor(p.x)*1.58)*.28+sin(t*12.5664+floor(p.x)*.69)*.30;
        float rise = round((.69+flicker)*min(15.,10.*tint.w));
        if (!inside && vfx_inside(actor,p+vec2(0.,max(1.,rise)))) {
            return vec4(tint.rgb*(.88-flicker*.44),clamp((.69-flicker*.4)*style.w,0.,1.));
        }
        envelope = style.w;
    }
    if (inside) {
        float band = abs(p.y-actor.span.y*(1.-fract(t*2.)));
        float amount = .68*max(0.,1.-band/5.);
        if (mode == 3) { amount = max(amount,.62); }
        return vec4(mix(tint.rgb,vec3(1.),.3),min(1.,amount*envelope));
    }
    if (vfx_inside(actor,p+vec2(1.,0.)) || vfx_inside(actor,p-vec2(1.,0.))
        || vfx_inside(actor,p+vec2(0.,1.)) || vfx_inside(actor,p-vec2(0.,1.))) {
        return vec4(tint.rgb,min(1.,.88*envelope));
    }
    return vec4(0.);
}

vec3 vfx_pass(vec3 base, vec3 point, bool ground, bool reflection, vec4 trace, float film) {
    vec4 meta = entry(3,CONFIG+1);
    int end = int(meta.y+meta.z);
    vec2 screen = floor(project_point(point))+.5;
    for (int i=int(meta.y); i<end; i++) {
        vec4 src = entry(1,i);
        float dz = src.z-point.z*S;
        vec2 pixel = screen;
        float fade = 1.;
        if (reflection) {
            float distance_along = dz/(trace.z*S);
            if (distance_along <= .0 || distance_along > trace.w) { continue; }
            pixel = floor(project_point(point+trace.xyz*distance_along))+.5;
            fade = film*(.18+.48*(1.-smoothstep(8.,145.,distance_along)));
        } else if (!ground && dz < -.001) {
            continue;
        }
        vec4 rect = entry(0,i);
        vec4 style = entry(2,i);
        vec4 motion = entry(4,i);
        vec2 q = floor(pixel-rect.xy);
        q.x -= round((motion.y-floor(pixel.y))*motion.x);
        if (src.w < 0.) { q.x = rect.z-1.-q.x; }
        if (all(greaterThanEqual(q,vec2(0.))) && all(lessThan(q,rect.zw))) {
            vec4 ink = texelFetch(vfx_map,ivec2(src.xy+q),0);
            if (ink.a > .0) {
                if (style.x == 5.) {
                    vec3 hit_pos = vec3(pixel.x,max(0.,motion.z-pixel.y)/C,motion.z/S);
                    ink.a *= exposed(-1,hit_pos,entry(2,CONFIG).z*.48);
                }
                base = mix(base,reflection ? ink.rgb*ink.rgb*fade : ink.rgb,ink.a);
            }
        }
        if (style.x > .0 && style.x < 5.) {
            vec4 overlay = vfx_mask(pixel,style,entry(3,i),src.w);
            base = mix(base,reflection ? overlay.rgb*overlay.rgb*fade : overlay.rgb,overlay.a);
        }
    }
    return base;
}
