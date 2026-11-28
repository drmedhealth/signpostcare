/**
 * Read-only views over the bundled packs for the portal (catalog cards,
 * facts panels, command palette). Pure functions over plain pack data.
 */
import { PACKS, ROUTER_PACK_ID } from "@/core/packs";
import type { Pack, SpecialtyId } from "@/core/schema";
import { SPECIALTIES, type SpecialtyMeta } from "@/core/specialties";

export type Audience = Pack["audience"];
export type ReviewStatus = Pack["review"]["status"];

export const AUDIENCE_LABEL: Record<Audience, string> = {
  adult: "Adults",
  "caregiver-of-child": "Parents & caregivers",
  any: "Anyone",
};

export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  draft: "Draft: work in progress",
  released: "Ready to use",
  "clinician-reviewed": "Clinician reviewed",
};

/** One plain sentence per status, shown next to the badge and on the safety page. */
export const REVIEW_MEANING: Record<ReviewStatus, string> = {
  draft: "Community work in progress. Not ready for a clinic website yet.",
  released:
    "Complete, built from the published guidelines listed with it, and tested against TriageBench. Ready to deploy; each clinic reviews the questions before going live.",
  "clinician-reviewed": "A named clinician signed off on this exact version.",
};

/** Badge tone per status: released is deliberately quiet, review is green, draft is amber. */
export const REVIEW_TONE = {
  draft: "draft",
  released: "neutral",
  "clinician-reviewed": "reviewed",
} as const satisfies Record<ReviewStatus, string>;

export const DEMOGRAPHIC_LABEL: Record<Pack["demographics"][number], string> = {
  age: "Age (90+ grouped)",
  sex: "Sex at birth",
  height: "Height",
  weight: "Weight",
};

export interface PackSummary {
  id: string;
  title: string;
  tagline: string;
  specialty: SpecialtyId;
  specialtyName: string;
  audience: Audience;
  icon: string;
  accent: string;
  version: string;
  reviewStatus: ReviewStatus;
  /** "Name, credentials" of sign-off reviewers (shown only for clinician-reviewed packs). */
  reviewers: string[];
  questionCount: number;
  redFlagCount: number;
  emergencyFlagCount: number;
  isRouter: boolean;
}

export function summarizePack(pack: Pack): PackSummary {
  return {
    id: pack.id,
    title: pack.title,
    tagline: pack.tagline,
    specialty: pack.specialty,
    specialtyName: SPECIALTIES[pack.specialty].name,
    audience: pack.audience,
    icon: pack.icon,
    accent: pack.accent,
    version: pack.version,
    reviewStatus: pack.review.status,
    reviewers: pack.review.reviewers.map((r) => `${r.name}, ${r.credentials}`),
    questionCount: pack.questions.length,
    redFlagCount: pack.redFlags.length,
    emergencyFlagCount: pack.redFlags.filter((f) => f.level === "emergency").length,
    isRouter: pack.id === ROUTER_PACK_ID,
  };
}

/** Every bundled pack as a summary, router first (the registry's order). */
export function allPackSummaries(packs: readonly Pack[] = PACKS): PackSummary[] {
  return packs.map(summarizePack);
}

/** First pack per specialty (non-router), used to link specialty cards to a bot. */
export function packBySpecialty(
  packs: readonly Pack[] = PACKS,
): Partial<Record<SpecialtyId, Pack>> {
  const map: Partial<Record<SpecialtyId, Pack>> = {};
  for (const pack of packs) {
    if (pack.id === ROUTER_PACK_ID) continue;
    map[pack.specialty] ??= pack;
  }
  return map;
}

export const SPECIALTY_LIST: SpecialtyMeta[] = Object.values(SPECIALTIES);

/**
 * Every specialty that has a bot, in specialty order, with the pack that serves
 * it. Primary care is served by the front-door router; specialties without a
 * pack are left out (no "coming soon" cards).
 */
export function specialtyBots(
  packs: readonly Pack[] = PACKS,
): Array<{ specialty: SpecialtyMeta; pack: Pack }> {
  const bySpecialty = packBySpecialty(packs);
  const router = packs.find((p) => p.id === ROUTER_PACK_ID);
  const out: Array<{ specialty: SpecialtyMeta; pack: Pack }> = [];
  for (const specialty of SPECIALTY_LIST) {
    const pack =
      bySpecialty[specialty.id] ??
      (router && router.specialty === specialty.id ? router : undefined);
    if (pack) out.push({ specialty, pack });
  }
  return out;
}

/** Distinct review statuses among the packs (filters only appear when there is a choice). */
export function reviewStatuses(packs: readonly { reviewStatus: ReviewStatus }[]): ReviewStatus[] {
  return [...new Set(packs.map((p) => p.reviewStatus))];
}

/** Totals for marketing copy ("20 bots, 140 red-flag rules"). */
export function packTotals(packs: readonly Pack[] = PACKS) {
  return {
    packs: packs.length,
    questions: packs.reduce((n, p) => n + p.questions.length, 0),
    redFlags: packs.reduce((n, p) => n + p.redFlags.length, 0),
    reviewed: packs.filter((p) => p.review.status === "clinician-reviewed").length,
    released: packs.filter((p) => p.review.status === "released").length,
    specialties: specialtyBots(packs).length,
  };
}
