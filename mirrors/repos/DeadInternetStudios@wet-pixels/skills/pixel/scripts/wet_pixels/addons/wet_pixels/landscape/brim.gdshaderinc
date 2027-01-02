// Waterline contact and broken wavefronts in the plane of the water.
// Ring centres stay at their emission points as the object turns.
uniform int skimmer_count;
uniform vec4 skimmers[48];

vec3 meniscus(vec3 base, vec2 p, float grain, float current) {
    float gleam = 0.0;
    float hollow = 0.0;
    for (int i = 0; i < skimmer_count; ++i) {
        int n = i * 4;
        vec4 head = skimmers[n];
        vec2 delta = p - head.xy;
        if (abs(delta.x) > 85.0 || abs(delta.y) > 61.0) { continue; }
        float d = length(delta * vec2(1.0, 3.28));
        float r = head.z;
        float contact = d - r;
        float trough = 1.0 - smoothstep(-1.7, 0.35, contact);
        hollow = max(hollow, trough * 0.46);
        float glint = 1.0 - smoothstep(0.94, 2.98, abs(contact - 0.8 - current * 0.83));
        gleam = max(gleam, glint * (0.40 + 0.55 * grain));
        for (int j = 1; j < 4; ++j) {
            vec4 source = skimmers[n + j];
            vec2 q = p - source.xy;
            q.y *= 2.75;
            float age = source.w;
            float travel = length(q);
            float h = travel - source.z + current * 1.2;
            if (abs(h) > 4.5) { continue; }
            float ease = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.35, 1.0, age));
            // The arc breaks where it runs back into the hull.
            float rim = (1.0 - smoothstep(0.75, 2.0, abs(h))) * smoothstep(0.18, 0.57, grain);
            float weight = 0.46 * head.w * ease * smoothstep(1.0, 6.0, contact);
            gleam = max(gleam, rim * weight);
            hollow = max(hollow, (1.0 - smoothstep(0.8, 2.1, abs(h+1.9))) * weight * 0.56);
        }
    }
    vec3 painted = base * (1.0 - floor(hollow * 14.0) / 14.0);
    return mix(painted, vec3(0.76, 1.00, 0.95), floor(gleam * 15.0) / 15.0);
}
