/**
 * Relay protocol, shared by the browser client (src/core/ai/client.ts) and
 * the relay (relay/src/index.ts).
 *
 * The relay is NOT an open LLM proxy. The browser sends one of a few typed
 * tasks with structured, de-identified data; the relay owns the prompts,
 * calls the clinic's own provider key, validates the model output and
 * returns JSON. It keeps no logs and never forwards the person's IP.
 *
 * Everything sent here is option labels, pack ids and banded demographics.
 * No free text exists in the product, so no identifiers can reach the model.
 */
import { z } from "zod";
import { LOCALES, type Locale } from "../constants";

export const PROTOCOL_VERSION = 1;

export { LOCALES, type Locale };
export const LocaleSchema = z.enum(LOCALES);

const label = z.string().max(200);

/** Banded demographics only: exact values never leave the browser. */
export const BandedDemographicsSchema = z
  .object({
    ageBand: z
      .enum(["0-1", "1-4", "5-12", "13-17", "18-29", "30-44", "45-64", "65-89", "90+"])
      .optional(),
    sex: z.enum(["female", "male", "undisclosed"]).optional(),
    bmiBand: z.enum(["<18.5", "18.5-24.9", "25-29.9", "30-34.9", "35-39.9", "40+"]).optional(),
  })
  .strict();
export type BandedDemographics = z.infer<typeof BandedDemographicsSchema>;

const AnsweredSchema = z
  .array(z.object({ prompt: label, answers: z.array(label).max(14) }).strict())
  .max(40);

export const RelayRequestSchema = z.discriminatedUnion("task", [
  /** Translate/rephrase one question and its options. Ids are preserved. */
  z
    .object({
      v: z.literal(PROTOCOL_VERSION),
      task: z.literal("localize-question"),
      locale: LocaleSchema,
      question: z
        .object({
          prompt: label,
          help: label.optional(),
          options: z
            .array(z.object({ id: z.string().max(64), label, hint: label.optional() }).strict())
            .max(14),
        })
        .strict(),
    })
    .strict(),
  /** Friendly explanation + "questions to ask" for the navigation result. */
  z
    .object({
      v: z.literal(PROTOCOL_VERSION),
      task: z.literal("explain-outcome"),
      locale: LocaleSchema,
      packTitle: label,
      outcome: z
        .object({ title: label, explanation: z.string().max(600), urgency: z.string().max(20) })
        .strict(),
      demographics: BandedDemographicsSchema,
      answered: AnsweredSchema,
    })
    .strict(),
  /** Short HPI-style narrative for the clinician summary (English). */
  z
    .object({
      v: z.literal(PROTOCOL_VERSION),
      task: z.literal("clinician-narrative"),
      packTitle: label,
      demographics: BandedDemographicsSchema,
      answered: AnsweredSchema,
      redFlagsPositive: z.array(label).max(20),
      redFlagsScreenedNegative: z.array(label).max(40),
      suggestion: z.object({ specialty: label, urgency: label }).strict(),
    })
    .strict(),
]);
export type RelayRequest = z.infer<typeof RelayRequestSchema>;
export type RelayTask = RelayRequest["task"];

export const RelayResponseSchemas = {
  "localize-question": z
    .object({
      prompt: z.string().max(300),
      help: z.string().max(400).optional(),
      options: z.array(
        z.object({
          id: z.string(),
          label: z.string().max(200),
          hint: z.string().max(240).optional(),
        }),
      ),
    })
    .strict(),
  "explain-outcome": z
    .object({
      explanation: z.string().max(1200),
      questionsToAsk: z.array(z.string().max(200)).max(6),
    })
    .strict(),
  "clinician-narrative": z.object({ narrative: z.string().max(1500) }).strict(),
} as const satisfies Record<RelayTask, z.ZodType>;

export type RelayResponse<T extends RelayTask> = z.infer<(typeof RelayResponseSchemas)[T]>;

export const RelayErrorSchema = z.object({
  error: z.enum([
    "bad_request",
    "forbidden_origin",
    "rate_limited",
    "upstream_error",
    "invalid_output",
    "disabled",
  ]),
  message: z.string(),
});
export type RelayError = z.infer<typeof RelayErrorSchema>;
