/**
 * Clinic-written extras for the start screen: quick-start chips (pack ids)
 * and short FAQ answers (hours, parking, insurance…). Both arrive as embed
 * attributes, so everything here is untrusted text: validated, capped and
 * later rendered as plain text only (React text nodes, never HTML).
 * Patients never type anything; these are the clinic's own words.
 */
import { z } from "zod";
import type { Pack } from "@/core/schema";

export interface ClinicFaq {
  q: string;
  a: string;
}

export const MAX_FAQS = 8;
export const FAQ_Q_MAX = 80;
export const FAQ_A_MAX = 400;
export const MAX_QUICK_STARTS = 8;
/** Default number of quick-start chips when the clinic doesn't choose. */
export const DEFAULT_QUICK_START_COUNT = 6;
/** Raw attribute cap: 8 × (80 + 400) chars plus JSON and escaping headroom. */
const RAW_FAQS_MAX = 12_000;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// C0/C1 controls (keeping \n for answers) and bidi overrides that could make
// clinic text render misleadingly.
const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f‪-‮⁦-⁩]/g;

/** Strips control characters, trims and caps length. Newlines only when `multiline`. */
export function cleanClinicText(v: unknown, max: number, multiline = false): string | undefined {
  if (typeof v !== "string") return undefined;
  let t = v.replace(/\r\n?/g, "\n").replace(CONTROL, "");
  t = multiline ? t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n") : t.replace(/\n/g, " ");
  t = t.trim().slice(0, max).trim();
  return t || undefined;
}

const FaqItem = z.object({ q: z.string(), a: z.string() });

/** Keeps valid, non-empty Q&A pairs (cleaned and capped), at most MAX_FAQS. */
export function sanitizeFaqs(list: unknown): ClinicFaq[] {
  if (!Array.isArray(list)) return [];
  const out: ClinicFaq[] = [];
  for (const item of list) {
    if (out.length >= MAX_FAQS) break;
    const parsed = FaqItem.safeParse(item);
    if (!parsed.success) continue;
    const q = cleanClinicText(parsed.data.q, FAQ_Q_MAX);
    const a = cleanClinicText(parsed.data.a, FAQ_A_MAX, true);
    if (q && a) out.push({ q, a });
  }
  return out;
}

/** `faqs='[{"q":"…","a":"…"}]'` → FAQs. Bad JSON or nothing valid → undefined (never fatal). */
export function parseFaqs(raw: string | null | undefined): ClinicFaq[] | undefined {
  if (!raw || raw.length > RAW_FAQS_MAX) return undefined;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const faqs = sanitizeFaqs(json);
  return faqs.length > 0 ? faqs : undefined;
}

/**
 * `quick-starts="dermatology,pediatrics"` → known pack ids in that order.
 * "none" turns the chips off ([]); nothing valid → undefined (use defaults).
 */
export function parseQuickStarts(
  raw: string | null | undefined,
  known: ReadonlySet<string>,
): string[] | undefined {
  const v = raw?.trim().toLowerCase();
  if (!v) return undefined;
  if (v === "none") return [];
  const ids = [
    ...new Set(
      v
        .split(",")
        .map((s) => s.trim())
        .filter((s) => SLUG.test(s) && known.has(s)),
    ),
  ].slice(0, MAX_QUICK_STARTS);
  return ids.length > 0 ? ids : undefined;
}

/** Most-asked-about topics first; used when the clinic doesn't choose. */
const DEFAULT_ORDER = [
  "dermatology",
  "pediatrics",
  "orthopedics",
  "mental-health",
  "cardiology",
  "ophthalmology",
  "ent",
  "urgent-care",
  "gastroenterology",
  "lungs",
];

/** Short chip words (the pack titles are long for a one-tap chip). */
const CHIP_LABEL: Record<string, string> = {
  general: "Not sure",
  dermatology: "Skin",
  pediatrics: "My child",
  orthopedics: "Back & joints",
  "mental-health": "Mental health",
  cardiology: "Heart & BP",
  ophthalmology: "Eyes",
  ent: "Ear & throat",
  "urgent-care": "Urgent care",
  "er-or-urgent-care": "ER or urgent?",
  gastroenterology: "Stomach",
  lungs: "Breathing",
  neurology: "Head & nerves",
  urology: "Bladder",
  "womens-health": "Women’s health",
  "diabetes-hormones": "Diabetes",
  allergy: "Allergies",
  dental: "Teeth",
  "sleep-medicine": "Sleep",
  "weight-management": "Weight",
};

export const quickStartLabel = (p: Pack): string => CHIP_LABEL[p.id] ?? p.title;

/**
 * The quick-start packs to show: the clinic's list (only packs actually
 * offered, in its order) or a default set from the offered packs. Starting a
 * pack from a chip is the same as picking it: the engine asks the pack's
 * red-flag screen first, so no chip can skip the safety check.
 */
export function resolveQuickStarts(
  configured: readonly string[] | undefined,
  offered: { router?: Pack; packs: readonly Pack[] },
): Pack[] {
  const all = offered.router ? [offered.router, ...offered.packs] : [...offered.packs];
  const byId = new Map(all.map((p) => [p.id, p]));
  if (configured) {
    if (configured.length === 0) return [];
    const picked = [...new Set(configured)]
      .flatMap((id) => byId.get(id) ?? [])
      .slice(0, MAX_QUICK_STARTS);
    // None of the chosen packs is offered any more: fall back to the defaults.
    if (picked.length > 0) return picked;
  }
  const rank = (p: Pack) => {
    const i = DEFAULT_ORDER.indexOf(p.id);
    return i === -1 ? DEFAULT_ORDER.length : i;
  };
  // Router excluded from defaults: "Not sure? Start here" already lives in the picker.
  return [...offered.packs]
    .map((p, i) => ({ p, i }))
    .sort((x, y) => rank(x.p) - rank(y.p) || x.i - y.i)
    .slice(0, DEFAULT_QUICK_START_COUNT)
    .map(({ p }) => p);
}
