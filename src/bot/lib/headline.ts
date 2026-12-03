/**
 * Outcome headline that never contradicts the final urgency. Pack outcome
 * titles often carry their default timing ("Book a routine dermatology
 * visit", "…within a few days"); red flags and routing rules can raise the
 * urgency above that default without changing the outcome. When that
 * happens the UI shows a neutral, urgency-derived headline instead, and the
 * specialty is shown beside it. Display only: the engine and packs are
 * unchanged, and the rationale still names the matched outcome.
 */
import type { ClinicianSummary } from "@/core/engine";
import { urgencyRank, type Urgency } from "@/core/constants";

const ESCALATED_HEADLINE: Record<Urgency, string> = {
  emergency: "Get emergency care now",
  "same-day": "Be seen today",
  "within-days": "Be seen within a few days",
  routine: "Book a routine visit",
};

/** True when red flags / rules made the result more urgent than the outcome's default. */
export const isEscalated = (outcomeUrgency: Urgency, finalUrgency: Urgency): boolean =>
  urgencyRank(finalUrgency) < urgencyRank(outcomeUrgency);

export function outcomeHeadline(
  title: string,
  outcomeUrgency: Urgency,
  finalUrgency: Urgency,
): string {
  return isEscalated(outcomeUrgency, finalUrgency) ? ESCALATED_HEADLINE[finalUrgency] : title;
}

/** The summary as shown/printed/encoded, with the same headline as the outcome card. */
export function displaySummary(
  summary: ClinicianSummary,
  outcomeUrgency: Urgency | undefined,
): ClinicianSummary {
  if (!outcomeUrgency) return summary;
  const { outcomeTitle, urgency } = summary.suggestion;
  const shown = outcomeHeadline(outcomeTitle, outcomeUrgency, urgency);
  return shown === outcomeTitle
    ? summary
    : { ...summary, suggestion: { ...summary.suggestion, outcomeTitle: shown } };
}
