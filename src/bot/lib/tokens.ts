/**
 * Design tokens mirrored from src/app/globals.css (the source of truth).
 *
 * Why a copy: the bot must look identical inside the portal and inside the
 * widget's Shadow DOM, where page CSS (and `:root`) never applies, and it must
 * honour its own `theme` even when the surrounding page uses the other one.
 * So the bot root sets these as inline custom properties. tokens.test.ts
 * fails if this file drifts from globals.css.
 */
export const TOKEN_NAMES = [
  "bg",
  "surface",
  "surface-solid",
  "surface-2",
  "line",
  "line-strong",
  "fg",
  "muted",
  "accent",
  "accent-hover",
  "accent-fg",
  "accent-soft",
  "accent-2",
  "blue",
  "blue-text",
  "blue-soft",
  "pink",
  "pink-text",
  "pink-soft",
  "emergency",
  "emergency-soft",
  "sameday",
  "sameday-soft",
  "days",
  "days-soft",
  "routine",
  "routine-soft",
  "ring",
  "overlay",
  "shadow",
  "glow",
] as const;
export type TokenName = (typeof TOKEN_NAMES)[number];
export type TokenSet = Record<TokenName, string>;

export const LIGHT_TOKENS: TokenSet = {
  bg: "#faf7ef",
  surface: "#ffffff",
  "surface-solid": "#ffffff",
  "surface-2": "#f1ecdf",
  line: "#e3dccb",
  "line-strong": "#c9c0aa",
  fg: "#0a0a0a",
  muted: "#57534b",
  accent: "#ffd60a",
  "accent-hover": "#f5b700",
  "accent-fg": "#0a0a0a",
  "accent-soft": "rgb(255 214 10 / 0.2)",
  "accent-2": "#7a5f00",
  blue: "#5cb8ff",
  "blue-text": "#0b5fa8",
  "blue-soft": "rgb(92 184 255 / 0.18)",
  pink: "#ff85bd",
  "pink-text": "#b0206a",
  "pink-soft": "rgb(255 133 189 / 0.18)",
  emergency: "#b3160c",
  "emergency-soft": "rgb(179 22 12 / 0.09)",
  sameday: "#8f4506",
  "sameday-soft": "rgb(143 69 6 / 0.1)",
  days: "#1d5fb8",
  "days-soft": "rgb(29 95 184 / 0.1)",
  routine: "#137236",
  "routine-soft": "rgb(19 114 54 / 0.1)",
  ring: "#0a0a0a",
  overlay: "rgb(10 10 10 / 0.5)",
  shadow: "4px 4px 0 #0a0a0a",
  glow: "6px 6px 0 #ffd60a",
};

export const DARK_TOKENS: TokenSet = {
  bg: "#0a0a0a",
  surface: "#141414",
  "surface-solid": "#141414",
  "surface-2": "#1e1e1e",
  line: "#2a2a2a",
  "line-strong": "#3a3a3a",
  fg: "#f6f2e7",
  muted: "#aaa69a",
  accent: "#ffd60a",
  "accent-hover": "#ffe04d",
  "accent-fg": "#0a0a0a",
  "accent-soft": "rgb(255 214 10 / 0.14)",
  "accent-2": "#ffd60a",
  blue: "#5cb8ff",
  "blue-text": "#8ccdff",
  "blue-soft": "rgb(92 184 255 / 0.14)",
  pink: "#ff85bd",
  "pink-text": "#ffa3cf",
  "pink-soft": "rgb(255 133 189 / 0.14)",
  emergency: "#ff6b5e",
  "emergency-soft": "rgb(255 107 94 / 0.14)",
  sameday: "#fbbf24",
  "sameday-soft": "rgb(251 191 36 / 0.13)",
  days: "#7cb4ff",
  "days-soft": "rgb(124 180 255 / 0.13)",
  routine: "#4ade80",
  "routine-soft": "rgb(74 222 128 / 0.12)",
  ring: "#ffd60a",
  overlay: "rgb(0 0 0 / 0.7)",
  shadow: "4px 4px 0 #f6f2e7",
  glow: "6px 6px 0 #ffd60a",
};

/** CSS declarations ("--bg: #...;") for a token set, e.g. for `:host`. */
export function tokensToCss(set: TokenSet): string {
  return TOKEN_NAMES.map((n) => `--${n}: ${set[n]};`).join(" ");
}

/** Inline-style object with custom properties for a token set. */
export function tokensToStyle(set: TokenSet): Record<string, string> {
  const out: Record<string, string> = {};
  for (const n of TOKEN_NAMES) out[`--${n}`] = set[n];
  return out;
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isHexColor(v: unknown): v is string {
  return typeof v === "string" && HEX.test(v);
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.slice(1);
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Token overrides for a clinic brand colour. Only chrome tokens change;
 * severity colours never do, so urgency always reads the same.
 */
export function brandOverrides(hex: string): Partial<TokenSet> {
  if (!isHexColor(hex)) return {};
  const rgb = hexToRgb(hex);
  const [r, g, b] = rgb;
  const fg = luminance(rgb) > 0.35 ? "#03121a" : "#ffffff";
  return {
    accent: hex,
    "accent-hover": `color-mix(in srgb, ${hex} 82%, ${fg === "#ffffff" ? "#000" : "#fff"})`,
    "accent-fg": fg,
    "accent-soft": `rgb(${r} ${g} ${b} / 0.12)`,
    ring: hex,
  };
}
