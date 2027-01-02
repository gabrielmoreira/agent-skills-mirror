shader_type canvas_item;
render_mode unshaded, blend_disabled;

// Three independent RGBA plates in view order. Transparent pixels can
// expose other reflections even where they are hidden from the camera.
uniform sampler2D far_plate : filter_nearest, repeat_disable;
uniform sampler2D middle_plate : filter_nearest, repeat_disable;
uniform sampler2D near_plate : filter_nearest, repeat_disable;
uniform sampler2D surface : filter_nearest, repeat_disable;
uniform sampler2D contacts : filter_nearest, repeat_disable;
uniform sampler2D ripples : filter_nearest, repeat_disable;
uniform bool use_ripples = false;
uniform int wet : hint_range(0, 256) = 256;
uniform ivec3 sky = ivec3(23, 50, 74);

ivec4 plate_at(int plane, ivec2 at) {
    vec4 ink;
    if (plane == 0) {
        ink = texelFetch(far_plate, at, 0);
    } else if (plane == 1) {
        ink = texelFetch(middle_plate, at, 0);
    } else {
        ink = texelFetch(near_plate, at, 0);
    }
    return ivec4(ink * 255.0 + 0.5);
}

ivec3 exposure(ivec2 p, ivec2 size, ivec3 street) {
    int first = textureSize(contacts, 0).y - 1;
    for (int plane = first; plane >= 0; plane--) {
        ivec4 coat = plate_at(plane, p);
        if (coat.a > 0) {
            return coat.rgb;
        }
    }
    if (wet == 0) {
        return street;
    }
    ivec3 grain = ivec3(texelFetch(surface, p, 0).rgb * 255.0 + 0.5);
    if (use_ripples) {
        ivec4 ripple = ivec4(texelFetch(ripples, p, 0) * 255.0 + 0.5);
        if (ripple.a > 0) {
            grain += ripple.rgb - ivec3(128);
        }
    }
    ivec2 sample_at = p + grain.gb - ivec2(128);
    sample_at.x = clamp(sample_at.x, 0, size.x - 1);
    int weight = (clamp(grain.r, 0, 255) * wet + 128) / 256;
    ivec3 reflected = sky;
    for (int plane = first; plane >= 0; plane--) {
        ivec2 row = ivec2(sample_at.x, plane);
        ivec2 bytes_rg = ivec2(texelFetch(contacts, row, 0).rg * 255.0 + 0.5);
        int foot = bytes_rg.x + bytes_rg.y * 256 - 32768;
        if (p.y < foot) {
            continue;
        }
        int y = clamp(2 * foot - 1 - sample_at.y, 0, size.y - 1);
        ivec4 ink = plate_at(plane, ivec2(sample_at.x, y));
        if (ink.a > 0) {
            reflected = ink.rgb;
            break;
        }
    }
    return (street * (256 - weight) + reflected * weight + ivec3(128)) / 256;
}

void fragment() {
    ivec2 size = textureSize(TEXTURE, 0);
    ivec2 p = clamp(ivec2(UV * vec2(size)), ivec2(0), size - ivec2(1));
    ivec3 street = ivec3(texelFetch(TEXTURE, p, 0).rgb * 255.0 + 0.5);
    COLOR = vec4(vec3(exposure(p, size, street)) / 255.0, 1.0);
}
