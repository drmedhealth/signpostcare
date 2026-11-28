/**
 * Display preferences (theme, text size, 3D on/off). These hold no health
 * data, so they may persist in localStorage (AGENTS.md rule 2 allows it).
 * Answers never go through here.
 */
import { create } from "zustand";

export type ThemePref = "auto" | "light" | "dark";
export type TextSize = "normal" | "large";

export interface Prefs {
  /** null = use the config's theme. */
  theme: ThemePref | null;
  textSize: TextSize;
  /** null = use the config's quality; false = force the 2D avatar. */
  threeD: boolean | null;
}

const KEY = "signpostcare:prefs:v1";

function load(): Prefs {
  const fallback: Prefs = { theme: null, textSize: "normal", threeD: null };
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<Record<keyof Prefs, unknown>>;
    return {
      theme: p.theme === "auto" || p.theme === "light" || p.theme === "dark" ? p.theme : null,
      textSize: p.textSize === "large" ? "large" : "normal",
      threeD: typeof p.threeD === "boolean" ? p.threeD : null,
    };
  } catch {
    return fallback;
  }
}

interface PrefsStore extends Prefs {
  set: (patch: Partial<Prefs>) => void;
}

export const usePrefs = create<PrefsStore>((set, get) => ({
  ...load(),
  set: (patch) => {
    set(patch);
    try {
      const { theme, textSize, threeD } = get();
      localStorage.setItem(KEY, JSON.stringify({ theme, textSize, threeD }));
    } catch {
      // Storage blocked (private mode, sandboxed iframe): prefs stay in memory.
    }
  },
}));
