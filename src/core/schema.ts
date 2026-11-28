/**
 * SignpostCare pack format.
 *
 * A *pack* is one specialty bot: an ordered list of multiple-choice questions,
 * red-flag rules that can stop the flow, and the navigation outcomes it can
 * reach (specialty + urgency, never a diagnosis). Packs are plain data so
 * clinicians can review them and the community can contribute them by PR.
 *
 * Design rules that the schema enforces or the engine relies on:
 * - No free text anywhere. Every answer is an option id.
 * - Demographics are limited to age, sex at birth, height and weight, and a
 *   pack only asks for the ones it lists in `demographics`.
 * - Outcomes describe *where to go and how soon*. They must never name a
 *   condition the patient "has".
 */
import { z } from "zod";
import {
  AGE_CAP,
  DEMOGRAPHIC_FIELDS,
  type SexAtBirth,
  SEX_AT_BIRTH,
  SPECIALTY_IDS,
  URGENCY_LEVELS,
} from "./constants";

export * from "./constants";

// ---------------------------------------------------------------------------
// Identifiers
// ---------------------------------------------------------------------------

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase kebab-case (a-z, 0-9, -).");

export const SpecialtyIdSchema = z.enum(SPECIALTY_IDS);

export const UrgencySchema = z.enum(URGENCY_LEVELS);

// ---------------------------------------------------------------------------
// Demographics (the only non-MCQ-option data we ever hold, still picked from
// selects, never typed free text)
// ---------------------------------------------------------------------------

export const DemographicFieldSchema = z.enum(DEMOGRAPHIC_FIELDS);

export const SexAtBirthSchema = z.enum(SEX_AT_BIRTH);

export const DemographicsSchema = z.object({
  /** Whole years, 0..90 where 90 means "90 or older". */
  age: z.number().int().min(0).max(AGE_CAP).optional(),
  sex: SexAtBirthSchema.optional(),
  heightCm: z.number().min(40).max(250).optional(),
  weightKg: z.number().min(2).max(350).optional(),
});
export type Demographics = z.infer<typeof DemographicsSchema>;

// ---------------------------------------------------------------------------
// Conditions: a tiny JSON logic used by showIf, red flags and routing rules
// ---------------------------------------------------------------------------

export type Condition =
  /** Question `q` was answered with option `is`. */
  | { q: string; is: string }
  /** Question `q` was answered with at least one of `any`. */
  | { q: string; any: string[] }
  /** Question `q` was answered with every one of `all`. */
  | { q: string; all: string[] }
  /** Question `q` has been answered at all. */
  | { answered: string }
  /** Age in years, inclusive min, exclusive max. Unknown age never matches. */
  | { age: { gte?: number; lt?: number } }
  | { sex: SexAtBirth }
  /** BMI computed from height/weight. Unknown never matches. */
  | { bmi: { gte?: number; lt?: number } }
  | { allOf: Condition[] }
  | { anyOf: Condition[] }
  | { not: Condition };

const range = z
  .object({ gte: z.number().optional(), lt: z.number().optional() })
  .refine((r) => r.gte !== undefined || r.lt !== undefined, "Give gte and/or lt.");

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.object({ q: slug, is: slug }).strict(),
    z.object({ q: slug, any: z.array(slug).min(1) }).strict(),
    z.object({ q: slug, all: z.array(slug).min(1) }).strict(),
    z.object({ answered: slug }).strict(),
    z.object({ age: range }).strict(),
    z.object({ sex: SexAtBirthSchema }).strict(),
    z.object({ bmi: range }).strict(),
    z.object({ allOf: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ anyOf: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ not: ConditionSchema }).strict(),
  ]),
);

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

export const OptionSchema = z
  .object({
    id: slug,
    label: z.string().min(1).max(120),
    /** Short helper text under the label. */
    hint: z.string().max(160).optional(),
    /** Selecting this clears every other option ("None of these"). Multi only. */
    exclusive: z.boolean().optional(),
    /** Points added to outcomes when chosen: { outcomeId: points }. */
    score: z.record(slug, z.number()).optional(),
    /** Optional lucide icon name for richer option chips. */
    icon: z.string().optional(),
  })
  .strict();
export type Option = z.infer<typeof OptionSchema>;

export const QuestionSchema = z
  .object({
    id: slug,
    /** Phrased to the person answering, e.g. "Where is the rash?" */
    prompt: z.string().min(1).max(200),
    help: z.string().max(280).optional(),
    kind: z.enum(["single", "multi"]),
    options: z.array(OptionSchema).min(2).max(14),
    /** Only asked when this holds. Omitted = always asked. */
    showIf: ConditionSchema.optional(),
    /** Optional visual: "body-map" lets the UI render a 3D/2D body picker. */
    display: z.enum(["chips", "cards", "body-map", "scale"]).optional(),
  })
  .strict();
export type Question = z.infer<typeof QuestionSchema>;

// ---------------------------------------------------------------------------
// Red flags
// ---------------------------------------------------------------------------

export const RedFlagActionSchema = z.enum([
  "call-911", // US emergency services
  "call-988", // US Suicide & Crisis Lifeline
  "poison-control", // 1-800-222-1222
  "go-to-er", // go to the nearest emergency department now
  "urgent-care-today", // be seen today
]);
export type RedFlagAction = z.infer<typeof RedFlagActionSchema>;

export const RedFlagSchema = z
  .object({
    id: slug,
    when: ConditionSchema,
    /**
     * `emergency` stops the flow immediately (hard stop, cannot be dismissed
     * into continuing). `urgent` raises the final urgency floor to same-day
     * and lets the flow continue.
     */
    level: z.enum(["emergency", "urgent"]),
    action: RedFlagActionSchema,
    /** Short, calm, plain-language headline shown to the person. */
    title: z.string().min(1).max(120),
    message: z.string().min(1).max(400),
    /** Shown to clinicians in the summary, e.g. "Sudden severe headache". */
    clinicalLabel: z.string().min(1).max(120),
  })
  .strict();
export type RedFlag = z.infer<typeof RedFlagSchema>;

// ---------------------------------------------------------------------------
// Outcomes and routing
// ---------------------------------------------------------------------------

export const OutcomeSchema = z
  .object({
    id: slug,
    specialty: SpecialtyIdSchema,
    /** Default urgency; red flags and routing rules may raise it. */
    urgency: UrgencySchema.exclude(["emergency"]),
    /** e.g. "See a dermatology clinician" (navigation, not diagnosis). */
    title: z.string().min(1).max(120),
    /** Why this is the right place to go. Must not name a diagnosis. */
    explanation: z.string().min(1).max(600),
    /** Things to bring or note before the visit. */
    prepare: z.array(z.string().max(200)).max(8).optional(),
    /** Offer to continue in another, more specific pack. */
    continueWith: slug.optional(),
  })
  .strict();
export type Outcome = z.infer<typeof OutcomeSchema>;

export const RoutingRuleSchema = z
  .object({
    when: ConditionSchema,
    /** Force this outcome when the rule matches (first matching rule wins). */
    outcome: slug.optional(),
    /** Raise urgency to at least this level when the rule matches. */
    urgencyAtLeast: UrgencySchema.exclude(["emergency"]).optional(),
    /** Shown in the clinician summary rationale. */
    reason: z.string().max(200),
  })
  .strict()
  .refine((r) => r.outcome || r.urgencyAtLeast, "A rule needs outcome or urgencyAtLeast.");
export type RoutingRule = z.infer<typeof RoutingRuleSchema>;

// ---------------------------------------------------------------------------
// Pack
// ---------------------------------------------------------------------------

export const PackSchema = z
  .object({
    /** Bump `schema` only on breaking format changes. */
    schema: z.literal(1),
    id: slug,
    /** Semver of the clinical content. Shown in every clinician summary. */
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    title: z.string().min(1).max(60),
    specialty: SpecialtyIdSchema,
    tagline: z.string().max(140),
    /** Who answers: the patient, or a parent/caregiver about a child. */
    audience: z.enum(["adult", "caregiver-of-child", "any"]),
    /** Lucide icon name. */
    icon: z.string(),
    /** Hex accent used by the avatar and UI for this pack. */
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    /** Only these demographics are asked, in this order, before questions. */
    demographics: z.array(DemographicFieldSchema).max(4),
    /** Shown in the UI and summary. */
    review: z
      .object({
        /**
         * draft: work in progress. released: complete, guideline-sourced and
         * TriageBench-tested, ready for clinics to deploy (each clinic still
         * reviews before going live). clinician-reviewed: a named clinician
         * signed off this exact version.
         */
        status: z.enum(["draft", "released", "clinician-reviewed"]),
        reviewers: z.array(z.object({ name: z.string(), credentials: z.string() }).strict()),
        reviewedOn: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional(),
        sources: z.array(z.object({ title: z.string(), url: z.url().optional() }).strict()).min(1),
      })
      .strict(),
    /** Asked in order; each may be skipped by its showIf. */
    questions: z.array(QuestionSchema).min(1).max(40),
    /** Checked after every answer, in order. First emergency match stops. */
    redFlags: z.array(RedFlagSchema),
    outcomes: z.array(OutcomeSchema).min(1),
    /** Applied in order after scoring. */
    routing: z.array(RoutingRuleSchema),
    /** Used when no score is positive and no rule forces an outcome. */
    fallbackOutcome: slug,
  })
  .strict();
export type Pack = z.infer<typeof PackSchema>;
