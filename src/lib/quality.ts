"use client";
/**
 * Portal-side view of the 3D quality preference. The value lives in
 * localStorage under `signpostcare:quality` (owned by src/three/useQuality.ts; a display
 * preference with no health data, which AGENTS.md rule 2 allows). This module
 * adds a hook for the *choice* ("auto" when unset) so toggles can show it.
 */
import { useSyncExternalStore } from "react";
import type { QualityLevel } from "@/three/avatar/types";
import { getQualityOverride, setQualityOverride } from "@/three/useQuality";

export type QualityPreference = QualityLevel | "auto";

// The portal is not a host page, so a window event is fine here.
const EVENT = "cc-quality-preference";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setQualityPreference(value: QualityPreference) {
  setQualityOverride(value === "auto" ? null : value);
  window.dispatchEvent(new Event(EVENT));
}

/** The person's saved choice; "auto" when nothing is saved (and on the server). */
export function useQualityPreference(): QualityPreference {
  return useSyncExternalStore(
    subscribe,
    () => getQualityOverride() ?? "auto",
    () => "auto",
  );
}

export const QUALITY_LABEL: Record<QualityPreference, string> = {
  auto: "Auto",
  high: "High",
  low: "Low",
  off: "Off (2D)",
};
