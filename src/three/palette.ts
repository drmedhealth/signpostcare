/**
 * 3D palette, matched to the "Paper & Ink" tokens in src/app/globals.css:
 * the companion is a warm yellow orb (the accent) with an amber depth,
 * set on paper (light) or ink (dark), with pink cheeks and blue/pink sparkles
 * from the brand companions. Severity hues mirror the tokens too.
 */
export const PALETTE = {
  dark: {
    bg: "#0a0a0a",
    core: "#ffd60a",
    core2: "#f59e0b",
    rim: "#fff3b0",
    alert: "#ff6b5e",
    warm: "#fbbf24",
    calm: "#4ade80",
    /** Brand companions (cheeks, sparkles); never used for severity. */
    pink: "#ff85bd",
    blue: "#5cb8ff",
    /** Eyes/face on a light orb. */
    ink: "#0a0a0a",
  },
  light: {
    bg: "#faf7ef",
    core: "#ffd60a",
    core2: "#e09a00",
    rim: "#7a5f00",
    alert: "#b3160c",
    warm: "#8f4506",
    calm: "#137236",
    pink: "#ff85bd",
    blue: "#5cb8ff",
    ink: "#0a0a0a",
  },
} as const;
