/**
 * "What to bring" checklist for the outcome card. Static, practical items
 * only: paperwork and things to show, never advice, treatment or dosing.
 * Order: the pack outcome's own `prepare` items (clinician-authored, most
 * specific), then per-specialty extras, then the generic list.
 */
import type { SpecialtyId } from "@/core/schema";

export const GENERIC_BRING: readonly string[] = [
  "Photo ID",
  "Insurance card, if you have one",
  "A list of the medicines, vitamins and supplements you take",
  "Any recent test results, scans or clinic letters",
  "The questions you want to ask",
];

export const SPECIALTY_BRING: Partial<Record<SpecialtyId, readonly string[]>> = {
  dermatology: ["Photos on your phone of how the skin change looked over time"],
  ophthalmology: ["Your glasses or contact lenses", "Sunglasses, in case your eyes are dilated"],
  dental: ["Your dental insurance card, if it is separate"],
  orthopedics: ["Any X-ray or scan reports for this area", "Clothing that lets the area be seen"],
  cardiology: ["Any home blood pressure or heart-rate readings"],
  endocrinology: ["Any home glucose readings, or your meter"],
  "weight-management": ["Any recent weight records or blood test results"],
  "sleep-medicine": ["A sleep diary, if you keep one"],
  pediatrics: ["The child's vaccination record", "Any earlier growth or health records"],
  obgyn: ["The date your last period started, if it applies"],
  allergy: ["Notes on past reactions and what seemed to set them off"],
  ent: ["Any earlier hearing test results"],
  pulmonology: ["Any inhalers you use, to show the clinician"],
  neurology: ["Notes on when the symptoms happen and how long they last"],
  gastroenterology: ["Notes on foods or times that seem linked to symptoms"],
};

/** Merged, de-duplicated (case-insensitive) checklist, capped for a compact card. */
export function whatToBring(
  specialty: SpecialtyId,
  prepare: readonly string[] = [],
  max = 10,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...prepare, ...(SPECIALTY_BRING[specialty] ?? []), ...GENERIC_BRING]) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
    if (out.length >= max) break;
  }
  return out;
}
