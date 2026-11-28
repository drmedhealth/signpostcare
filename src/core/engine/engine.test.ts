import { describe, expect, it } from "vitest";
import type { Pack } from "../schema";
import { fixturePack } from "./fixture.test-helpers";
import {
  answerDemographic,
  answerQuestion,
  back,
  computeBmi,
  createSession,
  EngineError,
  evaluateCondition,
  nextStep,
  type SessionState,
  summaryToText,
  SUMMARY_DISCLAIMER,
} from "./index";

const pack = fixturePack();

/** Fills age + sex, then answers the given questions in order. */
function run(
  answers: [string, string[]][],
  demo: { age?: number; sex?: "female" | "male" | "undisclosed" } = {},
  p: Pack = pack,
): SessionState {
  let s = createSession(p);
  s = answerDemographic(p, s, "age", demo.age ?? 40);
  s = answerDemographic(p, s, "sex", demo.sex ?? "male");
  for (const [q, opts] of answers) s = answerQuestion(p, s, q, opts);
  return s;
}

function outcomeOf(s: SessionState, p: Pack = pack) {
  const step = nextStep(p, s);
  if (step.kind !== "outcome") throw new Error(`expected outcome, got ${step.kind}`);
  return step.result;
}

function expectEngineError(fn: () => unknown, code: string) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(EngineError);
    expect((e as EngineError).code).toBe(code);
    return;
  }
  throw new Error("expected an EngineError");
}

describe("evaluateCondition", () => {
  const ctx = {
    answers: { a: ["x", "y"], b: ["z"] },
    demographics: { age: 50, sex: "female" as const, heightCm: 200, weightKg: 100 },
  };

  it("handles option conditions", () => {
    expect(evaluateCondition({ q: "a", is: "x" }, ctx)).toBe(true);
    expect(evaluateCondition({ q: "a", is: "z" }, ctx)).toBe(false);
    expect(evaluateCondition({ q: "a", any: ["q", "y"] }, ctx)).toBe(true);
    expect(evaluateCondition({ q: "a", any: ["q"] }, ctx)).toBe(false);
    expect(evaluateCondition({ q: "a", all: ["x", "y"] }, ctx)).toBe(true);
    expect(evaluateCondition({ q: "a", all: ["x", "z"] }, ctx)).toBe(false);
    expect(evaluateCondition({ q: "missing", is: "x" }, ctx)).toBe(false);
    expect(evaluateCondition({ answered: "b" }, ctx)).toBe(true);
    expect(evaluateCondition({ answered: "c" }, ctx)).toBe(false);
  });

  it("handles demographics with inclusive min / exclusive max", () => {
    expect(evaluateCondition({ age: { gte: 50 } }, ctx)).toBe(true);
    expect(evaluateCondition({ age: { lt: 50 } }, ctx)).toBe(false);
    expect(evaluateCondition({ age: { gte: 18, lt: 51 } }, ctx)).toBe(true);
    expect(evaluateCondition({ sex: "female" }, ctx)).toBe(true);
    expect(evaluateCondition({ sex: "male" }, ctx)).toBe(false);
    // BMI = 100 / 2^2 = 25
    expect(evaluateCondition({ bmi: { gte: 25 } }, ctx)).toBe(true);
    expect(evaluateCondition({ bmi: { lt: 25 } }, ctx)).toBe(false);
  });

  it("never matches unknown demographics", () => {
    const empty = { answers: {}, demographics: {} };
    expect(evaluateCondition({ age: { gte: 0 } }, empty)).toBe(false);
    expect(evaluateCondition({ age: { lt: 200 } }, empty)).toBe(false);
    expect(evaluateCondition({ bmi: { gte: 0 } }, empty)).toBe(false);
    expect(evaluateCondition({ sex: "undisclosed" }, empty)).toBe(false);
    expect(
      evaluateCondition({ bmi: { gte: 0 } }, { answers: {}, demographics: { heightCm: 170 } }),
    ).toBe(false);
  });

  it("combines with allOf / anyOf / not", () => {
    expect(evaluateCondition({ allOf: [{ q: "a", is: "x" }, { sex: "female" }] }, ctx)).toBe(true);
    expect(evaluateCondition({ allOf: [{ q: "a", is: "x" }, { sex: "male" }] }, ctx)).toBe(false);
    expect(evaluateCondition({ anyOf: [{ q: "a", is: "q" }, { sex: "female" }] }, ctx)).toBe(true);
    expect(evaluateCondition({ anyOf: [{ q: "a", is: "q" }, { sex: "male" }] }, ctx)).toBe(false);
    expect(evaluateCondition({ not: { sex: "male" } }, ctx)).toBe(true);
  });

  it("computes BMI", () => {
    expect(computeBmi({ heightCm: 180, weightKg: 81 })).toBeCloseTo(25, 5);
    expect(computeBmi({ heightCm: 180 })).toBeUndefined();
  });
});

describe("flow", () => {
  it("asks the safety screen first, then demographics in pack order, then questions", () => {
    let s = createSession(pack);
    expect(s).toMatchObject({ packId: "fixture", packVersion: "1.2.3", emergency: null });
    let step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("screen");
    expect(step).toMatchObject({ progress: { done: 0 } });
    s = answerQuestion(pack, s, "screen", ["none"]);
    expect(nextStep(pack, s)).toMatchObject({ kind: "demographic", field: "age" });
    s = answerDemographic(pack, s, "age", 30);
    expect(nextStep(pack, s)).toMatchObject({ kind: "demographic", field: "sex" });
    s = answerDemographic(pack, s, "sex", "male");
    step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("area");
  });

  it("stops at the safety screen before any demographics are asked", () => {
    const s = answerQuestion(pack, createSession(pack), "screen", ["chest"]);
    expect(s.demographics).toEqual({});
    expect(nextStep(pack, s).kind).toBe("emergency");
  });

  it("skips demographics already set", () => {
    const s: SessionState = { ...createSession(pack), demographics: { age: 20, sex: "female" } };
    const step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("screen");
  });

  it("skips questions whose showIf is false", () => {
    const s = run([
      ["screen", ["none"]],
      ["area", ["joint"]],
    ]);
    const step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("severity");
  });

  it("follows showIf chains", () => {
    let s = run([
      ["screen", ["none"]],
      ["area", ["skin"]],
    ]);
    let step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("skin-detail");
    s = answerQuestion(pack, s, "skin-detail", ["mole"]);
    step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("mole-change");
  });

  it("reports progress", () => {
    const s = run([["screen", ["none"]]]);
    const step = nextStep(pack, s);
    // done: age, sex, screen; pending: area, severity (skin-detail hidden for now)
    expect(step.kind === "question" && step.progress).toEqual({ done: 3, total: 5 });
  });

  it("caps age at 90 and validates demographics", () => {
    let s = createSession(pack);
    s = answerDemographic(pack, s, "age", 104);
    expect(s.demographics.age).toBe(90);
    expectEngineError(() => answerDemographic(pack, s, "age", 50), "not-current-step");
    expectEngineError(
      () => answerDemographic(pack, createSession(pack), "age", -1),
      "invalid-demographic",
    );
    expectEngineError(
      () => answerDemographic(pack, createSession(pack), "age", 4.5),
      "invalid-demographic",
    );
    expectEngineError(
      () => answerDemographic(pack, s, "sex", "other" as "male"),
      "invalid-demographic",
    );
    expectEngineError(() => answerDemographic(pack, s, "height", 170), "invalid-demographic");
  });

  it("validates height and weight ranges", () => {
    const p: Pack = { ...pack, demographics: ["height", "weight"] };
    const s = createSession(p);
    expectEngineError(() => answerDemographic(p, s, "height", 30), "invalid-demographic");
    expectEngineError(() => answerDemographic(p, s, "height", 251), "invalid-demographic");
    expectEngineError(() => answerDemographic(p, s, "weight", 1), "invalid-demographic");
    expectEngineError(() => answerDemographic(p, s, "weight", Number.NaN), "invalid-demographic");
    const s2 = answerDemographic(p, answerDemographic(p, s, "height", 170), "weight", 70);
    expect(s2.demographics).toEqual({ heightCm: 170, weightKg: 70 });
  });

  it("validates answers", () => {
    const s = run([]);
    expectEngineError(() => answerQuestion(pack, s, "nope", ["x"]), "unknown-question");
    expectEngineError(() => answerQuestion(pack, s, "area", ["skin"]), "not-current-step");
    expectEngineError(() => answerQuestion(pack, s, "screen", ["zzz"]), "unknown-option");
    expectEngineError(() => answerQuestion(pack, s, "screen", []), "invalid-selection");
    expectEngineError(
      () => answerQuestion(pack, s, "screen", ["none", "chest"]),
      "invalid-selection",
    );
    expectEngineError(
      () => answerQuestion(pack, s, "screen", ["none", "none"]),
      "invalid-selection",
    );
    const s2 = answerQuestion(pack, s, "screen", ["none"]);
    expectEngineError(
      () => answerQuestion(pack, s2, "area", ["skin", "joint"]),
      "invalid-selection",
    );
    expectEngineError(() => answerQuestion(pack, s2, "screen", ["none"]), "not-current-step");
    // Later questions cannot be answered before demographics.
    const fresh = answerQuestion(pack, createSession(pack), "screen", ["none"]);
    expectEngineError(() => answerQuestion(pack, fresh, "area", ["skin"]), "not-current-step");
  });

  it("stores multi answers in pack order", () => {
    const s = run([
      ["screen", ["none"]],
      ["area", ["skin"]],
      ["skin-detail", ["mole", "rash"]],
    ]);
    expect(s.answers["skin-detail"]).toEqual(["rash", "mole"]);
  });

  it("rejects a session from another pack", () => {
    const other: Pack = { ...pack, id: "other" };
    expectEngineError(() => nextStep(other, createSession(pack)), "pack-mismatch");
  });

  it("does not mutate the previous state", () => {
    const s = run([]);
    const snapshot = JSON.stringify(s);
    answerQuestion(pack, s, "screen", ["none"]);
    expect(JSON.stringify(s)).toBe(snapshot);
  });
});

describe("red flags", () => {
  it("locks the session on the first matching emergency flag", () => {
    const s = run([["screen", ["chest", "sad"]]]);
    expect(s.emergency?.id).toBe("rf-chest");
    expect(nextStep(pack, s)).toEqual({ kind: "emergency", flag: s.emergency });
    expectEngineError(() => answerQuestion(pack, s, "area", ["skin"]), "locked");
    expectEngineError(() => answerDemographic(pack, s, "age", 3), "locked");
    expect(back(pack, s)).toBe(s);
  });

  it("collects urgent flags and raises urgency to same-day", () => {
    const s = run([
      ["screen", ["none"]],
      ["area", ["skin"]],
      ["skin-detail", ["mole"]],
      ["mole-change", ["yes"]],
      ["severity", ["mild"]],
    ]);
    const r = outcomeOf(s);
    expect(r.outcome.id).toBe("derm");
    expect(r.urgency).toBe("same-day");
    expect(r.urgentFlags.map((f) => f.id)).toEqual(["rf-mole"]);
    expect(r.summary.redFlagsPositive).toEqual([{ id: "rf-mole", label: "Changing mole" }]);
  });

  it("evaluates demographic red flags (elderly)", () => {
    const s = run(
      [
        ["screen", ["none"]],
        ["area", ["other"]],
        ["severity", ["severe"]],
      ],
      { age: 85 },
    );
    expect(outcomeOf(s).urgency).toBe("same-day");
  });
});

describe("back", () => {
  it("is a no-op on an empty trail", () => {
    const s = createSession(pack);
    expect(back(pack, s)).toBe(s);
  });

  it("removes the last answer, including demographics", () => {
    let s = run([["screen", ["none"]]]);
    s = back(pack, s);
    expect(s.answers.screen).toBeUndefined();
    expect(s.trail).toHaveLength(2);
    s = back(pack, s);
    expect(s.demographics.sex).toBeUndefined();
    // The safety screen is asked again before the remaining demographic.
    const step = nextStep(pack, s);
    expect(step.kind === "question" && step.question.id).toBe("screen");
  });

  it("prunes answers whose showIf no longer holds", () => {
    // Craft a state where area was answered last (out of normal order).
    const base = run([
      ["screen", ["none"]],
      ["area", ["skin"]],
      ["skin-detail", ["mole"]],
      ["mole-change", ["no"]],
    ]);
    const s: SessionState = {
      ...base,
      trail: [
        ...base.trail.filter((t) => !(t.kind === "question" && t.id === "area")),
        { kind: "question", id: "area" },
      ],
    };
    const b = back(pack, s);
    expect(b.answers.area).toBeUndefined();
    expect(b.answers["skin-detail"]).toBeUndefined();
    expect(b.answers["mole-change"]).toBeUndefined();
    expect(b.trail.map((t) => (t.kind === "question" ? t.id : t.field))).toEqual([
      "age",
      "sex",
      "screen",
    ]);
  });
});

describe("scoring and routing", () => {
  it("picks the highest score", () => {
    const r = outcomeOf(
      run([
        ["screen", ["none"]],
        ["area", ["joint"]],
        ["severity", ["mild"]],
      ]),
    );
    expect(r.outcome.id).toBe("ortho");
    expect(r.scores).toEqual({ derm: 0, ortho: 3, pc: 0, uc: 0 });
    expect(r.urgency).toBe("routine");
    expect(r.rationale[0]).toContain('"Joint"');
  });

  it("breaks ties by outcome order", () => {
    const r = outcomeOf(
      run([
        ["screen", ["none"]],
        ["area", ["both"]],
        ["skin-detail", ["none"]],
        ["severity", ["mild"]],
      ]),
    );
    expect(r.scores.derm).toBe(2);
    expect(r.scores.ortho).toBe(2);
    expect(r.outcome.id).toBe("derm");
  });

  it("uses the fallback when nothing scores", () => {
    const r = outcomeOf(
      run([
        ["screen", ["none"]],
        ["area", ["other"]],
        ["severity", ["mild"]],
      ]),
    );
    expect(r.outcome.id).toBe("pc");
    expect(r.rationale[0]).toContain("default route");
  });

  it("first matching forcing rule wins; every urgency rule raises", () => {
    const r = outcomeOf(
      run(
        [
          ["screen", ["none"]],
          ["area", ["joint"]],
          ["severity", ["severe"]],
        ],
        { sex: "female" },
      ),
    );
    expect(r.outcome.id).toBe("uc");
    expect(r.urgency).toBe("same-day");
    expect(r.rationale.some((x) => x.includes("Severe joint problem."))).toBe(true);
    expect(r.rationale.some((x) => x.includes("Severe."))).toBe(true);
  });

  it("raises urgency without changing outcome", () => {
    const r = outcomeOf(
      run([
        ["screen", ["none"]],
        ["area", ["skin"]],
        ["skin-detail", ["rash"]],
        ["severity", ["severe"]],
      ]),
    );
    expect(r.outcome.id).toBe("derm");
    expect(r.urgency).toBe("within-days");
  });

  it("never lowers urgency below the outcome default", () => {
    const p: Pack = {
      ...pack,
      routing: [
        { when: { answered: "severity" }, outcome: "uc", urgencyAtLeast: "routine", reason: "r" },
      ],
    };
    const r = outcomeOf(
      run(
        [
          ["screen", ["none"]],
          ["area", ["other"]],
          ["severity", ["mild"]],
        ],
        {},
        p,
      ),
      p,
    );
    expect(r.urgency).toBe("same-day");
  });

  it("throws on a pack with a dangling outcome", () => {
    const p: Pack = { ...pack, routing: [], fallbackOutcome: "ghost" };
    const s = run(
      [
        ["screen", ["none"]],
        ["area", ["other"]],
        ["severity", ["mild"]],
      ],
      {},
      p,
    );
    expectEngineError(() => nextStep(p, s), "invalid-pack");
  });
});

describe("summary", () => {
  const s = run(
    [
      ["screen", ["none"]],
      ["area", ["skin"]],
      ["skin-detail", ["rash", "mole"]],
      ["mole-change", ["no"]],
      ["severity", ["mild"]],
    ],
    { age: 95 },
  );
  const summary = outcomeOf(s).summary;

  it("lists answered items in asked order with labels", () => {
    expect(summary.items.map((i) => i.questionId)).toEqual([
      "screen",
      "area",
      "skin-detail",
      "mole-change",
      "severity",
    ]);
    expect(summary.items[2]?.answers).toEqual([
      { id: "rash", label: "Rash" },
      { id: "mole", label: "Mole" },
    ]);
  });

  it("reports screened-negative flags only when their questions were answered", () => {
    expect(summary.redFlagsScreenedNegative.map((f) => f.id)).toEqual([
      "rf-chest",
      "rf-sad",
      "rf-mole",
      "rf-elderly-severe",
    ]);
    const s2 = run([
      ["screen", ["none"]],
      ["area", ["joint"]],
      ["severity", ["mild"]],
    ]);
    expect(outcomeOf(s2).summary.redFlagsScreenedNegative.map((f) => f.id)).not.toContain(
      "rf-mole",
    );
  });

  it("includes pack, suggestion, demographics and disclaimer", () => {
    expect(summary.pack).toEqual({
      id: "fixture",
      version: "1.2.3",
      title: "Fixture",
      reviewStatus: "draft",
    });
    expect(summary.suggestion).toEqual({
      specialty: "dermatology",
      urgency: "routine",
      outcomeTitle: "Skin",
    });
    expect(summary.demographics).toEqual({ age: 90, sex: "male" });
    expect(summary.disclaimer).toBe(SUMMARY_DISCLAIMER);
  });

  it("rounds BMI to 1 dp", () => {
    const p: Pack = { ...pack, demographics: ["height", "weight"] };
    let st = createSession(p);
    st = answerDemographic(p, st, "height", 172);
    st = answerDemographic(p, st, "weight", 81.3);
    for (const [q, o] of [
      ["screen", ["none"]],
      ["area", ["other"]],
      ["severity", ["mild"]],
    ] as const) {
      st = answerQuestion(p, st, q, o);
    }
    expect(outcomeOf(st, p).summary.demographics.bmi).toBe(27.5);
  });

  it("renders plain text", () => {
    const text = summaryToText(summary);
    expect(text).toContain("SignpostCare clinician summary");
    expect(text).toContain("Fixture (fixture v1.2.3, draft, not yet clinician-reviewed)");
    expect(text).toContain("Suggested: Dermatology (skin), Routine appointment");
    expect(text).toContain("Age 90+");
    expect(text).toContain("3. Which skin issue?\n   - Rash\n   - Mole");
    expect(text).toContain("Red flags positive:\n- (none)");
    expect(text).toContain("- Changing mole");
    expect(text.endsWith(SUMMARY_DISCLAIMER)).toBe(true);
  });

  it("renders empty items and full demographics", () => {
    const text = summaryToText({
      ...summary,
      items: [],
      demographics: { age: 40, sex: "female", heightCm: 160, weightKg: 60, bmi: 23.4 },
      pack: { ...summary.pack, reviewStatus: "clinician-reviewed" },
    });
    expect(text).toContain("Answers:\n- (none)");
    expect(text).toContain("Age 40, Sex at birth female, Height 160 cm, Weight 60 kg, BMI 23.4");
    expect(text).toContain("clinician-reviewed)");
  });
});
