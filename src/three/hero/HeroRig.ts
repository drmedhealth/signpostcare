import { easing } from "maath";
import {
  BufferGeometry,
  Color,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LineSegments,
  Mesh,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { NOISE_GLSL, ON_LIGHT_GLSL, OUTPUT_GLSL } from "../shaders/noise";

export type HeroQuality = "high" | "low";

export interface HeroPlanetSpec {
  id: string;
  color: string;
}

export interface HeroInput {
  /** Index into the planet list to route to and bloom, or -1. */
  highlight: number;
  isDark: boolean;
  reducedMotion: boolean;
  accent: string;
  viewportH: number;
}

interface Shell {
  rx: number;
  rz: number;
  q: Quaternion;
  speed: number;
}

/** Tilted elliptical orbits, inner to outer. Slower further out, like real orbits. */
const SHELLS: Shell[] = [
  { rx: 2.7, rz: 2.15, tilt: [0.34, 0, -0.16], speed: 0.15 },
  { rx: 3.75, rz: 2.85, tilt: [-0.2, 0, 0.22], speed: 0.105 },
  { rx: 4.9, rz: 3.55, tilt: [0.4, 0, 0.1], speed: 0.075 },
  { rx: 6.1, rz: 4.3, tilt: [-0.1, 0, -0.26], speed: 0.055 },
].map((s) => ({
  rx: s.rx,
  rz: s.rz,
  speed: s.speed,
  q: new Quaternion().setFromEuler(new Euler(s.tilt[0], s.tilt[1], s.tilt[2])),
}));

const ROUTE_POINTS = 64;
const ROUTE_TRAVEL = 1.15;
const ROUTE_EVERY = 2.6;
const TRAIL_STEP = 0.02;

/* ------------------------------------------------------------------ */
/* Shaders                                                              */
/* ------------------------------------------------------------------ */

function transparentMat(
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, { value: unknown }>,
) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    blending: NormalBlending,
    depthWrite: false,
  });
}

/** World-space sprite size -> pixels (shared by every Points shader here). */
const POINT_SIZE_GLSL = /* glsl */ `
uniform float uViewportH;
float cc_pointSize(float worldSize, vec4 mv) {
  return worldSize * projectionMatrix[1][1] * uViewportH * 0.5 / -mv.z;
}
`;

const SPRITE_FRAG = /* glsl */ `
uniform float uLight;
varying vec3 vColor;
varying float vAlpha;
${ON_LIGHT_GLSL}
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.0, 0.35, d);
  float halo = exp(-d * d * 5.0) * (1.0 - smoothstep(0.8, 1.0, d));
  float k = (core * 0.8 + halo * 0.6) * vAlpha;
  gl_FragColor = cc_onLight(vColor * k * 1.6 + core * vAlpha * 0.35, k * 0.3, uLight);
  ${OUTPUT_GLSL}
}
`;

function createPlanetMaterial() {
  return new ShaderMaterial({
    uniforms: { uLight: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float aGlow;
      varying vec3 vColor;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vW;
      varying vec3 vObj;
      varying float vGlow;
      void main() {
        mat4 m = modelMatrix * instanceMatrix;
        vec4 wp = m * vec4(position, 1.0);
        vN = normalize(mat3(m) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vW = wp.xyz;
        vObj = position;
        vColor = instanceColor;
        vGlow = aGlow;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      #define OCTAVES 3
      uniform float uLight;
      uniform float uTime;
      varying vec3 vColor;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vW;
      varying vec3 vObj;
      varying float vGlow;
      ${NOISE_GLSL}
      ${ON_LIGHT_GLSL}
      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(vV);
        // Lit by the companion at the origin: every planet's bright side faces "Compass".
        vec3 L = normalize(-vW);
        float diff = max(dot(N, L), 0.0);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        // Soft gas-giant banding so planets are not flat discs.
        float bands = cc_fbm(vec3(vObj.y * 6.0, vObj.x * 1.5 + uTime * 0.05, vObj.z * 1.5));
        vec3 base = vColor * (0.75 + bands * 0.5);
        vec3 spec = vec3(1.0) * pow(max(dot(reflect(-L, N), V), 0.0), 28.0) * 0.6;
        vec3 col = base * (0.18 + diff * 0.95) + vColor * fres * 1.3 + spec;
        col *= 1.0 + vGlow * 1.3;
        gl_FragColor = vec4(col, 1.0);
        ${OUTPUT_GLSL}
      }`,
  });
}

function createSpriteMaterial() {
  return transparentMat(
    /* glsl */ `
    attribute float aSize;
    attribute float aAlpha;
    attribute vec3 aColor;
    varying vec3 vColor;
    varying float vAlpha;
    ${POINT_SIZE_GLSL}
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vColor = aColor;
      vAlpha = aAlpha;
      gl_Position = projectionMatrix * mv;
      gl_PointSize = cc_pointSize(aSize, mv);
    }`,
    SPRITE_FRAG,
    { uLight: { value: 0 }, uViewportH: { value: 600 } },
  );
}

function createStarMaterial() {
  return transparentMat(
    /* glsl */ `
    attribute vec4 aSeed;
    uniform float uTime;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying vec3 vColor;
    varying float vAlpha;
    ${POINT_SIZE_GLSL}
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed.y * 2.2) + aSeed.z * 50.0);
      vColor = mix(vec3(0.85, 0.9, 1.0), mix(uColorA, uColorB, aSeed.w), aSeed.x * 0.7);
      vAlpha = tw * (0.35 + aSeed.x * 0.65);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = max(cc_pointSize(0.05 + aSeed.x * 0.11, mv), 1.0);
    }`,
    SPRITE_FRAG,
    {
      uLight: { value: 0 },
      uViewportH: { value: 600 },
      uTime: { value: 0 },
      uColorA: { value: new Color() },
      uColorB: { value: new Color() },
    },
  );
}

function createNebulaMaterial() {
  return transparentMat(
    /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
    /* glsl */ `
    #define OCTAVES 4
    uniform float uTime;
    uniform float uLight;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    varying vec2 vUv;
    ${NOISE_GLSL}
    ${ON_LIGHT_GLSL}
    void main() {
      vec2 p = (vUv - 0.5) * vec2(4.0, 2.0);
      float n = cc_fbm(vec3(p * 1.3, uTime * 0.02));
      float m = cc_fbm(vec3(p * 2.6 + n * 1.5, uTime * 0.03 + 4.0));
      float cloud = smoothstep(0.35, 0.95, n * 0.6 + m * 0.6);
      // Fade out toward the plane's edges so it never shows as a rectangle.
      vec2 e = smoothstep(vec2(0.0), vec2(0.22), vUv) * smoothstep(vec2(0.0), vec2(0.22), 1.0 - vUv);
      cloud *= e.x * e.y;
      vec3 col = mix(uColorB, uColorA, m) * cloud * 0.22;
      gl_FragColor = cc_onLight(col, cloud * 0.03, uLight) * (1.0 - uLight * 0.75);
      ${OUTPUT_GLSL}
    }`,
    {
      uTime: { value: 0 },
      uLight: { value: 0 },
      uColorA: { value: new Color() },
      uColorB: { value: new Color() },
    },
  );
}

function createOrbitLineMaterial() {
  return transparentMat(
    /* glsl */ `
    attribute float aT;
    varying float vT;
    varying float vDepth;
    void main() {
      vT = aT;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vDepth = position.z;
      gl_Position = projectionMatrix * mv;
    }`,
    /* glsl */ `
    uniform vec3 uColor;
    uniform float uLight;
    varying float vT;
    varying float vDepth;
    ${ON_LIGHT_GLSL}
    void main() {
      // Near half of each orbit is brighter than the far half: cheap depth cue.
      float k = (0.07 + 0.09 * smoothstep(-4.0, 4.0, vDepth)) * (1.0 + uLight * 1.6);
      gl_FragColor = cc_onLight(uColor * k * 1.5, k * 0.4, uLight);
      ${OUTPUT_GLSL}
    }`,
    { uColor: { value: new Color() }, uLight: { value: 0 } },
  );
}

/* ------------------------------------------------------------------ */
/* Rig                                                                  */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface PlanetState {
  shell: Shell;
  phase: number;
  radius: number;
  color: Color;
  glow: { v: number };
  ping: number;
  pos: Vector3;
}

/**
 * Specialty "planets" on tilted orbits around the companion, comet trails,
 * routing pulses along curved arcs, a twinkling starfield and a soft nebula.
 * Everything is a handful of draw calls regardless of specialty count.
 */
export class HeroRig {
  readonly root = new Group();
  /** Normalised gaze target for the companion (where it "sends" the route). */
  readonly look = { x: 0, y: 0 };

  private readonly planets: PlanetState[];
  private readonly planetMesh: InstancedMesh;
  private readonly planetMat: ShaderMaterial;
  private readonly glowAttr: InstancedBufferAttribute;
  private readonly halo: Points;
  private readonly haloGeo: BufferGeometry;
  private readonly trail: Points;
  private readonly trailGeo: BufferGeometry;
  private readonly route: Points;
  private readonly routeGeo: BufferGeometry;
  private readonly stars: Points;
  private readonly starMat: ShaderMaterial;
  private readonly spriteMat: ShaderMaterial;
  private readonly orbitMat: ShaderMaterial;
  private readonly nebula: Mesh | null;
  private readonly nebulaMat: ShaderMaterial | null;
  private readonly disposables: { dispose(): void }[] = [];
  private readonly trailLen: number;

  private readonly shellAngle: number[] = SHELLS.map(() => 0);
  private readonly dummy = new Object3D();
  private readonly tmp = new Vector3();
  private readonly ctrl = new Vector3();
  private readonly start = new Vector3();
  private readonly accent = new Color();
  private time = 0;
  private motionT = 0;
  private routeTarget = -1;
  private routeStart = -10;
  private nextRoute = 0.6;
  private routeOrder: number[];
  private routeCursor = 0;
  private lastHighlight = -1;
  private lastTheme: boolean | null = null;
  /** Halos are light on dark pages but ink on light ones, where big ones read as smudges. */
  private haloScale = 1;

  constructor(specs: HeroPlanetSpec[], quality: HeroQuality) {
    const high = quality === "high";
    const rand = mulberry32(11);
    this.trailLen = high ? 26 : 12;

    // Planets: spread round-robin over the shells, evenly phased within each.
    const perShell = SHELLS.map(() => 0);
    specs.forEach((_, i) => {
      const s = i % SHELLS.length;
      perShell[s] = (perShell[s] ?? 0) + 1;
    });
    const seen = SHELLS.map(() => 0);
    this.planets = specs.map((spec, i) => {
      const s = i % SHELLS.length;
      const shell = SHELLS[s] ?? (SHELLS[0] as Shell);
      const k = seen[s] ?? 0;
      seen[s] = k + 1;
      const count = perShell[s] ?? 1;
      return {
        shell,
        phase: (k / count) * Math.PI * 2 + s * 0.9,
        radius: 0.15 + rand() * 0.07,
        color: new Color(spec.color),
        glow: { v: 0 },
        ping: 0,
        pos: new Vector3(),
      };
    });
    const n = this.planets.length;
    this.routeOrder = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);

    // Instanced planets: one draw call.
    const sphere = new SphereGeometry(1, high ? 32 : 18, high ? 24 : 12);
    this.planetMat = createPlanetMaterial();
    this.planetMesh = new InstancedMesh(sphere, this.planetMat, Math.max(n, 1));
    this.planetMesh.count = n;
    this.glowAttr = new InstancedBufferAttribute(new Float32Array(Math.max(n, 1)), 1);
    sphere.setAttribute("aGlow", this.glowAttr);
    this.planets.forEach((p, i) => this.planetMesh.setColorAt(i, p.color));
    this.planetMesh.frustumCulled = false;
    this.disposables.push(sphere, this.planetMat);

    // Sprites (halos, trails, route) share one material.
    this.spriteMat = createSpriteMaterial();
    this.haloGeo = spriteGeometry(n);
    this.trailGeo = spriteGeometry(n * this.trailLen);
    this.routeGeo = spriteGeometry(ROUTE_POINTS);
    this.planets.forEach((p, i) => {
      setVec(this.haloGeo, "aColor", i, p.color);
      for (let t = 0; t < this.trailLen; t++) {
        const idx = i * this.trailLen + t;
        const f = 1 - t / this.trailLen;
        setVec(this.trailGeo, "aColor", idx, p.color);
        setNum(this.trailGeo, "aAlpha", idx, f * f * 0.32);
        setNum(this.trailGeo, "aSize", idx, p.radius * (0.35 + f * 0.75));
      }
    });
    this.halo = new Points(this.haloGeo, this.spriteMat);
    this.trail = new Points(this.trailGeo, this.spriteMat);
    this.route = new Points(this.routeGeo, this.spriteMat);
    for (const pts of [this.halo, this.trail, this.route]) {
      pts.frustumCulled = false;
      pts.renderOrder = 6;
    }
    this.disposables.push(this.spriteMat, this.haloGeo, this.trailGeo, this.routeGeo);

    // Orbit guides: one LineSegments for all shells.
    const seg = 160;
    const linePos: number[] = [];
    const lineT: number[] = [];
    for (const shell of SHELLS) {
      for (let j = 0; j < seg; j++) {
        for (const jj of [j, j + 1]) {
          const a = (jj / seg) * Math.PI * 2;
          this.tmp.set(Math.cos(a) * shell.rx, 0, Math.sin(a) * shell.rz).applyQuaternion(shell.q);
          linePos.push(this.tmp.x, this.tmp.y, this.tmp.z);
          lineT.push(jj / seg);
        }
      }
    }
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute("position", new Float32BufferAttribute(linePos, 3));
    lineGeo.setAttribute("aT", new Float32BufferAttribute(lineT, 1));
    this.orbitMat = createOrbitLineMaterial();
    const lines = new LineSegments(lineGeo, this.orbitMat);
    lines.renderOrder = -1;
    this.disposables.push(lineGeo, this.orbitMat);

    // Starfield: a deep shell of points, twinkling on the GPU.
    const starCount = high ? 1400 : 500;
    const sp = new Float32Array(starCount * 3);
    const ss = new Float32Array(starCount * 4);
    for (let i = 0; i < starCount; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const r = 14 + rand() * 26;
      const sq = Math.sqrt(1 - u * u);
      sp[i * 3] = sq * Math.cos(th) * r * 1.6;
      sp[i * 3 + 1] = u * r * 0.8;
      sp[i * 3 + 2] = -Math.abs(sq * Math.sin(th) * r) - 4;
      ss[i * 4] = rand() ** 3;
      ss[i * 4 + 1] = rand();
      ss[i * 4 + 2] = rand();
      ss[i * 4 + 3] = rand();
    }
    const starGeo = new BufferGeometry();
    starGeo.setAttribute("position", new Float32BufferAttribute(sp, 3));
    starGeo.setAttribute("aSeed", new Float32BufferAttribute(ss, 4));
    this.starMat = createStarMaterial();
    this.stars = new Points(starGeo, this.starMat);
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -3;
    this.disposables.push(starGeo, this.starMat);

    if (high) {
      const ng = new PlaneGeometry(90, 45);
      this.nebulaMat = createNebulaMaterial();
      this.nebula = new Mesh(ng, this.nebulaMat);
      this.nebula.position.set(0, 2, -24);
      this.nebula.renderOrder = -4;
      this.disposables.push(ng, this.nebulaMat);
      this.root.add(this.nebula);
    } else {
      this.nebula = null;
      this.nebulaMat = null;
    }

    this.root.add(this.stars, lines, this.planetMesh, this.trail, this.halo, this.route);
  }

  private orbitPos(p: PlanetState, angle: number, out: Vector3) {
    return out
      .set(Math.cos(angle) * p.shell.rx, 0, Math.sin(angle) * p.shell.rz)
      .applyQuaternion(p.shell.q);
  }

  private applyTheme(isDark: boolean, accent: string) {
    this.accent.set(accent);
    if (this.lastTheme === isDark) return;
    this.lastTheme = isDark;
    this.haloScale = isDark ? 1 : 0.55;
    const light = isDark ? 0 : 1;
    for (const m of [this.planetMat, this.spriteMat, this.starMat, this.orbitMat]) {
      setU(m, "uLight", light);
    }
    if (this.nebulaMat) setU(this.nebulaMat, "uLight", light);
    const orbit = this.orbitMat.uniforms.uColor?.value;
    if (orbit instanceof Color) orbit.set(isDark ? "#7dd3fc" : "#0e6e9e");
    const a = this.starMat.uniforms.uColorA?.value;
    const b = this.starMat.uniforms.uColorB?.value;
    if (a instanceof Color) a.set(isDark ? "#5eead4" : "#0e6e9e");
    if (b instanceof Color) b.set(isDark ? "#a78bfa" : "#6d4ae0");
    const na = this.nebulaMat?.uniforms.uColorA?.value;
    const nb = this.nebulaMat?.uniforms.uColorB?.value;
    if (na instanceof Color) na.set("#5eead4");
    if (nb instanceof Color) nb.set("#a78bfa");
  }

  update(rawDt: number, input: HeroInput): boolean {
    const dt = Math.min(rawDt, 1 / 20);
    const rm = input.reducedMotion;
    this.time += dt;
    if (!rm) this.motionT += dt;
    this.applyTheme(input.isDark, input.accent);

    const n = this.planets.length;
    for (let s = 0; s < SHELLS.length; s++) {
      this.shellAngle[s] = (this.shellAngle[s] ?? 0) + (rm ? 0 : dt * (SHELLS[s]?.speed ?? 0));
    }

    // Routing: highlight wins; otherwise cycle through every specialty.
    const hl = input.highlight >= 0 && input.highlight < n ? input.highlight : -1;
    if (hl !== this.lastHighlight) {
      this.lastHighlight = hl;
      if (hl >= 0) {
        this.routeTarget = hl;
        this.routeStart = this.time;
        this.nextRoute = this.time + ROUTE_EVERY * 0.6;
      }
    }
    if (n > 0 && this.time >= this.nextRoute) {
      if (hl >= 0) {
        this.routeTarget = hl;
      } else {
        this.routeTarget = this.routeOrder[this.routeCursor % n] ?? 0;
        this.routeCursor++;
      }
      this.routeStart = this.time;
      this.nextRoute = this.time + (hl >= 0 ? ROUTE_EVERY * 0.6 : ROUTE_EVERY);
    }

    // Planets.
    this.planets.forEach((p, i) => {
      const shellIdx = SHELLS.indexOf(p.shell);
      const angle = p.phase + (this.shellAngle[shellIdx] ?? 0);
      this.orbitPos(p, angle, p.pos);
      const isTarget = i === this.routeTarget;
      const arrived = (this.time - this.routeStart - ROUTE_TRAVEL) / 0.9;
      if (isTarget && arrived >= 0 && arrived < 1) p.ping = Math.max(p.ping, 1 - arrived);
      p.ping *= Math.exp(-dt * 2.2);
      easing.damp(p.glow, "v", i === hl ? 1 : isTarget ? 0.35 : 0, 0.35, dt);
      const s = p.radius * (1 + p.glow.v * 0.6 + p.ping * 0.25);
      this.dummy.position.copy(p.pos);
      this.dummy.rotation.set(0.3, angle * 2 + this.motionT * 0.3, 0.1);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.planetMesh.setMatrixAt(i, this.dummy.matrix);
      this.glowAttr.setX(i, p.glow.v + p.ping * 0.6);

      setXYZ(this.haloGeo, i, p.pos);
      setNum(this.haloGeo, "aSize", i, s * (5 + p.glow.v * 2.5 + p.ping * 4) * this.haloScale);
      setNum(this.haloGeo, "aAlpha", i, 0.45 + p.glow.v * 0.5 + p.ping * 0.4);

      // Comet trail: sample the orbit behind the planet.
      for (let t = 0; t < this.trailLen; t++) {
        this.orbitPos(p, angle - t * TRAIL_STEP, this.tmp);
        setXYZ(this.trailGeo, i * this.trailLen + t, this.tmp);
      }
    });
    this.planetMesh.instanceMatrix.needsUpdate = true;
    this.glowAttr.needsUpdate = true;
    markDirty(this.haloGeo, ["position", "aSize", "aAlpha"]);
    markDirty(this.trailGeo, ["position"]);

    // Route arc: quadratic bezier from the companion's surface, bowed toward the camera.
    const target = this.planets[this.routeTarget];
    const age = this.time - this.routeStart;
    if (target) {
      this.start.copy(target.pos).normalize().multiplyScalar(1.15);
      this.ctrl
        .copy(this.start)
        .add(target.pos)
        .multiplyScalar(0.5)
        .add(this.tmp.set(0, 1, 0.6).multiplyScalar(target.pos.length() * 0.3));
      const head = rm ? 1 : Math.min(age / ROUTE_TRAVEL, 1.2);
      const fadeIn = rm ? 1 : Math.min(age / 0.25, 1);
      const fadeOut = hl >= 0 ? 1 : 1 - Math.min(Math.max((age - ROUTE_TRAVEL - 0.6) / 0.6, 0), 1);
      const pathAlpha = fadeIn * fadeOut;
      for (let k = 0; k < ROUTE_POINTS; k++) {
        const t = k / (ROUTE_POINTS - 1);
        const u = 1 - t;
        this.tmp
          .copy(this.start)
          .multiplyScalar(u * u)
          .addScaledVector(this.ctrl, 2 * u * t)
          .addScaledVector(target.pos, t * t);
        setXYZ(this.routeGeo, k, this.tmp);
        const behind = head - t;
        const pulse = behind >= 0 ? Math.exp(-behind * 7) : 0;
        setNum(this.routeGeo, "aAlpha", k, (0.16 + pulse * 0.9) * pathAlpha);
        setNum(this.routeGeo, "aSize", k, 0.07 + pulse * 0.16);
        const col = this.accentMix(t, target.color);
        setVec(this.routeGeo, "aColor", k, col);
      }
      markDirty(this.routeGeo, ["position", "aAlpha", "aSize", "aColor"]);
      // Compass glances at where it is routing.
      this.look.x = Math.max(-1, Math.min(1, target.pos.x / 5));
      this.look.y = Math.max(-1, Math.min(1, target.pos.y / 3 + 0.05));
    }

    setU(this.planetMat, "uTime", this.motionT);
    setU(this.starMat, "uTime", this.motionT);
    if (this.nebulaMat) setU(this.nebulaMat, "uTime", this.motionT);
    for (const m of [this.spriteMat, this.starMat]) setU(m, "uViewportH", input.viewportH);

    return this.planets.some((p) => p.ping > 0.01);
  }

  private readonly mixCol = new Color();
  private accentMix(t: number, to: Color) {
    return this.mixCol.copy(this.accent).lerp(to, Math.min(t * 1.4, 1));
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
    this.planetMesh.dispose();
  }
}

/* ------------------------------------------------------------------ */
/* Buffer helpers                                                       */
/* ------------------------------------------------------------------ */

function spriteGeometry(count: number) {
  const g = new BufferGeometry();
  const c = Math.max(count, 1);
  g.setAttribute("position", new Float32BufferAttribute(new Float32Array(c * 3), 3));
  g.setAttribute("aColor", new Float32BufferAttribute(new Float32Array(c * 3), 3));
  g.setAttribute("aSize", new Float32BufferAttribute(new Float32Array(c), 1));
  g.setAttribute("aAlpha", new Float32BufferAttribute(new Float32Array(c), 1));
  g.setDrawRange(0, count);
  return g;
}

function setXYZ(g: BufferGeometry, i: number, v: Vector3) {
  g.getAttribute("position").setXYZ(i, v.x, v.y, v.z);
}

function setVec(g: BufferGeometry, name: string, i: number, c: Color) {
  g.getAttribute(name).setXYZ(i, c.r, c.g, c.b);
}

function setNum(g: BufferGeometry, name: string, i: number, v: number) {
  g.getAttribute(name).setX(i, v);
}

function markDirty(g: BufferGeometry, names: string[]) {
  for (const name of names) {
    const a = g.getAttribute(name);
    if ("needsUpdate" in a) a.needsUpdate = true;
  }
}

function setU(m: ShaderMaterial, name: string, value: number) {
  const slot = m.uniforms[name];
  if (slot) slot.value = value;
}
