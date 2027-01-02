// Painted snow deposit. Each sprite uses the crop of its own timing texture.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D timing : filter_nearest, repeat_disable;
uniform int level : hint_range(0,255) = 255;

const int RIM = 5;

int carry(int u, int v, int top, int bottom) {
    if ((u == top && v == bottom) || (u >= RIM && v >= RIM)) return 0;
    int total = top + bottom;
    int n = u + v;
    if (n < 2 * RIM) {
        if (n == 0) return total / 3 - top;
        if (n == 1) return ((u == 0) ? (total / 4) : (3 * total / 4)) - top;
        return (total * u + n / 2) / n - top;
    }
    return (u < v) ? (u - top) : (bottom - v);
}

int reach(ivec2 p, int dy, int limit) {
    int length_here = 0;
    for (int i = 1; i <= 2 * RIM; i++) {
        if (i > limit) break;
        if (int(texelFetch(timing, p + ivec2(0, i * dy), 0).r * 255.0 + 0.5) > level) break;
        length_here = i;
    }
    return length_here;
}

void fragment() {
    ivec2 p = ivec2(UV * vec2(textureSize(TEXTURE, 0)));
    ivec4 data = ivec4(texelFetch(timing, p, 0) * 255.0 + 0.5);
    if (data.a == 0 || data.r > level) {
        COLOR = vec4(0.0);
    } else {
        int u = reach(p, -1, data.g);
        int v = reach(p, 1, data.b);
        int off = carry(u, v, data.g, data.b);
        COLOR = texelFetch(TEXTURE, p + ivec2(0, off), 0);
    }
}
