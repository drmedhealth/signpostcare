/**
 * SignpostCare engine: pure, synchronous and deterministic. See ./types.ts for
 * the contract. Implementation lives in small modules; this file is the
 * public surface.
 */
import { answerDemographic, answerQuestion, back, createSession, nextStep } from "./flow";
import { summaryToText } from "./summary";
import type { EngineApi } from "./types";
import { validatePack } from "./validate";

export * from "./types";
export { EngineError, type EngineErrorCode } from "./errors";
export { computeBmi, evaluateCondition } from "./conditions";
export { getAnsweredItems } from "./summary";

export { answerDemographic, answerQuestion, back, createSession, nextStep };
export { summaryToText, validatePack };

/** Compile-time check that the exports satisfy the contract. */
export const engine: EngineApi = {
  createSession,
  nextStep,
  answerQuestion,
  answerDemographic,
  back,
  validatePack,
  summaryToText,
};
