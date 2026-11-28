import { moreUrgent, type Urgency } from "../constants";
import type { Outcome, Pack, RedFlag } from "../schema";
import { URGENCY_COPY } from "../specialties";
import { evaluateCondition } from "./conditions";
import { EngineError } from "./errors";
import { buildSummary } from "./summary";
import type { NavigationResult, SessionState } from "./types";

/** Sums option scores for every outcome (all outcomes present, starting at 0). */
export function scoreAnswers(pack: Pack, state: SessionState): Record<string, number> {
  const scores: Record<string, number> = Object.fromEntries(pack.outcomes.map((o) => [o.id, 0]));
  for (const q of pack.questions) {
    const chosen = state.answers[q.id];
    if (!chosen) continue;
    for (const opt of q.options) {
      if (!chosen.includes(opt.id) || !opt.score) continue;
      for (const [outcomeId, points] of Object.entries(opt.score)) {
        const current = scores[outcomeId];
        if (current !== undefined) scores[outcomeId] = current + points;
      }
    }
  }
  return scores;
}

function outcomeById(pack: Pack, id: string): Outcome {
  const o = pack.outcomes.find((x) => x.id === id);
  if (!o) throw new EngineError("invalid-pack", `Pack "${pack.id}" has no outcome "${id}".`);
  return o;
}

/** Answer labels that added points to `outcomeId`, for the rationale. */
function contributors(pack: Pack, state: SessionState, outcomeId: string): string[] {
  const labels: string[] = [];
  for (const q of pack.questions) {
    const chosen = state.answers[q.id];
    if (!chosen) continue;
    for (const opt of q.options) {
      if (chosen.includes(opt.id) && (opt.score?.[outcomeId] ?? 0) > 0) labels.push(opt.label);
    }
  }
  return labels;
}

const urgencyLabel = (u: Urgency): string => URGENCY_COPY[u].label.toLowerCase();

export function computeResult(pack: Pack, state: SessionState): NavigationResult {
  const ctx = { answers: state.answers, demographics: state.demographics };
  const scores = scoreAnswers(pack, state);
  const rationale: string[] = [];

  let forced: { outcome: string; reason: string } | undefined;
  const raises: { urgency: Urgency; reason: string }[] = [];
  for (const rule of pack.routing) {
    if (!evaluateCondition(rule.when, ctx)) continue;
    if (rule.outcome && !forced) forced = { outcome: rule.outcome, reason: rule.reason };
    if (rule.urgencyAtLeast) raises.push({ urgency: rule.urgencyAtLeast, reason: rule.reason });
  }

  let outcome: Outcome;
  if (forced) {
    outcome = outcomeById(pack, forced.outcome);
    rationale.push(`Routed to "${outcome.title}": ${forced.reason}`);
  } else {
    // Strict ">" keeps the earliest outcome in `outcomes` on ties.
    let best: Outcome | undefined;
    let bestScore = 0;
    for (const o of pack.outcomes) {
      const s = scores[o.id] ?? 0;
      if (s > bestScore) {
        best = o;
        bestScore = s;
      }
    }
    if (best) {
      outcome = best;
      const why = contributors(pack, state, best.id);
      rationale.push(
        `Best match "${best.title}" (score ${bestScore})` +
          (why.length ? ` from answers: ${why.map((l) => `"${l}"`).join(", ")}.` : "."),
      );
    } else {
      outcome = outcomeById(pack, pack.fallbackOutcome);
      rationale.push(
        `No specific pattern matched, so the default route "${outcome.title}" is used.`,
      );
    }
  }

  let urgency: Urgency = outcome.urgency;
  for (const r of raises) {
    urgency = moreUrgent(urgency, r.urgency);
    rationale.push(`Urgency at least "${urgencyLabel(r.urgency)}": ${r.reason}`);
  }

  const urgentFlags: RedFlag[] = pack.redFlags.filter(
    (f) => f.level === "urgent" && evaluateCondition(f.when, ctx),
  );
  for (const f of urgentFlags) {
    urgency = moreUrgent(urgency, "same-day");
    rationale.push(`Urgent sign reported (${f.clinicalLabel}): to be seen today.`);
  }

  const summary = buildSummary(pack, state, { outcome, urgency, urgentFlags, rationale });
  return { outcome, urgency, urgentFlags, scores, rationale, summary };
}
