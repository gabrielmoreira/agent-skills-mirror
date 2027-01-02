// Preserve the painted puff boundary when following a growing parcel.
shader_type canvas_item;
render_mode unshaded;
#include "stamp.gdshaderinc"
varying vec4 wash;
void vertex() {
    local_ink = VERTEX;
    first_mark = round(UV / TEXTURE_PIXEL_SIZE - VERTEX);
    wash = COLOR;
}
void fragment() {
    COLOR = texelFetch(TEXTURE,mark_at(),0) * wash;
}
