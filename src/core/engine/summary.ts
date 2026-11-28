import type { Outcome, Pack, RedFlag, Urgency } from "../schema";
import { SPECIALTIES, URGENCY_COPY } from "../specialties";
import { computeBmi, evaluateCondition, referencedQuestionIds } from "./conditions";
import {
  type AnsweredItem,
  type ClinicianSummary,
  type SessionState,
  SUMMARY_DISCLAIMER,
} from "./types";

/** Answered questions with labels, in the order they were asked. */
export function getAnsweredItems(pack: Pack, state: SessionState): AnsweredItem[] {
  const items: AnsweredItem[] = [];
  for (const t of state.trail) {
    if (t.kind !== "question") continue;
    const q = pack.questions.find((x) => x.id === t.id);
    const chosen = state.answers[t.id];
    if (!q || !chosen) continue;
    items.push({
      questionId: q.id,
      prompt: q.prompt,
      answers: q.options
        .filter((o) => chosen.includes(o.id))
        .map((o) => ({ id: o.id, label: o.label })),
    });
  }
  return items;
}

export function buildSummary(
  pack: Pack,
  state: SessionState,
  r: { outcome: Outcome; urgency: Urgency; urgentFlags: RedFlag[]; rationale: string[] },
): ClinicianSummary {
  const ctx = { answers: state.answers, demographics: state.demographics };
  const fired = new Set(r.urgentFlags.map((f) => f.id));
  const screenedNegative = pack.redFlags.filter((f) => {
    if (fired.has(f.id)) return false;
    const qs = referencedQuestionIds(f.when);
    // Only claim "screened negative" when every question the flag looks at was
    // actually answered; a skipped question is not a negative screen.
    return (
      qs.length > 0 &&
      qs.every((id) => state.answers[id] !== undefined) &&
      !evaluateCondition(f.when, ctx)
    );
  });

  const bmi = computeBmi(state.demographics);
  return {
    pack: {
      id: pack.id,
      version: pack.version,
      title: pack.title,
      reviewStatus: pack.review.status,
    },
    demographics: {
      ...state.demographics,
      ...(bmi === undefined ? {} : { bmi: Math.round(bmi * 10) / 10 }),
    },
    items: getAnsweredItems(pack, state),
    redFlagsPositive: r.urgentFlags.map((f) => ({ id: f.id, label: f.clinicalLabel })),
    redFlagsScreenedNegative: screenedNegative.map((f) => ({ id: f.id, label: f.clinicalLabel })),
    suggestion: {
      specialty: r.outcome.specialty,
      urgency: r.urgency,
      outcomeTitle: r.outcome.title,
    },
    rationale: [...r.rationale],
    disclaimer: SUMMARY_DISCLAIMER,
  };
}

export function summaryToText(s: ClinicianSummary): string {
  const lines: string[] = [];
  const review = {
    draft: "draft, not yet clinician-reviewed",
    released: "released, guideline-based",
    "clinician-reviewed": "clinician-reviewed",
  }[s.pack.reviewStatus];
  lines.push("SignpostCare clinician summary");
  lines.push(`Pack: ${s.pack.title} (${s.pack.id} v${s.pack.version}, ${review})`);
  lines.push("");
  lines.push(
    `Suggested: ${SPECIALTIES[s.suggestion.specialty].name}, ${URGENCY_COPY[s.suggestion.urgency].label}`,
  );
  lines.push(`Outcome: ${s.suggestion.outcomeTitle}`);

  const d = s.demographics;
  const demo: string[] = [];
  if (d.age !== undefined) demo.push(`Age ${d.age >= 90 ? "90+" : d.age}`);
  if (d.sex !== undefined) demo.push(`Sex at birth ${d.sex}`);
  if (d.heightCm !== undefined) demo.push(`Height ${d.heightCm} cm`);
  if (d.weightKg !== undefined) demo.push(`Weight ${d.weightKg} kg`);
  if (d.bmi !== undefined) demo.push(`BMI ${d.bmi.toFixed(1)}`);
  if (demo.length) {
    lines.push("");
    lines.push(`Demographics: ${demo.join(", ")}`);
  }

  lines.push("");
  lines.push("Answers:");
  if (!s.items.length) lines.push("- (none)");
  s.items.forEach((item, i) => {
    lines.push(`${i + 1}. ${item.prompt}`);
    for (const a of item.answers) lines.push(`   - ${a.label}`);
  });

  const list = (title: string, xs: readonly string[]) => {
    lines.push("");
    lines.push(`${title}:`);
    if (!xs.length) lines.push("- (none)");
    for (const x of xs) lines.push(`- ${x}`);
  };
  list(
    "Red flags positive",
    s.redFlagsPositive.map((f) => f.label),
  );
  list(
    "Red flags screened negative",
    s.redFlagsScreenedNegative.map((f) => f.label),
  );
  list("Rationale", s.rationale);

  lines.push("");
  lines.push(s.disclaimer);
  return lines.join("\n");
}
