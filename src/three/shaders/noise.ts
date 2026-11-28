/**
 * Shared GLSL chunks. Everything is procedural: no textures are loaded, so the
 * scenes make zero network requests and pass strict CSP inside clinic sites.
 */

/** 3D value noise + fbm (octave count via the OCTAVES define). Cheap and band-free. */
export const NOISE_GLSL = /* glsl */ `
float cc_hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float cc_noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(cc_hash(i + vec3(0, 0, 0)), cc_hash(i + vec3(1, 0, 0)), f.x),
        mix(cc_hash(i + vec3(0, 1, 0)), cc_hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(cc_hash(i + vec3(0, 0, 1)), cc_hash(i + vec3(1, 0, 1)), f.x),
        mix(cc_hash(i + vec3(0, 1, 1)), cc_hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

#ifndef OCTAVES
#define OCTAVES 4
#endif

float cc_fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < OCTAVES; i++) {
    v += a * cc_noise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 4.1);
    a *= 0.5;
  }
  return v;
}
`;

/**
 * Light pages: additive glow (rgb > alpha) only whitens a white page. Convert
 * "light" into coloured ink of the same hue and strength (rgb <= alpha), so
 * the same scene reads as a saturated, translucent object on light themes.
 */
export const ON_LIGHT_GLSL = /* glsl */ `
vec4 cc_onLight(vec3 col, float a, float light) {
  float I = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
  vec3 hue = col / max(I, 1e-4);
  float aa = clamp(max(a, I * 0.9), 0.0, 1.0);
  return mix(vec4(col, a), vec4(hue * 0.6 * aa, aa), light);
}

// sRGB-encoding premultiplied rgb lifts it above alpha (= additive light on the
// page). That is the look we want for glows on dark pages, but on light pages
// encode the straight colour and re-premultiply so ink stays ink.
vec4 cc_encode(vec4 c, float light) {
  vec4 naive = linearToOutputTexel(c);
  vec4 straight = linearToOutputTexel(vec4(c.rgb / max(c.a, 1e-4), c.a));
  return mix(naive, vec4(straight.rgb * c.a, c.a), light);
}
`;

/**
 * Linear -> output colour space for raw ShaderMaterials. Requires ON_LIGHT_GLSL
 * at global scope and a `uLight` uniform (0 dark page, 1 light page).
 */
export const OUTPUT_GLSL = /* glsl */ `
  #include <tonemapping_fragment>
  gl_FragColor = cc_encode(gl_FragColor, uLight);
`;
