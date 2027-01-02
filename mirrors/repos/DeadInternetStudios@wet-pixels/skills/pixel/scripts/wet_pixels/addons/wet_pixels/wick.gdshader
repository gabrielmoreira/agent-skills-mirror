// Sample two paintings through a Wick threshold map. Native grid, no interpolation.
// Source is measured from the top left of the original texture, in pixels.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D lit : source_color, filter_nearest, repeat_disable;
uniform sampler2D steps : filter_nearest, repeat_disable;
uniform int shape : hint_enum("Flat", "Lantern", "Beam") = 1;
uniform ivec2 source;
uniform int power : hint_range(0, 255) = 255;
uniform int ambient : hint_range(0, 255) = 0;
uniform int aim : hint_range(-512, 512) = 0;
uniform int spread : hint_range(0, 128) = 15;
// Keep at or below the baked slope. Larger steps can separate the strokes.
uniform int slope : hint_range(0, 255) = 12;
varying vec4 tint;

void vertex() {
    tint = COLOR;
}

int wick_light(ivec2 cell) {
    ivec2 delta = cell - clamp(source, ivec2(-2048), ivec2(2048));
    int k = clamp(slope, 0, 255);
    int fall = 0;
    if (shape == 1) {
        ivec2 d = abs(delta);
        fall = ((max(d.x, d.y) * 2 + min(d.x, d.y)) * k) / 3;
    } else if (shape == 2) {
        int a = clamp(aim, -512, 512);
        int fan = clamp(spread, 0, 128);
        int denom = 256 + abs(a) + fan;
        int outside = abs(delta.y * 256 - a * delta.x) - fan * delta.x;
        fall = (max(0, max(-delta.x * denom, outside)) * k) / denom;
    }
    return max(clamp(ambient, 0, 255), clamp(power, 0, 255) - fall);
}

void fragment() {
    ivec2 cell = ivec2(floor(UV * vec2(textureSize(TEXTURE, 0))));
    ivec2 entry = ivec2(floor(texelFetch(steps, cell, 0).rg * 255.0 + 0.5));
    bool show = entry.g != 0 && wick_light(cell) >= entry.r;
    COLOR = tint * (show ? texelFetch(lit, cell, 0) : texelFetch(TEXTURE, cell, 0));
}
