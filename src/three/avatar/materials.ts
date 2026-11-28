import { type Color, NormalBlending, ShaderMaterial, DoubleSide } from "three";
import { NOISE_GLSL, ON_LIGHT_GLSL, OUTPUT_GLSL } from "../shaders/noise";

/**
 * Every avatar material is a small hand-written shader writing premultiplied
 * colour: `rgb` may exceed `a`, so glows add light on dark pages while `a`
 * still gives the glass some body on light pages. One draw call each.
 */
function mat(
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, { value: unknown }>,
  defines: Record<string, number> = {},
  extra: Partial<Pick<ShaderMaterial, "side" | "depthWrite" | "depthTest">> = {},
): ShaderMaterial {
  const m = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    defines,
    transparent: true,
    premultipliedAlpha: true,
    blending: NormalBlending,
    depthWrite: false,
  });
  Object.assign(m, extra);
  return m;
}

/** "Behind the glass" factor: dims parts of rings/particles hidden by the orb. */
const BEHIND_GLSL = /* glsl */ `
uniform float uOrbR;
float cc_behind(vec4 mv) {
  vec4 c = viewMatrix * vec4(uOrbCenter, 1.0);
  float inside = 1.0 - smoothstep(uOrbR * 0.86, uOrbR * 1.04, length(mv.xy - c.xy));
  return step(mv.z, c.z) * inside;
}
`;

/* ------------------------------------------------------------------ */
/* Core nebula: pseudo-volumetric fbm plasma marched through the sphere */
/* ------------------------------------------------------------------ */

export interface SharedColors {
  accent: Color;
  accent2: Color;
  hot: Color;
  alert: Color;
  eye: Color;
  shadow: Color;
}

export function createCoreMaterial(c: SharedColors, steps: number, octaves: number) {
  return mat(
    /* glsl */ `
    varying vec3 vObj;
    varying vec3 vDirObj;
    varying vec3 vN;
    varying vec3 vV;
    void main() {
      vObj = position;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 viewDir = normalize(mv.xyz);
      // Row-vector multiply = inverse rotation (uniform scale only), so no inverse().
      vDirObj = normalize((vec4(viewDir, 0.0) * modelViewMatrix).xyz);
      vN = normalize(normalMatrix * normal);
      vV = -viewDir;
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform float uTime;
    uniform float uSwirl;
    uniform float uPulse;
    uniform float uIntensity;
    uniform float uLight;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uHot;
    varying vec3 vObj;
    varying vec3 vDirObj;
    varying vec3 vN;
    varying vec3 vV;
    ${NOISE_GLSL}
    ${ON_LIGHT_GLSL}
    void main() {
      vec3 rd = normalize(vDirObj);
      vec3 ro = vObj;
      float chord = max(-2.0 * dot(ro, rd), 0.0);
      float stepLen = chord / float(STEPS);
      vec3 col = vec3(0.0);
      float T = 1.0;
      for (int i = 0; i < STEPS; i++) {
        vec3 p = ro + rd * (stepLen * (float(i) + 0.5));
        float r = length(p);
        // Differential rotation: the centre spins faster, which reads as a vortex.
        float a = uSwirl * (1.6 - r) + (1.0 - r) * 2.4;
        float s = sin(a);
        float co = cos(a);
        vec3 q = vec3(co * p.x - s * p.z, p.y, s * p.x + co * p.z);
        float n = cc_fbm(q * 2.1 + vec3(0.0, -uTime * 0.22, uTime * 0.09));
        float dens = smoothstep(0.36, 0.8, n) * (1.0 - r * r * 0.75);
        float hotCore = exp(-r * r * (7.5 - uPulse * 3.0));
        vec3 tint = mix(uColorB * 1.25, uColorA, smoothstep(0.42, 0.7, n + (1.0 - r) * 0.22));
        // Emission floor keeps thin regions glowing instead of reading as dark smudges.
        vec3 emit = tint * (dens * 1.8 + 0.18) + uHot * hotCore * (0.3 + uPulse * 1.2);
        float alpha = clamp((dens * 0.8 + hotCore * 0.5) * stepLen * 1.6, 0.0, 1.0);
        col += emit * stepLen * 0.8 * T;
        T *= 1.0 - alpha;
      }
      float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      col += mix(uColorB, uColorA, 0.5) * fres * 0.25;
      col *= uIntensity * (1.0 + uPulse * 0.35);
      // Soften the silhouette so the nebula dissolves into the glass (no hard inner bubble).
      float edge = smoothstep(0.0, 0.35, abs(dot(normalize(vN), normalize(vV))));
      col *= mix(0.35, 1.0, edge);
      float a = clamp(1.0 - T, 0.0, 1.0) * edge;
      a = mix(a * 0.45, min(1.0, a * 1.3 + 0.1 * edge), uLight);
      gl_FragColor = cc_onLight(col, a, uLight);
      ${OUTPUT_GLSL}
    }`,
    {
      uTime: { value: 0 },
      uSwirl: { value: 0 },
      uPulse: { value: 0 },
      uIntensity: { value: 1 },
      uLight: { value: 0 },
      uColorA: { value: c.accent },
      uColorB: { value: c.accent2 },
      uHot: { value: c.hot },
    },
    { STEPS: steps, OCTAVES: octaves },
  );
}

/* ------------------------------------------------------------------ */
/* Glass shell: fresnel rim, thin-film iridescence, procedural softbox  */
/* ------------------------------------------------------------------ */

export function createShellMaterial(c: SharedColors) {
  return mat(
    /* glsl */ `
    varying vec3 vN;
    varying vec3 vV;
    varying vec3 vObjN;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = -normalize(mv.xyz);
      vObjN = normal;
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform float uTime;
    uniform float uLight;
    uniform float uRim;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying vec3 vN;
    varying vec3 vV;
    varying vec3 vObjN;
    ${ON_LIGHT_GLSL}
    void main() {
      vec3 N = normalize(vN);
      vec3 V = normalize(vV);
      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float fres = pow(1.0 - ndv, 3.0);
      // Thin-film interference approximated by a cosine palette over view angle.
      vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 1.3 + vObjN.y * 0.3 + uTime * 0.04));
      vec3 rimCol = mix(mix(uColorA, uColorB, 0.5 + 0.5 * vObjN.x), irid, 0.38);
      vec3 R = reflect(-V, N);
      // Procedural studio: a key softbox, a grazing rim light and a dim fill. No HDRI.
      // Rounded-rect "window" in reflection space reads as a real softbox, not a blob.
      vec3 kd = normalize(vec3(-0.5, 0.58, 0.64));
      vec3 kx = normalize(cross(vec3(0.0, 1.0, 0.0), kd));
      vec3 ky = cross(kd, kx);
      vec2 kp = vec2(dot(R, kx), dot(R, ky)) / max(dot(R, kd), 0.01);
      vec2 kq = abs(kp) - vec2(0.17, 0.07);
      float kdist = length(max(kq, 0.0)) + min(max(kq.x, kq.y), 0.0) - 0.06;
      float key = (1.0 - smoothstep(-0.03, 0.06, kdist)) * step(0.0, dot(R, kd)) * 0.5;
      // Crescent rim light at the lower right, like a second softbox grazing the glass.
      float strip = smoothstep(0.5, 0.9, dot(N, normalize(vec3(0.62, -0.5, 0.35)))) * pow(1.0 - ndv, 1.6) * 0.55;
      float fill = smoothstep(0.985, 1.0, dot(R, normalize(vec3(0.55, -0.5, 0.67)))) * 0.18 * fres;
      float bounce = smoothstep(0.1, 1.0, -N.y) * fres;
      vec3 col = rimCol * fres * 1.5 * uRim + vec3(1.0) * (key * 0.95 + strip + fill) + uColorA * bounce * 0.6;
      float a = clamp(fres * 0.8 * uRim + key * 0.75 + strip * 0.8 + fill * 0.5 + 0.025, 0.0, 1.0);
      // Light pages: darker, more opaque rim so the silhouette still reads on white.
      col = mix(col, rimCol * fres * 0.9 + vec3(1.0) * (key + strip + fill), uLight);
      a = mix(a, clamp(fres * 0.95 + key * 0.6 + 0.06, 0.0, 1.0), uLight);
      col = mix(col, min(col, vec3(a)), uLight);
      gl_FragColor = vec4(col, a);
      ${OUTPUT_GLSL}
    }`,
    {
      uTime: { value: 0 },
      uLight: { value: 0 },
      uRim: { value: 1 },
      uColorA: { value: c.accent },
      uColorB: { value: c.accent2 },
    },
  );
}

/* ------------------------------------------------------------------ */
/* Eyes: two SDF shapes on one curved plane, morphing by mood           */
/* ------------------------------------------------------------------ */

export const EYE_PLANE = { w: 1.2, h: 0.7 } as const;

export function createEyesMaterial(c: SharedColors) {
  return mat(
    /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position;
      // Wrap the plane around the sphere a little so eyes slide over its curvature.
      p.z -= dot(p.xy, p.xy) * 0.45;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
    /* glsl */ `
    uniform float uOpen;
    uniform float uHappy;
    uniform float uConcern;
    uniform float uWide;
    uniform float uGlow;
    uniform float uLight;
    uniform vec3 uColor;
    uniform vec3 uAccentDeep;
    varying vec2 vUv;
    ${ON_LIGHT_GLSL}

    float sdBox(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + r;
      return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
    }

    float eye(vec2 p, float side) {
      float w = 0.082 * uWide;
      float h = 0.145 * uWide;
      float hh = max(h * uOpen, 0.014);
      float d = sdBox(p, vec2(w, hh), min(w, hh) * 0.98);
      // Happy: an upward arc (^ ^).
      vec2 q = p - vec2(0.0, -0.06);
      float arc = abs(length(q) - 0.11) - 0.03;
      arc = max(arc, -q.y - 0.005);
      d = mix(d, arc, uHappy);
      // Concerned: inner corners lifted by a slanted cut (soft, not angry).
      vec2 n = normalize(vec2(side * 0.6, 1.0));
      float cut = dot(p, n) - mix(0.4, 0.045, uConcern);
      return max(d, cut);
    }

    void main() {
      vec2 p = (vUv - 0.5) * vec2(${EYE_PLANE.w.toFixed(2)}, ${EYE_PLANE.h.toFixed(2)});
      float sep = 0.235;
      float d = min(eye(p - vec2(-sep, 0.0), -1.0), eye(p - vec2(sep, 0.0), 1.0));
      float aa = max(fwidth(d), 1e-4);
      float fill = 1.0 - smoothstep(-aa, aa, d);
      float glow = exp(-max(d, 0.0) * 55.0) * uGlow;
      vec3 col = uColor * (fill * 1.6 + glow * 0.85) + vec3(fill * 0.9);
      float a = clamp(fill + glow * 0.35, 0.0, 1.0);
      // Light pages: a thin deep-accent outline keeps white eyes legible on pale glass.
      float rim = (1.0 - smoothstep(0.006, 0.006 + aa * 1.5, abs(d - 0.006))) * (1.0 - fill);
      vec3 lightCol = vec3(fill) + uAccentDeep * rim * 0.6;
      col = mix(col, lightCol, uLight);
      a = mix(a, clamp(fill + rim * 0.6, 0.0, 1.0), uLight);
      gl_FragColor = vec4(col, a);
      ${OUTPUT_GLSL}
    }`,
    {
      uOpen: { value: 1 },
      uHappy: { value: 0 },
      uConcern: { value: 0 },
      uWide: { value: 1 },
      uGlow: { value: 1 },
      uLight: { value: 0 },
      uColor: { value: c.eye },
      uAccentDeep: { value: c.accent2 },
    },
  );
}

/* ------------------------------------------------------------------ */
/* Compass ring: ticks, cardinal marks, progress fill, unfold reveal    */
/* ------------------------------------------------------------------ */

/** Tick band radii; the mesh extends to `mesh` so the north chevron fits. */
export const RING = { inner: 1.34, outer: 1.56, mesh: 1.72 } as const;

export function createRingMaterial(c: SharedColors, ticks: number) {
  return mat(
    /* glsl */ `
    uniform vec3 uOrbCenter;
    ${BEHIND_GLSL}
    varying vec2 vP;
    varying float vBehind;
    void main() {
      vP = position.xy;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vec4 mv = viewMatrix * world;
      vBehind = cc_behind(mv);
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform float uProgress;
    uniform float uSpin;
    uniform float uUnfold;
    uniform float uBright;
    uniform float uLight;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying vec2 vP;
    varying float vBehind;
    ${ON_LIGHT_GLSL}
    void main() {
      float r = length(vP);
      float t = (r - ${RING.inner.toFixed(2)}) / ${(RING.outer - RING.inner).toFixed(2)};
      // u = 0 at north, increasing clockwise as seen from the front.
      float u = fract(0.25 - atan(vP.y, vP.x) / 6.28318);
      float reveal = 1.0 - smoothstep(uUnfold - 0.04, uUnfold, u);

      float dt = fwidth(t);
      float line = 1.0 - smoothstep(0.0, 0.06 + dt, abs(t - 0.1));

      float ticks = float(TICKS);
      float tu = fract(u + uSpin) * ticks;
      float idx = floor(tu);
      float f = fract(tu);
      float du = fwidth(tu);
      float major = step(mod(idx, ticks / 4.0), 0.5);
      float halfW = mix(0.14, 0.24, major);
      float tick = 1.0 - smoothstep(halfW - du, halfW + du, abs(f - 0.5));
      float len = mix(0.5, 0.86, major);
      tick *= smoothstep(0.24 - dt, 0.24 + dt, t) * (1.0 - smoothstep(len - dt, len + dt, t));

      // A tick is "lit" when its current angular position is inside the progress arc.
      float tickU = (idx + 0.5) / ticks - uSpin;
      float lit = step(fract(tickU + 1.0), uProgress) * step(0.001, uProgress);
      float head = exp(-abs(u - uProgress) * 220.0) * 0.6 * step(0.001, uProgress) * step(uProgress, 0.999)
        * smoothstep(0.15, 0.3, t) * (1.0 - smoothstep(0.8, 0.95, t));

      // North marker: a small downward chevron just outside the ring (does not spin).
      vec2 nP = vP - vec2(0.0, ${(RING.outer + 0.075).toFixed(3)});
      float tri = max(abs(nP.x) - (nP.y + 0.055) * 0.62, abs(nP.y) - 0.055);
      float chevron = 1.0 - smoothstep(0.0, fwidth(tri) * 1.5, tri);

      vec3 base = mix(uColorB, uColorA, 0.65);
      vec3 col = base * line * 0.55
        + mix(base * 0.32, uColorA * 2.6 + 0.35, lit) * tick
        + (uColorA + 0.6) * head * 1.5
        + uColorA * chevron * 1.4;
      float a = clamp(line * 0.4 + tick * mix(0.35, 0.95, lit) + head * 0.8 + chevron, 0.0, 1.0);
      float k = reveal * uBright * mix(1.0, 0.28, vBehind);
      col *= k;
      a *= k;
      gl_FragColor = cc_onLight(col, a, uLight);
      ${OUTPUT_GLSL}
    }`,
    {
      uOrbCenter: { value: null },
      uOrbR: { value: 1 },
      uProgress: { value: 0 },
      uSpin: { value: 0 },
      uUnfold: { value: 1 },
      uBright: { value: 1 },
      uLight: { value: 0 },
      uColorA: { value: c.accent },
      uColorB: { value: c.accent2 },
    },
    { TICKS: ticks },
    { side: DoubleSide },
  );
}

/* ------------------------------------------------------------------ */
/* Aura: back glow, voice ripples, calm concern halo, burst flash       */
/* ------------------------------------------------------------------ */

export const AURA_SIZE = 5.2;

export function createAuraMaterial(c: SharedColors) {
  return mat(
    /* glsl */ `
    varying vec2 vP;
    void main() {
      vP = position.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
    /* glsl */ `
    uniform float uGlow;
    uniform float uVoice;
    uniform float uVoicePhase;
    uniform float uHalo;
    uniform float uHaloPhase;
    uniform float uFlash;
    uniform float uLight;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uAlert;
    varying vec2 vP;
    ${ON_LIGHT_GLSL}
    void main() {
      float r = length(vP);
      float outside = smoothstep(0.8, 1.0, r);
      float glow = exp(-pow(max(r - 0.85, 0.0) * 2.6, 1.3)) * uGlow * outside;
      float ripples = 0.0;
      for (int k = 0; k < 3; k++) {
        float ph = fract(uVoicePhase + float(k) / 3.0);
        float rr = 1.05 + ph * 1.05;
        ripples += exp(-pow((r - rr) * 22.0, 2.0)) * (1.0 - ph) * (1.0 - ph);
      }
      ripples *= uVoice;
      float pulse = 0.5 + 0.5 * sin(uHaloPhase);
      float halo = exp(-pow((r - (1.2 + pulse * 0.1)) * 9.0, 2.0)) * uHalo * (0.35 + 0.45 * pulse);
      float flash = exp(-r * r * 0.7) * uFlash * outside;
      // Hard window: tiny tails would otherwise be lifted by the sRGB encode into a visible square.
      float win = 1.0 - smoothstep(1.7, 2.45, r);
      // Light pages get only a faint tint: a big ink cloud would look like a smudge.
      glow *= win * (1.0 - uLight * 0.8);
      flash *= win * (1.0 - uLight * 0.7);
      vec3 col = mix(uColorB, uColorA, 0.5) * glow * 0.3
        + uColorA * ripples * 1.3
        + uAlert * halo * 0.6
        + (uColorA + 0.3) * flash;
      float a = clamp(glow * 0.1 + ripples * 0.25 + halo * 0.12 + flash * 0.15, 0.0, 1.0);
      // On light pages glows would vanish (additive on white): give them real alpha.
      a = mix(a, clamp(glow * 0.06 + ripples * 0.6 + halo * 0.4 + flash * 0.1, 0.0, 1.0), uLight);
      gl_FragColor = cc_onLight(col, a, uLight);
      ${OUTPUT_GLSL}
    }`,
    {
      uGlow: { value: 0.7 },
      uVoice: { value: 0 },
      uVoicePhase: { value: 0 },
      uHalo: { value: 0 },
      uHaloPhase: { value: 0 },
      uFlash: { value: 0 },
      uLight: { value: 0 },
      uColorA: { value: c.accent },
      uColorB: { value: c.accent2 },
      uAlert: { value: c.alert },
    },
  );
}

/* ------------------------------------------------------------------ */
/* Satellites: GPU-animated orbit particles, burst sparkles, think dots */
/* ------------------------------------------------------------------ */

export function createParticlesMaterial(c: SharedColors, warm: Color, calm: Color) {
  return mat(
    /* glsl */ `
    uniform vec3 uOrbCenter;
    ${BEHIND_GLSL}
    uniform float uPhase;
    uniform float uTime;
    uniform float uBurst;
    uniform float uConfetti;
    uniform float uThink;
    uniform float uThinkPhase;
    uniform float uSize;
    uniform float uViewportH;
    uniform float uSpread;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uWarm;
    uniform vec3 uCalm;
    uniform vec3 uAlert;
    attribute vec4 aSeed;
    attribute float aKind;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vStar;

    vec3 rotX(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
    vec3 rotZ(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }

    void main() {
      vec3 pos;
      float size;
      float twinkle = 0.65 + 0.35 * sin(uTime * (1.5 + aSeed.w * 3.0) + aSeed.z * 40.0);
      if (aKind > 0.5) {
        // Thinking: three dots chasing each other on a tight tilted loop.
        float ang = uThinkPhase - aSeed.z * 0.55;
        pos = rotX(vec3(cos(ang), 0.0, sin(ang)) * 1.26, -0.35);
        pos = rotZ(pos, 0.25);
        size = uSize * 2.1 * (1.0 - aSeed.z * 0.22);
        vColor = mix(uColorA, vec3(1.0), 0.45);
        vAlpha = uThink;
        vStar = 0.0;
      } else {
        float radius = mix(1.25, 2.05, aSeed.x) * uSpread;
        float dir = aSeed.y > 0.5 ? 1.0 : -0.7;
        float ang = aSeed.z * 6.28318 + uPhase * (0.35 + aSeed.w * 0.9) * dir;
        pos = vec3(cos(ang) * radius, sin(ang * 2.0 + aSeed.z * 9.0) * 0.12, sin(ang) * radius);
        pos = rotX(pos, (aSeed.y - 0.5) * 1.5 + 0.25);
        pos = rotZ(pos, (aSeed.w - 0.5) * 1.2);
        // Burst: thrown outward, then drift back; confetti also falls a little.
        vec3 outDir = normalize(pos + vec3(0.0001));
        pos += outDir * uBurst * (0.4 + aSeed.w * 1.4);
        pos.y -= uConfetti * uBurst * aSeed.x * 0.6;
        size = uSize * mix(0.45, 1.35, aSeed.w) * twinkle * (1.0 + uBurst * 0.8);
        int pick = int(floor(aSeed.x * 4.0));
        vec3 confetti = pick == 0 ? uColorA : pick == 1 ? uColorB : pick == 2 ? uWarm : uCalm;
        vColor = mix(mix(uColorA, uColorB, aSeed.y), confetti, uConfetti);
        vAlpha = (0.5 + 0.5 * twinkle) * (1.0 - uThink * 0.35);
        vStar = uConfetti * step(0.55, aSeed.w);
      }
      vec4 world = modelMatrix * vec4(pos, 1.0);
      vec4 mv = viewMatrix * world;
      vAlpha *= mix(1.0, 0.25, cc_behind(mv));
      gl_Position = projectionMatrix * mv;
      // World-space size -> pixels, so sprites scale with the canvas like real geometry.
      gl_PointSize = size * projectionMatrix[1][1] * uViewportH * 0.5 / -mv.z;
    }`,
    /* glsl */ `
    uniform float uLight;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vStar;
    ${ON_LIGHT_GLSL}
    void main() {
      vec2 q = gl_PointCoord - 0.5;
      float d = length(q);
      float disc = 1.0 - smoothstep(0.0, 0.5, d);
      disc *= disc;
      // Four-point sparkle for celebration confetti.
      float star = (exp(-abs(q.x) * 28.0) * exp(-abs(q.y) * 5.0) + exp(-abs(q.y) * 28.0) * exp(-abs(q.x) * 5.0));
      float shape = mix(disc, max(disc * 0.6, star), vStar);
      float a = shape * vAlpha;
      vec3 col = (vColor * 1.6 + 0.25 * disc) * a;
      gl_FragColor = cc_onLight(col, a * 0.35, uLight);
      ${OUTPUT_GLSL}
    }`,
    {
      uOrbCenter: { value: null },
      uOrbR: { value: 1 },
      uPhase: { value: 0 },
      uTime: { value: 0 },
      uBurst: { value: 0 },
      uConfetti: { value: 0 },
      uThink: { value: 0 },
      uThinkPhase: { value: 0 },
      uSize: { value: 1 },
      uViewportH: { value: 300 },
      uSpread: { value: 1 },
      uLight: { value: 0 },
      uColorA: { value: c.accent },
      uColorB: { value: c.accent2 },
      uWarm: { value: warm },
      uCalm: { value: calm },
      uAlert: { value: c.alert },
    },
  );
}

/* ------------------------------------------------------------------ */
/* Ground: glow pool on dark pages, soft contact shadow on light ones   */
/* ------------------------------------------------------------------ */

export function createGroundMaterial(c: SharedColors) {
  return mat(
    /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
    /* glsl */ `
    uniform float uStrength;
    uniform float uLight;
    uniform vec3 uColorA;
    uniform vec3 uShadow;
    varying vec2 vUv;
    ${ON_LIGHT_GLSL}
    void main() {
      vec2 p = (vUv - 0.5) * 2.0;
      float f = exp(-dot(p, p) * 3.2) * (1.0 - smoothstep(0.55, 0.98, length(p))) * uStrength;
      vec3 glow = uColorA * f * 0.3;
      float aDark = f * 0.15;
      // Light theme: a real shadow (dark colour, real alpha).
      vec3 col = mix(glow, uShadow * f * 0.35, uLight);
      float a = mix(aDark, f * 0.35, uLight);
      gl_FragColor = vec4(col, a);
      ${OUTPUT_GLSL}
    }`,
    {
      uStrength: { value: 1 },
      uLight: { value: 0 },
      uColorA: { value: c.accent },
      uShadow: { value: c.shadow },
    },
  );
}
