// A cel's position on the atlas is an integer translation. Keep it
// outside interpolation, especially for the last row of a tilted hull.
// Interpolating page UVs shifts near-boundary pixels after a repack.
varying flat vec2 first_mark;
varying vec2 local_ink;

ivec2 mark_at() {
    return ivec2(first_mark+floor(local_ink));
}
