// The exported strip is sorted by its first row. Keep nearest filtering,
// lossless storage and the native sRGB canvas used by these 2D assets.
shader_type canvas_item;

uniform sampler2D keys : source_color, filter_nearest, repeat_disable;
uniform float phase : hint_range(0.0, 63.0, 0.00390625) = 0.0;
// Set front = -1 for a uniform palette. Otherwise delay.r stores the
// arrival tick at each pixel. A single cell-sized map repeats in an atlas.
uniform sampler2D delay : filter_nearest, repeat_disable;
uniform int front : hint_range(-1, 510) = -1;
uniform int width : hint_range(1, 255) = 16;
uniform float start_phase : hint_range(0.0, 63.0, 0.00390625) = 0.0;
varying vec4 tint;

void vertex() {
    tint = COLOR;
}

ivec3 bytes3(vec3 rgb) {
    return ivec3(floor(rgb * 255.0 + 0.5));
}

int key3(vec3 rgb) {
    ivec3 c = bytes3(rgb);
    return c.r * 65536 + c.g * 256 + c.b;
}

int phase_at(ivec2 pixel, int last) {
    int b = clamp(int(floor(phase * 256.0 + 0.5)), 0, last);
    if (front < 0) {
        return b;
    }
    int a = clamp(int(floor(start_phase * 256.0 + 0.5)), 0, last);
    ivec2 p = pixel % textureSize(delay, 0);
    int d = int(floor(texelFetch(delay, p, 0).r * 255.0 + 0.5));
    int span = clamp(width, 1, 255);
    int u = clamp(front - d, 0, span);
    return (a * (span - u) + b * u + span / 2) / span;
}

vec3 at_hour(vec3 paint, ivec2 pixel) {
    ivec2 size = textureSize(keys, 0);
    int q = phase_at(pixel, (size.y - 1) * 256);
    if (q == 0) {
        return paint;
    }
    int wanted = key3(paint);
    int lo = 0;
    int hi = size.x;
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
            int y = min(q / 256, size.y - 2);
            int w = q - y * 256;
            ivec3 a = bytes3(texelFetch(keys, ivec2(x, y), 0).rgb);
            ivec3 b = bytes3(texelFetch(keys, ivec2(x, y + 1), 0).rgb);
            return vec3((a * (256 - w) + b * w + ivec3(128)) / 256) / 255.0;
        }
    }
    return paint;
}

void fragment() {
    vec4 paint = texture(TEXTURE, UV);
    if (paint.a > 0.0 && (phase > 0.0 || front >= 0)) {
        ivec2 pixel = ivec2(floor(UV * vec2(textureSize(TEXTURE, 0))));
        paint.rgb = at_hour(paint.rgb, pixel);
    }
    COLOR = tint * paint;
}
