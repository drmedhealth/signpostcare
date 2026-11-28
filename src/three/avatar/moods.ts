import type { AvatarMood } from "./types";

/**
 * Continuous parameters the rig damps toward for each mood. Every mood is a
 * point in this space, so any mood can blend smoothly into any other.
 */
export interface MoodTarget {
  scale: number;
  /** Breathing amplitude multiplier. */
  breathe: number;
  /** Vertical bob amplitude multiplier. */
  bob: number;
  /** Ring tick spin (rev/s fraction). */
  ringSpin: number;
  /** Ring tilt around X (radians); closer to 0 faces the viewer. */
  ringTilt: number;
  /** Core swirl speed. */
  swirl: number;
  /** Satellite orbit speed. */
  orbit: number;
  /** Speaking pulse (core + voice ripple). */
  voice: number;
  /** Calm concern halo. */
  halo: number;
  /** 0 = accent hue, 1 = alert hue. */
  alert: number;
  eyeOpen: number;
  eyeHappy: number;
  eyeConcern: number;
  eyeWide: number;
  /** How much the eyes follow the pointer (vs. the mood's own gaze). */
  follow: number;
  lookX: number;
  lookY: number;
  /** Lean toward the content (forward tilt). */
  lean: number;
  /** Thinking "orbit dots" loop. */
  think: number;
  glow: number;
  intensity: number;
  /** Global animation speed multiplier (concerned moves slower). */
  tempo: number;
}

const IDLE: MoodTarget = {
  scale: 1,
  breathe: 1,
  bob: 1,
  ringSpin: 0.022,
  ringTilt: -0.98,
  swirl: 0.35,
  orbit: 0.5,
  voice: 0,
  halo: 0,
  alert: 0,
  eyeOpen: 1,
  eyeHappy: 0,
  eyeConcern: 0,
  eyeWide: 1,
  follow: 1,
  lookX: 0,
  lookY: 0,
  lean: 0,
  think: 0,
  glow: 0.75,
  intensity: 1,
  tempo: 1,
};

export const MOODS: Record<AvatarMood, MoodTarget> = {
  idle: IDLE,
  greeting: { ...IDLE, eyeHappy: 0.25, glow: 0.95, intensity: 1.08 },
  listening: {
    ...IDLE,
    scale: 1.04,
    breathe: 0.55,
    bob: 0.45,
    ringSpin: 0.006,
    ringTilt: -0.62,
    swirl: 0.25,
    orbit: 0.3,
    eyeWide: 1.17,
    follow: 0.55,
    lean: 0.16,
    glow: 0.85,
  },
  thinking: {
    ...IDLE,
    ringSpin: 0.05,
    swirl: 1.5,
    orbit: 1.9,
    eyeOpen: 0.82,
    follow: 0.12,
    lookX: -0.6,
    lookY: 0.65,
    think: 1,
    intensity: 1.1,
    glow: 0.85,
  },
  speaking: {
    ...IDLE,
    ringSpin: 0.03,
    swirl: 0.65,
    orbit: 0.7,
    voice: 1,
    intensity: 1.12,
    glow: 0.95,
  },
  concerned: {
    ...IDLE,
    breathe: 0.7,
    bob: 0.4,
    ringSpin: 0.008,
    ringTilt: -0.85,
    swirl: 0.2,
    orbit: 0.22,
    halo: 1,
    alert: 1,
    eyeOpen: 0.86,
    eyeConcern: 1,
    eyeWide: 0.96,
    follow: 0.35,
    lookY: -0.12,
    glow: 0.8,
    tempo: 0.55,
  },
  celebrating: {
    ...IDLE,
    scale: 1.05,
    ringSpin: 0.06,
    ringTilt: -0.9,
    swirl: 0.85,
    orbit: 1.25,
    eyeHappy: 1,
    glow: 1.15,
    intensity: 1.18,
  },
};

export const MOOD_KEYS = Object.keys(IDLE) as (keyof MoodTarget)[];
