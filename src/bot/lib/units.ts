/** Unit helpers for the demographic pickers. Values are stored metric. */
import { AGE_CAP } from "@/core/constants";

export type UnitSystem = "imperial" | "metric";

/** Locales that conventionally use pounds and feet/inches. */
const IMPERIAL = new Set(["en-us", "en-lr", "my-mm", "en-as", "en-gu", "en-pr", "en-um", "en-vi"]);

export function defaultUnitSystem(language?: string): UnitSystem {
  const lang = (language ?? (typeof navigator !== "undefined" ? navigator.language : "en-US"))
    .toLowerCase()
    .replace("_", "-");
  return IMPERIAL.has(lang) ? "imperial" : "metric";
}

export const CM_PER_IN = 2.54;
export const KG_PER_LB = 0.45359237;

export const HEIGHT_CM = { min: 40, max: 250 } as const;
export const WEIGHT_KG = { min: 2, max: 350 } as const;
/** Imperial ranges kept inside the metric schema bounds. */
export const HEIGHT_IN = { min: 16, max: 98 } as const;
export const WEIGHT_LB = { min: 5, max: 771 } as const;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const inToCm = (inches: number) =>
  clamp(Math.round(inches * CM_PER_IN * 10) / 10, HEIGHT_CM.min, HEIGHT_CM.max);
export const cmToIn = (cm: number) => Math.round(cm / CM_PER_IN);
export const lbToKg = (lb: number) =>
  clamp(Math.round(lb * KG_PER_LB * 10) / 10, WEIGHT_KG.min, WEIGHT_KG.max);
export const kgToLb = (kg: number) => Math.round(kg / KG_PER_LB);

export function formatFeetInches(inches: number): string {
  const ft = Math.floor(inches / 12);
  const rest = inches % 12;
  return `${ft}′ ${rest}″`;
}

export function formatAge(age: number): string {
  if (age >= AGE_CAP) return "90 or older";
  if (age === 0) return "Under 1 year";
  return age === 1 ? "1 year" : `${age} years`;
}

export function formatHeight(cm: number, system: UnitSystem): string {
  return system === "imperial" ? formatFeetInches(cmToIn(cm)) : `${Math.round(cm)} cm`;
}

export function formatWeight(kg: number, system: UnitSystem): string {
  return system === "imperial" ? `${kgToLb(kg)} lb` : `${Math.round(kg)} kg`;
}

export function bmi(heightCm?: number, weightKg?: number): number | undefined {
  if (!heightCm || !weightKg) return undefined;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}
