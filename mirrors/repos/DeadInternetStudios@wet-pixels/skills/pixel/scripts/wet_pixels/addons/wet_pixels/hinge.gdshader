// A reversible small-angle tilt. Offsets are signed integers stored as RGB.
// Each angle step occupies one table row. Subdegree steps also keep every pixel whole.
shader_type canvas_item;

uniform sampler2D steps : filter_nearest, repeat_disable;
uniform ivec2 cell;
uniform int angle;
varying vec4 tint;

void vertex() {
    tint = COLOR;
}

int step_at(int row, int i, int channel) {
    vec3 encoded = texelFetch(steps, ivec2(i, row), 0).rgb;
    return int(floor(encoded[channel] * 255.0 + 0.5)) - 128;
}

void fragment() {
    ivec2 pos = ivec2(floor(UV * vec2(textureSize(TEXTURE, 0))));
    ivec2 tile = pos % cell;
    ivec2 origin = pos - tile;
    int arm = textureSize(steps, 0).y / 2;
    int row = arm + clamp(angle, -arm, arm);
    vec4 ink = vec4(0.0);
    tile.x -= step_at(row, tile.y, 2);
    if (tile.x >= 0 && tile.x < cell.x) {
        tile.y -= step_at(row, tile.x, 1);
        if (tile.y >= 0 && tile.y < cell.y) {
            tile.x -= step_at(row, tile.y, 0);
            if (tile.x >= 0 && tile.x < cell.x) {
                ink = texelFetch(TEXTURE, origin + tile, 0);
            }
        }
    }
    COLOR = tint * ink;
}
