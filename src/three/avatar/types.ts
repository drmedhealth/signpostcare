/**
 * Contract for the 3D companion ("Compass"). The bot UI drives the avatar
 * only through these props; the avatar never reads engine state directly.
 */

export type AvatarMood =
  /** Default breathing/floating loop. */
  | "idle"
  /** Plays once when the bot opens: waves / blooms into view. */
  | "greeting"
  /** The person is choosing an answer: attentive, leans toward the panel. */
  | "listening"
  /** Brief pause between steps (or while the relay is working). */
  | "thinking"
  /** A new question/message is appearing. */
  | "speaking"
  /** A red flag fired: calm but serious; colour shifts to the alert hue. */
  | "concerned"
  /** Outcome reached: gentle positive burst. */
  | "celebrating";

export type QualityLevel = "high" | "low" | "off";

export interface CompanionAvatarProps {
  mood: AvatarMood;
  /** Hex colour of the current pack (specialty tint). */
  accent?: string;
  /** "off" renders the 2D fallback instead of WebGL. */
  quality?: QualityLevel;
  /** When true: no idle motion, transitions are instant cross-fades. */
  reducedMotion?: boolean;
  /** 0..1 progress through the flow; can drive a progress halo. */
  progress?: number;
  /** Visual size preset. "hero" for landing pages, "panel" for the bot header, "launcher" for the floating bubble. */
  size?: "hero" | "panel" | "launcher";
  className?: string;
  /** Accessible name; the canvas is decorative unless this is given. */
  label?: string;
}
