import { describe, expect, it } from "vitest";
import { ACTION_ORDER, nextStepActions, URGENT_CARE_FALLBACK, type NextStepInput } from "./handoff";

const ALL: Omit<NextStepInput, "urgency"> = {
  specialty: "dermatology",
  pack: "skin",
  clinicName: "Sample Clinic",
  clinicPhone: "+1 (555) 010-0000",
  bookingUrl: "https://clinic.example/book?s={specialty}&u={urgency}&p={pack}",
  telehealthUrl: "https://clinic.example/video?s={specialty}",
  contactUrl: "https://clinic.example/contact",
  urgentCareUrl: "https://clinic.example/urgent",
};
const ids = (input: NextStepInput) => nextStepActions(input).map((a) => a.id);

describe("nextStepActions", () => {
  it("orders by urgency: a human and urgent care first for same-day", () => {
    expect(ids({ ...ALL, urgency: "same-day" })).toEqual([
      "call",
      "urgent-care",
      "book",
      "telehealth",
      "contact",
    ]);
  });

  it("puts self-serve booking first for routine and within-days", () => {
    expect(ids({ ...ALL, urgency: "routine" })).toEqual(["book", "telehealth", "call", "contact"]);
    expect(ids({ ...ALL, urgency: "within-days" })).toEqual([
      "book",
      "call",
      "telehealth",
      "contact",
    ]);
  });

  it("offers nothing for an emergency (the hard stop owns that screen)", () => {
    expect(nextStepActions({ ...ALL, urgency: "emergency" })).toEqual([]);
    expect(Object.keys(ACTION_ORDER)).not.toContain("emergency");
  });

  it("skips what the clinic did not configure, falling back to a public map for urgent care", () => {
    const actions = nextStepActions({ specialty: "ent", pack: "ent", urgency: "same-day" });
    expect(actions).toEqual([
      {
        id: "urgent-care",
        href: URGENT_CARE_FALLBACK,
        label: "Find urgent care",
        external: true,
      },
    ]);
    expect(URGENT_CARE_FALLBACK).toMatch(/^https:\/\/www\.openstreetmap\.org\//);
    expect(nextStepActions({ specialty: "ent", pack: "ent", urgency: "routine" })).toEqual([]);
  });

  it("fills only the routing placeholders and marks web links external", () => {
    const actions = nextStepActions({ ...ALL, urgency: "same-day" });
    const book = actions.find((a) => a.id === "book");
    expect(book?.href).toBe("https://clinic.example/book?s=dermatology&u=same-day&p=skin");
    expect(book?.label).toBe("Book a visit today");
    expect(actions.find((a) => a.id === "telehealth")?.href).toBe(
      "https://clinic.example/video?s=dermatology",
    );
    const call = actions.find((a) => a.id === "call");
    expect(call).toMatchObject({ href: "tel:+15550100000", external: false });
    expect(call?.label).toBe("Call Sample Clinic");
    for (const a of actions) if (a.id !== "call") expect(a.external).toBe(true);
  });

  it("drops non-http(s) links rather than rendering them", () => {
    const actions = nextStepActions({
      ...ALL,
      urgency: "routine",
      bookingUrl: "javascript:alert(1)",
      telehealthUrl: "data:text/html,hi",
      contactUrl: "not a url",
    });
    expect(actions.map((a) => a.id)).toEqual(["call"]);
    const urgent = nextStepActions({
      ...ALL,
      urgency: "same-day",
      urgentCareUrl: "javascript:alert(1)",
    }).find((a) => a.id === "urgent-care");
    expect(urgent?.href).toBe(URGENT_CARE_FALLBACK);
  });
});
