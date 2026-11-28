/**
 * Typed engine errors. The UI only ever calls the engine with steps it got
 * from `nextStep`, so any EngineError signals a programming mistake (or a
 * tampered state) rather than a user error. Callers can switch on `code`.
 */
export type EngineErrorCode =
  | "pack-mismatch"
  | "locked"
  | "unknown-question"
  | "not-current-step"
  | "unknown-option"
  | "invalid-selection"
  | "invalid-demographic"
  | "invalid-pack";

export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode, message: string) {
    super(message);
    this.name = "EngineError";
    this.code = code;
  }
}
