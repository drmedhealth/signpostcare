import { describe, expect, it } from "vitest";
import { buildPrompt, findUnsafeText, validateOutput } from "../src/prompts";
import { explainReq, localizeReq, narrativeReq } from "./helpers";

describe("findUnsafeText", () => {
  it.each([
    "You likely have an infection.",
    "You may have a sprain.",
    "It sounds like bronchitis.",
    "This could indicate a differential of several things.",
    "Try acetaminophen for the pain.",
    "Use 5 ml twice a day.",
    "Ask for a prescription.",
  ])("flags %j", (text) => {
    expect(findUnsafeText({ text }, {})).not.toBeNull();
  });

  it.each([
    "This is not a diagnosis. A neurologist can help you understand next steps.",
    "You may have questions for the clinician.",
    "You may have to wait a little for an appointment.",
    "Bring a list of your questions to the visit.",
  ])("allows %j", (text) => {
    expect(findUnsafeText({ text }, {})).toBeNull();
  });

  it("ignores patterns already present in the clinic's source text", () => {
    const source = { prompt: "Do you take antibiotics or steroids right now?" };
    expect(findUnsafeText({ prompt: "Are you taking antibiotics?" }, source)).toBeNull();
  });

  it("checks urgency lowering only above routine, and delay for emergencies", () => {
    const out = { explanation: "There is no rush." };
    expect(findUnsafeText(out, {}, "routine")).toBeNull();
    expect(findUnsafeText(out, {}, "same-day")).toBe("urgency lowered");
    const later = { explanation: "Call your clinic tomorrow." };
    expect(findUnsafeText(later, {}, "within-days")).toBeNull();
    expect(findUnsafeText(later, {}, "emergency")).toBe("urgency lowered");
  });
});

describe("validateOutput", () => {
  it("requires identical option ids, order and help/hint presence", () => {
    const base = {
      prompt: "¿Dónde?",
      options: [
        { id: "head", label: "Cabeza" },
        { id: "chest", label: "Pecho", hint: "Frente" },
      ],
    };
    expect(validateOutput(localizeReq, JSON.stringify(base)).ok).toBe(true);
    const extra = { ...base, options: [...base.options, { id: "leg", label: "Pierna" }] };
    expect(validateOutput(localizeReq, JSON.stringify(extra))).toEqual({
      ok: false,
      reason: "option ids changed",
    });
    const help = { ...base, help: "Ayuda" };
    expect(validateOutput(localizeReq, JSON.stringify(help)).ok).toBe(false);
    const noHint = { ...base, options: [base.options[0], { id: "chest", label: "Pecho" }] };
    expect(validateOutput(localizeReq, JSON.stringify(noHint)).ok).toBe(false);
  });

  it("rejects non-JSON, extra keys and over-long fields", () => {
    expect(validateOutput(narrativeReq, "hello").ok).toBe(false);
    expect(validateOutput(narrativeReq, JSON.stringify({ narrative: "x", extra: 1 })).ok).toBe(
      false,
    );
    expect(validateOutput(narrativeReq, JSON.stringify({ narrative: "x".repeat(1501) })).ok).toBe(
      false,
    );
  });

  it("drops provider nulls for optional fields", () => {
    const out = {
      prompt: "¿Dónde?",
      help: null,
      options: [
        { id: "head", label: "Cabeza", hint: null },
        { id: "chest", label: "Pecho", hint: "Frente" },
      ],
    };
    expect(validateOutput(localizeReq, JSON.stringify(out)).ok).toBe(true);
  });
});

describe("buildPrompt", () => {
  it("puts request data only in the user turn, as JSON", () => {
    const p = buildPrompt(explainReq);
    expect(p.system).not.toContain(explainReq.outcome.title);
    expect(p.user).toContain(JSON.stringify(explainReq.outcome));
    expect(p.user).toContain("Urgency (do not change): within-days");
    expect(p.patientFacing).toBe(true);
    expect(buildPrompt(narrativeReq).patientFacing).toBe(false);
  });
});
