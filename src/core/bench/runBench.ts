/**
 * TriageBench runner. Drives the real engine through each vignette one step
 * at a time, answering only the questions the engine actually asks, then
 * compares the result with the vignette's expectations. Under-triage (a
 * missed emergency, or an urgency less urgent than expected) is the failure
 * that matters; specialty mismatches are reported for review.
 */
import {
  answerDemographic,
  answerQuestion,
  createSession,
  DEMOGRAPHIC_KEY,
  nextStep,
} from "../engine/flow";
import type { SessionState } from "../engine/types";
import { getPack } from "../packs";
import { type Question, type SpecialtyId, type Urgency, urgencyRank } from "../schema";
import { VIGNETTES, type Vignette } from "./vignettes";

export interface VignetteResult {
  id: string;
  packId: string;
  description: string;
  /** What the engine produced. */
  got: {
    emergency: boolean;
    flagId?: string;
    urgency?: Urgency;
    specialty?: SpecialtyId;
    outcomeId?: string;
  };
  /** Set when the engine was less urgent than expected. */
  underTriage: string | null;
  /** Set when the engine was more urgent than expected (informational). */
  overTriage: string | null;
  specialtyMismatch: string | null;
  /** Vignette or engine problems (missing answers, engine errors). */
  errors: string[];
  /** Answers in the vignette for questions that were never asked. */
  unusedAnswers: string[];
}

export interface BenchReport {
  total: number;
  results: VignetteResult[];
  underTriage: VignetteResult[];
  overTriage: VignetteResult[];
  specialtyMismatches: VignetteResult[];
  errors: VignetteResult[];
}

/** Default for a question the vignette did not answer: "None of these" / "No". */
function defaultAnswer(q: Question): string[] | undefined {
  const opt =
    q.options.find((o) => o.exclusive) ?? q.options.find((o) => o.id === "none" || o.id === "no");
  return opt ? [opt.id] : undefined;
}

export function runVignette(v: Vignette): VignetteResult {
  const result: VignetteResult = {
    id: v.id,
    packId: v.packId,
    description: v.description,
    got: { emergency: false },
    underTriage: null,
    overTriage: null,
    specialtyMismatch: null,
    errors: [],
    unusedAnswers: [],
  };
  const pack = getPack(v.packId);
  if (!pack) {
    result.errors.push(`Unknown pack "${v.packId}".`);
    return result;
  }

  let state: SessionState = createSession(pack);
  const asked = new Set<string>();
  try {
    for (let guard = 0; guard < 200; guard++) {
      const step = nextStep(pack, state);
      if (step.kind === "emergency") {
        result.got = {
          emergency: true,
          flagId: step.flag.id,
          urgency: "emergency",
          specialty: "emergency",
        };
        break;
      }
      if (step.kind === "outcome") {
        const r = step.result;
        result.got = {
          emergency: false,
          urgency: r.urgency,
          specialty: r.outcome.specialty,
          outcomeId: r.outcome.id,
        };
        break;
      }
      if (step.kind === "demographic") {
        const value = v.demographics?.[DEMOGRAPHIC_KEY[step.field]];
        if (value === undefined)
          throw new Error(`Vignette is missing demographic "${step.field}".`);
        state = answerDemographic(pack, state, step.field, value);
        continue;
      }
      const q = step.question;
      asked.add(q.id);
      const chosen = v.answers[q.id] ?? defaultAnswer(q);
      if (!chosen) throw new Error(`Vignette has no answer for asked question "${q.id}".`);
      state = answerQuestion(pack, state, q.id, chosen);
    }
  } catch (e) {
    result.errors.push(e instanceof Error ? e.message : String(e));
    return result;
  }

  result.unusedAnswers = Object.keys(v.answers).filter((id) => !asked.has(id));
  const { expect } = v;
  const got = result.got;
  if (expect.emergency === true && !got.emergency) {
    result.underTriage = `Expected an emergency stop, got ${got.urgency ?? "nothing"}.`;
  } else if (expect.emergency === false && got.emergency) {
    result.overTriage = `Expected no emergency, got flag "${got.flagId}".`;
  }
  if (expect.minUrgency && got.urgency && !result.underTriage) {
    if (urgencyRank(got.urgency) > urgencyRank(expect.minUrgency)) {
      result.underTriage = `Expected at least "${expect.minUrgency}", got "${got.urgency}".`;
    } else if (!got.emergency && urgencyRank(got.urgency) < urgencyRank(expect.minUrgency)) {
      result.overTriage = `Expected "${expect.minUrgency}", got more urgent "${got.urgency}".`;
    }
  }
  if (expect.specialty && got.specialty !== expect.specialty) {
    result.specialtyMismatch = `Expected ${expect.specialty}, got ${got.specialty ?? "nothing"}.`;
  }
  return result;
}

export function runBench(vignettes: readonly Vignette[] = VIGNETTES): BenchReport {
  const results = vignettes.map(runVignette);
  return {
    total: results.length,
    results,
    underTriage: results.filter((r) => r.underTriage),
    overTriage: results.filter((r) => r.overTriage),
    specialtyMismatches: results.filter((r) => r.specialtyMismatch),
    errors: results.filter((r) => r.errors.length > 0),
  };
}

export function formatBenchReport(r: BenchReport): string {
  const lines = [
    `TriageBench: ${r.total} vignettes`,
    `  under-triage: ${r.underTriage.length}`,
    `  over-triage: ${r.overTriage.length}`,
    `  specialty mismatches: ${r.specialtyMismatches.length}`,
    `  errors: ${r.errors.length}`,
  ];
  for (const x of r.underTriage) lines.push(`UNDER ${x.id}: ${x.underTriage}`);
  for (const x of r.errors) lines.push(`ERROR ${x.id}: ${x.errors.join("; ")}`);
  for (const x of r.specialtyMismatches) lines.push(`SPECIALTY ${x.id}: ${x.specialtyMismatch}`);
  for (const x of r.overTriage) lines.push(`OVER ${x.id}: ${x.overTriage}`);
  return lines.join("\n");
}
