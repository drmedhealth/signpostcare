import { easing } from "maath";
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  Points,
  RingGeometry,
  type ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import {
  AURA_SIZE,
  EYE_PLANE,
  RING,
  type SharedColors,
  createAuraMaterial,
  createCoreMaterial,
  createEyesMaterial,
  createGroundMaterial,
  createParticlesMaterial,
  createRingMaterial,
  createShellMaterial,
} from "./materials";
import { MOODS, MOOD_KEYS, type MoodTarget } from "./moods";
import type { AvatarMood } from "./types";

export type AvatarDetail = "hero" | "panel" | "launcher";
export type RenderQuality = "high" | "low";

export interface RigPalette {
  accent: string;
  accent2: string;
  alert: string;
  warm: string;
  calm: string;
}

/** Everything the rig reads each frame. Plain data, so React never re-creates the rig. */
export interface RigInput {
  mood: AvatarMood;
  palette: RigPalette;
  isDark: boolean;
  progress: number;
  reducedMotion: boolean;
  /** Where to look, -1..1 (pointer or a scene target). */
  look: { x: number; y: number };
  /** Drawing-buffer height in device pixels (for sprite sizing). */
  viewportH: number;
}

interface Budget {
  segments: number;
  steps: number;
  octaves: number;
  particles: number;
  ticks: number;
  ground: boolean;
  pointSize: number;
  /** Satellite orbit radius multiplier (small canvases keep sparks inside the frame). */
  spread: number;
}

function budgetFor(quality: RenderQuality, detail: AvatarDetail): Budget {
  if (detail === "launcher") {
    return {
      segments: 32,
      steps: 3,
      octaves: 2,
      particles: 18,
      ticks: 24,
      ground: false,
      pointSize: 0.07,
      spread: 0.74,
    };
  }
  const high = quality === "high";
  const hero = detail === "hero";
  return {
    segments: hero ? 72 : 48,
    steps: high ? (hero ? 7 : 5) : 3,
    octaves: high ? 4 : 3,
    particles: high ? (hero ? 320 : 120) : hero ? 110 : 48,
    ticks: hero ? 64 : 48,
    ground: true,
    pointSize: hero ? 0.04 : 0.055,
    spread: hero ? 1 : 0.8,
  };
}

/** Deterministic PRNG so every load looks the same (and tests are stable). */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const THINK_DOTS = 3;
const WHITE = new Color("#ffffff");

/**
 * The companion ("Compass") as a plain three.js object graph plus its
 * animation state. React only mounts `root` and calls `update()` per frame,
 * so mood changes never re-render React or re-create GPU resources.
 */
export class CompanionRig {
  readonly root = new Group();
  private readonly floater = new Group();
  private readonly body = new Group();
  private readonly eyesPivot = new Group();
  private readonly ringPivot = new Group();
  private readonly aura: Mesh;
  private readonly ground: Mesh | null;
  private readonly particles: Points;

  private readonly colors: SharedColors;
  private readonly warm = new Color();
  private readonly calm = new Color();
  private readonly baseAccent = new Color();
  private readonly baseAccent2 = new Color();
  private readonly alertDeep = new Color();
  private readonly orbCenter = new Vector3();
  private readonly tmpScale = new Vector3();
  private readonly look = new Vector2();
  private readonly lookTarget = new Vector2();
  private readonly saccade = new Vector2();
  private lastPalette = "";

  private readonly core: ShaderMaterial;
  private readonly shell: ShaderMaterial;
  private readonly eyes: ShaderMaterial;
  private readonly ring: ShaderMaterial;
  private readonly auraMat: ShaderMaterial;
  private readonly particleMat: ShaderMaterial;
  private readonly groundMat: ShaderMaterial | null;
  private readonly disposables: { dispose(): void }[] = [];

  private readonly cur: MoodTarget = { ...MOODS.idle };
  private mood: AvatarMood | null = null;
  private clock = 0;
  private motionT = 0;
  private swirl = 0;
  private orbit = 0;
  private ringAngle = 0;
  private ringBoost = 0;
  private voicePhase = 0;
  private haloPhase = 0;
  private thinkPhase = 0;
  private springX = 1;
  private springV = 0;
  private unfold = { v: 1 };
  private unfoldAt = 0;
  private fx = { burst: 0, flash: 0, progress: 0, light: 0, pulse: 0, eyeOpen: 1 };
  private burstTarget = 0;
  private confetti = 0;
  private nextBlink = 2;
  private blinkStart = -10;
  private nextSaccade = 1;
  private settleUntil = 0;
  private readonly rand = mulberry32(7);

  constructor(quality: RenderQuality, detail: AvatarDetail) {
    const b = budgetFor(quality, detail);
    this.colors = {
      accent: new Color(),
      accent2: new Color(),
      hot: new Color(),
      alert: new Color(),
      eye: new Color(),
      shadow: new Color("#0a0a0a"),
    };
    const c = this.colors;

    const sphere = new SphereGeometry(1, b.segments, Math.round(b.segments * 0.75));
    const eyePlane = new PlaneGeometry(EYE_PLANE.w, EYE_PLANE.h, 12, 8);
    const ringGeo = new RingGeometry(RING.inner, RING.mesh, b.ticks * 3, 1);
    const auraGeo = new PlaneGeometry(AURA_SIZE, AURA_SIZE);
    this.disposables.push(sphere, eyePlane, ringGeo, auraGeo);

    this.core = createCoreMaterial(c, b.steps, b.octaves);
    this.shell = createShellMaterial(c);
    this.eyes = createEyesMaterial(c);
    this.ring = createRingMaterial(c, b.ticks);
    this.auraMat = createAuraMaterial(c);
    this.particleMat = createParticlesMaterial(c, this.warm, this.calm);
    this.ring.uniforms.uOrbCenter = { value: this.orbCenter };
    this.particleMat.uniforms.uOrbCenter = { value: this.orbCenter };
    this.particleMat.uniforms.uSize = { value: b.pointSize };
    this.particleMat.uniforms.uSpread = { value: b.spread };
    this.disposables.push(
      this.core,
      this.shell,
      this.eyes,
      this.ring,
      this.auraMat,
      this.particleMat,
    );

    // Draw order (all transparent, no depth writes): aura/ground, core, eyes, glass, ring, sparks.
    this.aura = new Mesh(auraGeo, this.auraMat);
    this.aura.renderOrder = 0;

    const coreMesh = new Mesh(sphere, this.core);
    coreMesh.scale.setScalar(0.88);
    coreMesh.renderOrder = 1;

    const eyeMesh = new Mesh(eyePlane, this.eyes);
    eyeMesh.position.set(0, 0.04, 0.9);
    eyeMesh.renderOrder = 2;
    this.eyesPivot.add(eyeMesh);

    const shellMesh = new Mesh(sphere, this.shell);
    shellMesh.renderOrder = 3;

    const ringMesh = new Mesh(ringGeo, this.ring);
    ringMesh.renderOrder = 4;
    this.ringPivot.add(ringMesh);

    // Satellites: per-particle seeds; positions are computed on the GPU.
    const n = b.particles + THINK_DOTS;
    const seeds = new Float32Array(n * 4);
    const kinds = new Float32Array(n);
    const positions = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const dot = i >= b.particles;
      seeds[i * 4] = this.rand();
      seeds[i * 4 + 1] = this.rand();
      seeds[i * 4 + 2] = dot ? i - b.particles : this.rand();
      seeds[i * 4 + 3] = this.rand();
      kinds[i] = dot ? 1 : 0;
    }
    const pGeo = new BufferGeometry();
    pGeo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    pGeo.setAttribute("aSeed", new Float32BufferAttribute(seeds, 4));
    pGeo.setAttribute("aKind", new Float32BufferAttribute(kinds, 1));
    this.disposables.push(pGeo);
    this.particles = new Points(pGeo, this.particleMat);
    // Positions are computed in the shader, so CPU-side bounds would be wrong.
    this.particles.frustumCulled = false;
    this.particles.renderOrder = 5;

    this.body.add(coreMesh, this.eyesPivot, shellMesh);
    this.floater.add(this.body, this.ringPivot, this.particles);

    if (b.ground) {
      const gGeo = new PlaneGeometry(3.4, 3.4);
      this.groundMat = createGroundMaterial(c);
      this.disposables.push(gGeo, this.groundMat);
      this.ground = new Mesh(gGeo, this.groundMat);
      this.ground.rotation.x = -Math.PI / 2;
      this.ground.position.y = -1.78;
      this.ground.renderOrder = 0;
      this.root.add(this.ground);
    } else {
      this.groundMat = null;
      this.ground = null;
    }
    this.root.add(this.aura, this.floater);
  }

  private applyPalette(p: RigPalette, isDark: boolean) {
    const key = `${p.accent}|${p.accent2}|${p.alert}|${p.warm}|${p.calm}|${isDark}`;
    if (key === this.lastPalette) return;
    const first = this.lastPalette === "";
    this.lastPalette = key;
    this.baseAccent.set(p.accent);
    this.baseAccent2.set(p.accent2);
    this.colors.alert.set(p.alert);
    if (!isDark) {
      // On light pages pastel accents turn to fog: deepen them into saturated "marble" tones.
      for (const col of [this.baseAccent, this.baseAccent2, this.colors.alert]) deepen(col);
    }
    this.alertDeep.set(p.alert).lerp(this.baseAccent2, 0.35);
    this.warm.set(p.warm);
    this.calm.set(p.calm);
    if (first) {
      this.colors.accent.copy(this.baseAccent);
      this.colors.accent2.copy(this.baseAccent2);
    }
  }

  private enter(mood: AvatarMood, reduced: boolean) {
    this.settleUntil = this.clock + 0.8;
    if (reduced) {
      this.unfold.v = 1;
      return;
    }
    if (mood === "greeting") {
      // Bloom-in: start from nothing and let the under-damped spring overshoot.
      this.springX = 0.001;
      this.springV = 0;
      this.unfold.v = 0;
      this.unfoldAt = this.clock + 0.25;
      this.burstTarget = 0.75;
      this.confetti = 0.25;
      this.fx.flash = 1;
    } else if (mood === "celebrating") {
      this.burstTarget = 1;
      this.confetti = 1;
      this.ringBoost = 0.45;
      this.springV += 2.4;
      this.fx.flash = 0.9;
    } else if (mood === "speaking") {
      this.springV += 0.5;
    } else if (mood === "concerned") {
      this.springV -= 0.4;
    }
  }

  /**
   * Advance one frame. Returns true while something is still visibly settling,
   * so a demand-driven (reduced motion) canvas knows to request another frame.
   */
  update(rawDt: number, input: RigInput): boolean {
    // Clamp: after a paused/offscreen period the first delta can be seconds long.
    const dt = Math.min(rawDt, 1 / 20);
    const rm = input.reducedMotion;
    this.clock += dt;
    this.applyPalette(input.palette, input.isDark);

    if (input.mood !== this.mood) {
      const initial = this.mood === null;
      this.mood = input.mood;
      if (initial) {
        // Mounting straight into a mood: start there instead of blending in from idle.
        Object.assign(this.cur, MOODS[input.mood]);
        this.settleUntil = this.clock + 0.5;
      }
      if (!initial || input.mood === "greeting") this.enter(input.mood, rm);
    }

    // 1) Blend every mood parameter. Reduced motion = short cross-fade.
    const target = MOODS[input.mood];
    const smooth = rm ? 0.12 : 0.42;
    const cur = this.cur;
    for (const k of MOOD_KEYS) {
      easing.damp(cur, k, target[k], k === "alert" ? (rm ? 0.15 : 0.7) : smooth, dt);
    }

    const motion = rm ? 0 : 1;
    const tempo = cur.tempo * motion;
    this.motionT += dt * tempo;
    const t = this.motionT;
    this.swirl += dt * cur.swirl * tempo;
    this.orbit += dt * cur.orbit * tempo;
    this.ringBoost *= Math.exp(-dt * 1.1);
    this.ringAngle = (this.ringAngle + dt * (cur.ringSpin + this.ringBoost) * tempo) % 1;
    this.voicePhase += dt * 0.85 * motion;
    this.haloPhase += dt * 1.6 * motion;
    this.thinkPhase += dt * 5.2 * motion;

    // 2) Body: spring scale (overshoot on greeting/celebrating), breathing, bob.
    const breath = Math.sin(t * 1.5) * 0.022 * cur.breathe;
    const scaleTarget = cur.scale + breath;
    if (rm) {
      this.springX = scaleTarget;
      this.springV = 0;
    } else {
      // Semi-implicit Euler in two substeps: stable at 20 fps, bouncy at 120.
      const h = dt / 2;
      for (let i = 0; i < 2; i++) {
        const acc = 150 * (scaleTarget - this.springX) - 10 * this.springV;
        this.springV += acc * h;
        this.springX += this.springV * h;
      }
    }
    const s = Math.max(this.springX, 0.001);
    const bob = Math.sin(t * 1.05) * 0.075 * cur.bob;
    this.floater.position.set(0, bob, cur.lean * 0.5);
    this.body.scale.setScalar(s);

    // 3) Gaze: pointer blended with the mood's own gaze, plus idle micro-saccades.
    if (!rm && this.clock > this.nextSaccade) {
      this.nextSaccade = this.clock + 0.9 + this.rand() * 2.2;
      this.saccade.set((this.rand() - 0.5) * 0.18, (this.rand() - 0.5) * 0.12);
    }
    const follow = rm ? 0 : cur.follow;
    const sacc = rm ? 0 : 1 - Math.min(cur.think + cur.halo, 1);
    this.lookTarget.set(
      cur.lookX * (1 - follow) + input.look.x * follow * 0.85 + this.saccade.x * sacc,
      cur.lookY * (1 - follow) + input.look.y * follow * 0.7 + this.saccade.y * sacc,
    );
    easing.damp2(this.look, this.lookTarget, rm ? 0.1 : 0.16 + (1 - cur.follow) * 0.2, dt);
    this.eyesPivot.rotation.set(-this.look.y * 0.42, this.look.x * 0.52, 0);
    this.body.rotation.set(
      -this.look.y * 0.1 + cur.lean + Math.sin(t * 0.7) * 0.03,
      this.look.x * 0.2 + Math.sin(t * 0.45) * 0.05,
      Math.sin(t * 0.6) * 0.025,
    );

    // 4) Blink at random intervals (sometimes a double blink).
    if (!rm && this.clock > this.nextBlink) {
      this.blinkStart = this.clock;
      this.nextBlink =
        this.clock + (this.rand() < 0.18 ? 0.28 : 2.2 + this.rand() * 4.2) / cur.tempo;
    }
    const bt = (this.clock - this.blinkStart) / 0.15;
    const blink = bt >= 0 && bt <= 1 ? 1 - Math.abs(bt * 2 - 1) : 0;

    // 5) Ring: unfolds on greeting, tilts open while listening, ticks flow.
    if (this.clock > this.unfoldAt) easing.damp(this.unfold, "v", 1, 0.35, dt);
    const unfold = this.unfold.v;
    this.ringPivot.rotation.set(
      cur.ringTilt * (0.35 + 0.65 * unfold) + Math.sin(t * 0.4) * 0.05 - (1 - unfold) * 0.5,
      Math.sin(t * 0.33) * 0.06,
      0.14 + Math.sin(t * 0.27) * 0.05 + (1 - unfold) * 1.2,
    );
    this.ringPivot.scale.setScalar(s * (0.55 + 0.45 * unfold));
    this.particles.scale.setScalar(s);

    // 6) One-shot effects.
    this.burstTarget *= Math.exp(-dt * 1.25);
    this.confetti *= Math.exp(-dt * 0.45);
    easing.damp(this.fx, "burst", this.burstTarget, 0.14, dt);
    this.fx.flash *= Math.exp(-dt * 2.6);
    easing.damp(this.fx, "progress", Math.min(Math.max(input.progress, 0), 1), rm ? 0.1 : 0.5, dt);
    // Theme switches snap: palette colours change instantly too, so a fade would mismatch.
    this.fx.light = input.isDark ? 0 : 1;
    const syllables = Math.max(0, Math.sin(t * 10.5)) * (0.55 + 0.45 * Math.sin(t * 2.7 + 1));
    easing.damp(this.fx, "pulse", cur.voice * (rm ? 0.25 : syllables), 0.06, dt);
    easing.damp(this.fx, "eyeOpen", cur.eyeOpen * (1 - blink * 0.94), 0.03, dt);

    // 7) Colours: accent blends toward the alert hue when concerned.
    const c = this.colors;
    c.accent.copy(this.baseAccent).lerp(c.alert, cur.alert);
    c.accent2.copy(this.baseAccent2).lerp(this.alertDeep, cur.alert);
    c.hot.copy(c.accent).lerp(WHITE, 0.55);
    c.eye.copy(c.accent).lerp(WHITE, 0.6);

    // 8) Uniforms.
    const light = this.fx.light;
    this.body.getWorldPosition(this.orbCenter);
    this.body.getWorldScale(this.tmpScale);
    const orbR = this.tmpScale.x;

    const cu = this.core.uniforms;
    setU(cu, "uTime", t);
    setU(cu, "uSwirl", this.swirl);
    setU(cu, "uPulse", this.fx.pulse);
    setU(cu, "uIntensity", cur.intensity);
    setU(cu, "uLight", light);

    setU(this.shell.uniforms, "uTime", t);
    setU(this.shell.uniforms, "uLight", light);

    const eu = this.eyes.uniforms;
    setU(eu, "uOpen", this.fx.eyeOpen);
    setU(eu, "uHappy", cur.eyeHappy);
    setU(eu, "uConcern", cur.eyeConcern);
    setU(eu, "uWide", cur.eyeWide);
    setU(eu, "uGlow", 0.8 + this.fx.pulse * 0.4);
    setU(eu, "uLight", light);

    const ru = this.ring.uniforms;
    setU(ru, "uProgress", this.fx.progress);
    setU(ru, "uSpin", this.ringAngle);
    setU(ru, "uUnfold", unfold * 1.05);
    setU(ru, "uBright", 0.85 + cur.glow * 0.2);
    setU(ru, "uOrbR", orbR);
    setU(ru, "uLight", light);

    const au = this.auraMat.uniforms;
    this.aura.position.copy(this.floater.position);
    this.aura.scale.setScalar(s);
    setU(au, "uGlow", cur.glow * (1 + this.fx.pulse * 0.25));
    setU(au, "uVoice", cur.voice);
    setU(au, "uVoicePhase", this.voicePhase);
    setU(au, "uHalo", cur.halo);
    setU(au, "uHaloPhase", this.haloPhase);
    setU(au, "uFlash", this.fx.flash);
    setU(au, "uLight", light);

    const pu = this.particleMat.uniforms;
    setU(pu, "uPhase", this.orbit);
    setU(pu, "uTime", t);
    setU(pu, "uBurst", this.fx.burst);
    setU(pu, "uConfetti", this.confetti);
    setU(pu, "uThink", cur.think);
    setU(pu, "uThinkPhase", this.thinkPhase);
    setU(pu, "uViewportH", input.viewportH);
    setU(pu, "uOrbR", orbR);
    setU(pu, "uLight", light);

    if (this.ground && this.groundMat) {
      const lift = bob + (s - 1) * 0.6;
      this.ground.scale.setScalar(Math.max(0.2, s * (1 - lift * 0.5)));
      setU(this.groundMat.uniforms, "uStrength", Math.max(0, (1 - lift * 1.4) * cur.glow * s));
      setU(this.groundMat.uniforms, "uLight", light);
    }

    return this.clock < this.settleUntil;
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}

const HSL = { h: 0, s: 0, l: 0 };
function deepen(c: Color) {
  // HSL in sRGB: "lightness 0.4" in linear space would still be a pastel on screen.
  c.getHSL(HSL, SRGBColorSpace);
  c.setHSL(HSL.h, Math.max(HSL.s, 0.7), Math.min(HSL.l, 0.42), SRGBColorSpace);
}

function setU(u: Record<string, { value: unknown }>, name: string, value: number) {
  const slot = u[name];
  if (slot) slot.value = value;
}
