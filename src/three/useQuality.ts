"use client";

import { useSyncExternalStore } from "react";
import { supportsWebGL2 } from "./lib/webgl";
import type { QualityLevel } from "./avatar/types";

/** localStorage key for the person's manual 3D quality choice (holds no health data). */
export const QUALITY_STORAGE_KEY = "signpostcare:quality";

const listeners = new Set<() => void>();

function isQuality(value: unknown): value is QualityLevel {
  return value === "high" || value === "low" || value === "off";
}

function readOverride(): QualityLevel | null {
  try {
    const raw = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    return isQuality(raw) ? raw : null;
  } catch {
    // Storage can throw in sandboxed iframes / privacy modes: treat as unset.
    return null;
  }
}

/**
 * Save (or clear with `null`) the manual quality override used by `"auto"`.
 * Subscribers are notified in-module rather than through a DOM event, so
 * nothing is ever dispatched onto the host page.
 */
export function setQualityOverride(value: QualityLevel | null): void {
  try {
    if (value === null) window.localStorage.removeItem(QUALITY_STORAGE_KEY);
    else window.localStorage.setItem(QUALITY_STORAGE_KEY, value);
  } catch {
    // Ignore: the choice just will not persist.
  }
  listeners.forEach((l) => l());
}

export function getQualityOverride(): QualityLevel | null {
  return typeof window === "undefined" ? null : readOverride();
}

/** Device heuristic for "auto" with no override. */
function autoQuality(): QualityLevel {
  if (!supportsWebGL2()) return "off";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return "low";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory;
  const cores = nav.hardwareConcurrency;
  if ((memory !== undefined && memory < 4) || (cores !== undefined && cores > 0 && cores < 4)) {
    return "low";
  }
  // Small touch devices: keep the battery cool even when they report decent specs.
  if (window.matchMedia?.("(pointer: coarse)").matches && window.innerWidth < 700) return "low";
  return "high";
}

function resolve(pref: QualityLevel | "auto"): QualityLevel {
  if (pref === "off") return "off";
  if (pref !== "auto") return supportsWebGL2() ? pref : "off";
  const override = readOverride();
  if (override) return override === "off" || supportsWebGL2() ? override : "off";
  return autoQuality();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === QUALITY_STORAGE_KEY) onChange();
  };
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  window.addEventListener("storage", onStorage);
  mq?.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
    mq?.removeEventListener("change", onChange);
  };
}

/**
 * Effective 3D quality for a preference. `"auto"` probes WebGL2, reduced
 * motion and device class, and honours a saved override (`signpostcare:quality`).
 * On the server (and during hydration) it reports `"off"`, so the static
 * 2D fallback is what ships in HTML and the canvas mounts after hydration.
 */
export function useQuality(pref: QualityLevel | "auto"): QualityLevel {
  return useSyncExternalStore(
    subscribe,
    () => resolve(pref),
    () => "off",
  );
}
