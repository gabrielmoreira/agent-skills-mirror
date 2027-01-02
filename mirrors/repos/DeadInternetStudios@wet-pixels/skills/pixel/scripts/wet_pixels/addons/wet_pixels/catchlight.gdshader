// Three response fields in lamp space plus one page for the three Y radii.
// Use wet_pixels.catchlight.pack to preserve the data through Godot import.
shader_type canvas_item;

uniform sampler2D responses : filter_nearest, repeat_disable;
uniform sampler2D keys : source_color, filter_nearest, repeat_disable;
uniform ivec2 lamp;
uniform ivec2 spacing = ivec2(1, 1);
uniform int strength : hint_range(0, 512) = 256;
varying vec4 tint;

void vertex() {
    tint = COLOR;
}

int amount(ivec2 p, int ry) {
    ivec4 data = ivec4(ivec3(floor(texelFetch(responses, p, 0).rgb * 255.0 + 0.5)), ry);
    ivec2 d = abs(data.xy * spacing - lamp);
    if (d.x >= data.z || d.y >= data.w) {
        return 0;
    }
    ivec2 v = d * 64 / data.zw;
    return max(0, 256 - (v.x * v.x + v.y * v.y) / 16);
}

int level(ivec2 p, int height) {
    ivec2 stride = ivec2(0, height);
    ivec3 ry = ivec3(floor(texelFetch(responses, p + 3 * stride, 0).rgb * 255.0 + 0.5));
    int power = 16 * amount(p, ry.r) + 12 * amount(p + stride, ry.g) - 20 * amount(p + 2 * stride, ry.b);
    return min(24, (max(0, power) * strength + 32768) / 65536);
}

int key3(vec3 rgb) {
    ivec3 c = ivec3(floor(rgb * 255.0 + 0.5));
    return c.r * 65536 + c.g * 256 + c.b;
}

vec3 at_level(vec3 paint, int light) {
    int wanted = key3(paint);
    int lo = 0;
    int hi = textureSize(keys, 0).x;
    for (int i = 0; i < 13; i++) {
        if (hi <= lo) {
            break;
        }
        int x = (lo + hi) / 2;
        int source = key3(texelFetch(keys, ivec2(x, 0), 0).rgb);
        if (source < wanted) {
            lo = x + 1;
        } else if (source > wanted) {
            hi = x;
        } else {
            return texelFetch(keys, ivec2(x, 1 + light), 0).rgb;
        }
    }
    return paint;
}

void fragment() {
    vec4 paint = texture(TEXTURE, UV);
    if (paint.a > 0.0) {
        ivec2 size = textureSize(responses, 0) / ivec2(1, 4);
        ivec2 p = ivec2(floor(UV * vec2(textureSize(TEXTURE, 0)))) % size;
        paint.rgb = at_level(paint.rgb, level(p, size.y));
    }
    COLOR = tint * paint;
}
