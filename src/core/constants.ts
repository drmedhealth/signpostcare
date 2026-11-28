/**
 * Plain runtime constants shared by the schema, the engine and the UI.
 * Kept free of zod so the bot/widget runtime never pulls the schema library
 * into its initial bundle (packs are validated in tests and CI, not in the
 * browser). `schema.ts` re-exports everything here.
 */

export const SPECIALTY_IDS = [
  "primary-care",
  "dermatology",
  "weight-management",
  "orthopedics",
  "cardiology",
  "gastroenterology",
  "neurology",
  "ent",
  "ophthalmology",
  "dental",
  "urology",
  "obgyn",
  "mental-health",
  "pediatrics",
  "pulmonology",
  "endocrinology",
  "allergy",
  "sleep-medicine",
  "urgent-care",
  "emergency",
] as const;
export type SpecialtyId = (typeof SPECIALTY_IDS)[number];

/**
 * Urgency, most to least urgent. `emergency` is only ever produced by a
 * red flag (hard stop), never by scoring.
 */
export const URGENCY_LEVELS = ["emergency", "same-day", "within-days", "routine"] as const;
export type Urgency = (typeof URGENCY_LEVELS)[number];

/** Lower index = more urgent. */
export const urgencyRank = (u: Urgency): number => URGENCY_LEVELS.indexOf(u);
/** Returns the more urgent of two levels. */
export const moreUrgent = (a: Urgency, b: Urgency): Urgency =>
  urgencyRank(a) <= urgencyRank(b) ? a : b;

export const DEMOGRAPHIC_FIELDS = ["age", "sex", "height", "weight"] as const;
export type DemographicField = (typeof DEMOGRAPHIC_FIELDS)[number];

export const SEX_AT_BIRTH = ["female", "male", "undisclosed"] as const;
export type SexAtBirth = (typeof SEX_AT_BIRTH)[number];
export const isSexAtBirth = (v: unknown): v is SexAtBirth =>
  typeof v === "string" && (SEX_AT_BIRTH as readonly string[]).includes(v);

/** Ages above 89 are stored as 90 (HIPAA Safe Harbor: "90 or older"). */
export const AGE_CAP = 90;

/** UI / AI languages. */
export const LOCALES = ["en", "es", "hi", "fr", "de", "pt", "ar", "zh"] as const;
export type Locale = (typeof LOCALES)[number];
