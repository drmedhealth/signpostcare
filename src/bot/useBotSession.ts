/**
 * One pack session, held in React memory only (AGENTS.md rule 2). Unmounting
 * the component that owns this hook wipes the answers; the bot remounts it
 * (via `key`) for "Start over" and for switching packs.
 */
import { useCallback, useMemo, useReducer } from "react";
import {
  answerDemographic as engineAnswerDemographic,
  answerQuestion as engineAnswerQuestion,
  back as engineBack,
  createSession,
  nextStep,
  type Answers,
  type DemographicValue,
  type SessionState,
  type Step,
} from "@/core/engine";
import type { DemographicField, Demographics, Pack } from "@/core/schema";

interface State {
  session: SessionState;
  /** Answers from before an "Edit", used only to pre-select options. */
  prefill: Answers;
}

type Action =
  | { type: "answer"; questionId: string; optionIds: readonly string[] }
  | { type: "demographic"; field: DemographicField; value: number | string }
  | { type: "back" }
  | { type: "edit"; questionId: string };

const FIELD_VALUE: Record<DemographicField, (d: Demographics) => number | string | undefined> = {
  age: (d) => d.age,
  sex: (d) => d.sex,
  height: (d) => d.heightCm,
  weight: (d) => d.weightKg,
};

function setDemographic(
  pack: Pack,
  s: SessionState,
  field: DemographicField,
  value: number | string,
): SessionState {
  // The engine API is generic per field; the reducer action is not, so narrow here.
  switch (field) {
    case "sex":
      return value === "female" || value === "male" || value === "undisclosed"
        ? engineAnswerDemographic(pack, s, "sex", value satisfies DemographicValue<"sex">)
        : s;
    case "age":
    case "height":
    case "weight":
      return typeof value === "number" ? engineAnswerDemographic(pack, s, field, value) : s;
  }
}

function init(pack: Pack, carry?: Demographics): State {
  let session = createSession(pack);
  if (carry) {
    for (const field of pack.demographics) {
      const v = FIELD_VALUE[field](carry);
      if (v !== undefined) session = setDemographic(pack, session, field, v);
    }
  }
  return { session, prefill: {} };
}

function reducer(pack: Pack) {
  const reduce = (state: State, action: Action): State => {
    const s = state.session;
    switch (action.type) {
      case "answer":
        return {
          ...state,
          session: engineAnswerQuestion(pack, s, action.questionId, action.optionIds),
        };
      case "demographic":
        return { ...state, session: setDemographic(pack, s, action.field, action.value) };
      case "back":
        return { ...state, session: engineBack(pack, s) };
      case "edit": {
        const has = (st: SessionState) =>
          st.trail.some((t) => t.kind === "question" && t.id === action.questionId);
        let cur = s;
        // Undo answers until the edited question is unanswered again.
        for (let i = 0; i <= s.trail.length && has(cur); i++) {
          const prev = engineBack(pack, cur);
          if (prev === cur) break;
          cur = prev;
        }
        return { session: cur, prefill: { ...state.prefill, ...s.answers } };
      }
    }
  };
  // The engine throws on stale actions (e.g. a delayed auto-advance landing
  // after Back). Ignoring them keeps the session consistent instead of crashing.
  return (state: State, action: Action): State => {
    try {
      return reduce(state, action);
    } catch {
      return state;
    }
  };
}

export interface BotSession {
  session: SessionState;
  step: Step;
  /** Option ids to pre-select for a question (current or pre-edit answer). */
  preselected: (questionId: string) => readonly string[];
  answer: (questionId: string, optionIds: readonly string[]) => void;
  answerDemographic: (field: DemographicField, value: number | string) => void;
  back: () => void;
  editQuestion: (questionId: string) => void;
  canGoBack: boolean;
  /** True once anything has been answered and no final step is shown. */
  midFlow: boolean;
}

export function useBotSession(pack: Pack, carryDemographics?: Demographics): BotSession {
  const reduce = useMemo(() => reducer(pack), [pack]);
  const [state, dispatch] = useReducer(reduce, undefined, () => init(pack, carryDemographics));
  const step = useMemo(() => nextStep(pack, state.session), [pack, state.session]);

  const answer = useCallback(
    (questionId: string, optionIds: readonly string[]) =>
      dispatch({ type: "answer", questionId, optionIds }),
    [],
  );
  const answerDemographic = useCallback(
    (field: DemographicField, value: number | string) =>
      dispatch({ type: "demographic", field, value }),
    [],
  );
  const back = useCallback(() => dispatch({ type: "back" }), []);
  const editQuestion = useCallback(
    (questionId: string) => dispatch({ type: "edit", questionId }),
    [],
  );
  const preselected = useCallback(
    (qid: string) => state.session.answers[qid] ?? state.prefill[qid] ?? [],
    [state],
  );

  const final = step.kind === "emergency" || step.kind === "outcome";
  return {
    session: state.session,
    step,
    preselected,
    answer,
    answerDemographic,
    back,
    editQuestion,
    canGoBack: state.session.trail.length > 0 && !state.session.emergency,
    midFlow: state.session.trail.length > 0 && !final,
  };
}
