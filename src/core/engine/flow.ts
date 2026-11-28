import { AGE_CAP, type DemographicField, isSexAtBirth } from "../constants";
import type { Demographics, Pack, Question, RedFlag } from "../schema";
import { type ConditionContext, evaluateCondition } from "./conditions";
import { EngineError } from "./errors";
import { computeResult } from "./scoring";
import type { Answers, DemographicValue, Progress, SessionState, Step, TrailEntry } from "./types";

/** Maps a pack demographic field to its key in `Demographics`. */
export const DEMOGRAPHIC_KEY = {
  age: "age",
  sex: "sex",
  height: "heightCm",
  weight: "weightKg",
} as const satisfies Record<DemographicField, keyof Demographics>;

export const contextOf = (state: SessionState): ConditionContext => ({
  answers: state.answers,
  demographics: state.demographics,
});

export function createSession(pack: Pack): SessionState {
  return {
    packId: pack.id,
    packVersion: pack.version,
    demographics: {},
    answers: {},
    trail: [],
    emergency: null,
  };
}

function assertPack(pack: Pack, state: SessionState): void {
  if (pack.id !== state.packId) {
    throw new EngineError(
      "pack-mismatch",
      `Session belongs to pack "${state.packId}", not "${pack.id}".`,
    );
  }
}

const isAnswered = (answers: Answers, id: string): boolean => answers[id] !== undefined;

const isShown = (q: Question, ctx: ConditionContext): boolean =>
  q.showIf === undefined || evaluateCondition(q.showIf, ctx);

function pendingDemographics(pack: Pack, state: SessionState): DemographicField[] {
  return pack.demographics.filter((f) => state.demographics[DEMOGRAPHIC_KEY[f]] === undefined);
}

function pendingQuestions(pack: Pack, state: SessionState): Question[] {
  const ctx = contextOf(state);
  return pack.questions.filter((q) => !isAnswered(state.answers, q.id) && isShown(q, ctx));
}

type CurrentStep =
  | { kind: "demographic"; field: DemographicField; progress: Progress }
  | { kind: "question"; question: Question; progress: Progress }
  | { kind: "done" };

/** The next thing to ask, without computing a result (cheap). */
function currentStep(pack: Pack, state: SessionState): CurrentStep {
  const demos = pendingDemographics(pack, state);
  const questions = pendingQuestions(pack, state);
  const done = state.trail.length;
  // Questions whose showIf depends on not-yet-given answers count as hidden, so
  // `total` is a best estimate that may grow as the person answers.
  const progress: Progress = { done, total: done + demos.length + questions.length };
  // Safety first: the pack's first question (the shared emergency screen) is
  // asked before any demographics, so nobody in distress has to enter their
  // weight before being told to call 911. Validation guarantees it has no showIf.
  const first = pack.questions[0];
  if (first !== undefined && questions[0]?.id === first.id) {
    return { kind: "question", question: first, progress };
  }
  const field = demos[0];
  if (field !== undefined) return { kind: "demographic", field, progress };
  const question = questions[0];
  if (question !== undefined) return { kind: "question", question, progress };
  return { kind: "done" };
}

/** First matching emergency red flag, in pack order. */
export function findEmergency(pack: Pack, ctx: ConditionContext): RedFlag | null {
  return (
    pack.redFlags.find((f) => f.level === "emergency" && evaluateCondition(f.when, ctx)) ?? null
  );
}

export function nextStep(pack: Pack, state: SessionState): Step {
  assertPack(pack, state);
  if (state.emergency) return { kind: "emergency", flag: state.emergency };
  const step = currentStep(pack, state);
  if (step.kind !== "done") return step;
  return { kind: "outcome", result: computeResult(pack, state) };
}

export function answerQuestion(
  pack: Pack,
  state: SessionState,
  questionId: string,
  optionIds: readonly string[],
): SessionState {
  assertPack(pack, state);
  if (state.emergency) throw new EngineError("locked", "Session is locked after an emergency.");
  const question = pack.questions.find((q) => q.id === questionId);
  if (!question) throw new EngineError("unknown-question", `No question "${questionId}".`);
  const step = currentStep(pack, state);
  if (step.kind !== "question" || step.question.id !== questionId) {
    throw new EngineError("not-current-step", `Question "${questionId}" is not the current step.`);
  }
  if (new Set(optionIds).size !== optionIds.length) {
    throw new EngineError("invalid-selection", "Duplicate option ids.");
  }
  for (const id of optionIds) {
    if (!question.options.some((o) => o.id === id)) {
      throw new EngineError("unknown-option", `Question "${questionId}" has no option "${id}".`);
    }
  }
  if (question.kind === "single" && optionIds.length !== 1) {
    throw new EngineError("invalid-selection", "A single-choice question needs exactly 1 option.");
  }
  if (question.kind === "multi" && optionIds.length < 1) {
    throw new EngineError("invalid-selection", "A multi-choice question needs at least 1 option.");
  }
  if (
    optionIds.length > 1 &&
    question.options.some((o) => o.exclusive && optionIds.includes(o.id))
  ) {
    throw new EngineError("invalid-selection", "An exclusive option cannot be combined.");
  }
  // Store in pack order so the same choices always produce identical state.
  const ordered = question.options.filter((o) => optionIds.includes(o.id)).map((o) => o.id);
  return afterAnswer(pack, {
    ...state,
    answers: { ...state.answers, [questionId]: ordered },
    trail: [...state.trail, { kind: "question", id: questionId }],
  });
}

function validDemographic(field: DemographicField, value: unknown): Demographics {
  const fail = (msg: string): never => {
    throw new EngineError("invalid-demographic", msg);
  };
  switch (field) {
    case "age":
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
        return fail("Age must be a whole number of years, 0 or more.");
      }
      // Safe Harbor: anything above 89 is stored as 90 ("90 or older").
      return { age: Math.min(value, AGE_CAP) };
    case "sex":
      return isSexAtBirth(value) ? { sex: value } : fail("Unknown sex-at-birth value.");
    case "height":
      if (typeof value !== "number" || !Number.isFinite(value) || value < 40 || value > 250) {
        return fail("Height must be 40-250 cm.");
      }
      return { heightCm: value };
    case "weight":
      if (typeof value !== "number" || !Number.isFinite(value) || value < 2 || value > 350) {
        return fail("Weight must be 2-350 kg.");
      }
      return { weightKg: value };
  }
}

export function answerDemographic<F extends DemographicField>(
  pack: Pack,
  state: SessionState,
  field: F,
  value: DemographicValue<F>,
): SessionState {
  assertPack(pack, state);
  if (state.emergency) throw new EngineError("locked", "Session is locked after an emergency.");
  if (!pack.demographics.includes(field)) {
    throw new EngineError("invalid-demographic", `Pack "${pack.id}" does not ask for ${field}.`);
  }
  if (state.demographics[DEMOGRAPHIC_KEY[field]] !== undefined) {
    throw new EngineError("not-current-step", `${field} is already answered.`);
  }
  const patch = validDemographic(field, value);
  return afterAnswer(pack, {
    ...state,
    demographics: { ...state.demographics, ...patch },
    trail: [...state.trail, { kind: "demographic", field }],
  });
}

/** Re-checks red flags after any answer; an emergency locks the session. */
function afterAnswer(pack: Pack, state: SessionState): SessionState {
  return { ...state, emergency: findEmergency(pack, contextOf(state)) };
}

export function back(pack: Pack, state: SessionState): SessionState {
  assertPack(pack, state);
  const last = state.trail[state.trail.length - 1];
  // An emergency is a hard stop: Back must not reopen the flow.
  if (state.emergency || last === undefined) return state;

  let trail: TrailEntry[] = state.trail.slice(0, -1);
  const answers: Record<string, readonly string[]> = { ...state.answers };
  const demographics: Demographics = { ...state.demographics };
  if (last.kind === "question") delete answers[last.id];
  else delete demographics[DEMOGRAPHIC_KEY[last.field]];

  // Prune answers whose showIf no longer holds; repeat because pruning one
  // answer can hide another question that depended on it.
  for (let changed = true; changed;) {
    changed = false;
    const ctx: ConditionContext = { answers, demographics };
    for (const q of pack.questions) {
      if (answers[q.id] !== undefined && !isShown(q, ctx)) {
        delete answers[q.id];
        trail = trail.filter((t) => !(t.kind === "question" && t.id === q.id));
        changed = true;
      }
    }
  }
  return { ...state, answers, demographics, trail, emergency: null };
}
