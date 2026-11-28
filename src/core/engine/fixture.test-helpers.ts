import type { Pack } from "../schema";

/** A small but complete pack used by the engine unit tests. */
export function fixturePack(): Pack {
  return {
    schema: 1,
    id: "fixture",
    version: "1.2.3",
    title: "Fixture",
    specialty: "primary-care",
    tagline: "Test pack",
    audience: "adult",
    icon: "Stethoscope",
    accent: "#38bdf8",
    demographics: ["age", "sex"],
    review: { status: "draft", reviewers: [], sources: [{ title: "Test source" }] },
    questions: [
      {
        id: "screen",
        prompt: "Any of these?",
        kind: "multi",
        options: [
          { id: "chest", label: "Chest pain" },
          { id: "sad", label: "Thoughts of self-harm" },
          { id: "none", label: "None of these", exclusive: true },
        ],
      },
      {
        id: "area",
        prompt: "What is it about?",
        kind: "single",
        options: [
          { id: "skin", label: "Skin", score: { derm: 3 } },
          { id: "joint", label: "Joint", score: { ortho: 3 } },
          { id: "both", label: "Both", score: { derm: 2, ortho: 2 } },
          { id: "other", label: "Something else" },
        ],
      },
      {
        id: "skin-detail",
        prompt: "Which skin issue?",
        kind: "multi",
        showIf: { q: "area", any: ["skin", "both"] },
        options: [
          { id: "rash", label: "Rash", score: { derm: 1 } },
          { id: "mole", label: "Mole", score: { derm: 2 } },
          { id: "none", label: "None", exclusive: true },
        ],
      },
      {
        id: "mole-change",
        prompt: "Has the mole changed?",
        kind: "single",
        showIf: { q: "skin-detail", is: "mole" },
        options: [
          { id: "yes", label: "Yes" },
          { id: "no", label: "No" },
        ],
      },
      {
        id: "severity",
        prompt: "How bad is it?",
        kind: "single",
        options: [
          { id: "mild", label: "Mild" },
          { id: "severe", label: "Severe" },
        ],
      },
    ],
    redFlags: [
      {
        id: "rf-chest",
        when: { q: "screen", is: "chest" },
        level: "emergency",
        action: "call-911",
        title: "Call 911",
        message: "Call 911 now.",
        clinicalLabel: "Chest pain",
      },
      {
        id: "rf-sad",
        when: { q: "screen", is: "sad" },
        level: "emergency",
        action: "call-988",
        title: "Call 988",
        message: "Call or text 988.",
        clinicalLabel: "Self-harm thoughts",
      },
      {
        id: "rf-mole",
        when: { q: "mole-change", is: "yes" },
        level: "urgent",
        action: "urgent-care-today",
        title: "Be seen soon",
        message: "Be seen today.",
        clinicalLabel: "Changing mole",
      },
      {
        id: "rf-elderly-severe",
        when: { allOf: [{ age: { gte: 80 } }, { q: "severity", is: "severe" }] },
        level: "urgent",
        action: "urgent-care-today",
        title: "Be seen today",
        message: "Be seen today.",
        clinicalLabel: "Severe symptoms, age 80+",
      },
    ],
    outcomes: [
      { id: "derm", specialty: "dermatology", urgency: "routine", title: "Skin", explanation: "x" },
      {
        id: "ortho",
        specialty: "orthopedics",
        urgency: "routine",
        title: "Bones",
        explanation: "x",
      },
      {
        id: "pc",
        specialty: "primary-care",
        urgency: "routine",
        title: "Primary",
        explanation: "x",
      },
      {
        id: "uc",
        specialty: "urgent-care",
        urgency: "same-day",
        title: "Urgent",
        explanation: "x",
      },
    ],
    routing: [
      { when: { q: "severity", is: "severe" }, urgencyAtLeast: "within-days", reason: "Severe." },
      {
        when: {
          allOf: [
            { q: "area", is: "joint" },
            { q: "severity", is: "severe" },
          ],
        },
        outcome: "uc",
        reason: "Severe joint problem.",
      },
      { when: { sex: "female" }, outcome: "pc", reason: "Female test route." },
    ],
    fallbackOutcome: "pc",
  };
}
