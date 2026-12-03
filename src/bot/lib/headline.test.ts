import { describe, expect, it } from "vitest";
import type { ClinicianSummary } from "@/core/engine";
import { displaySummary, isEscalated, outcomeHeadline } from "./headline";

const summary = (urgency: ClinicianSummary["suggestion"]["urgency"]): ClinicianSummary => ({
  pack: { id: "skin", version: "1.0.0", title: "Skin", reviewStatus: "draft" },
  demographics: {},
  items: [],
  redFlagsPositive: [],
  redFlagsScreenedNegative: [],
  suggestion: {
    specialty: "dermatology",
    urgency,
    outcomeTitle: "Book a routine dermatology visit",
  },
  rationale: [],
  disclaimer: "Not a diagnosis.",
});

describe("outcome headline", () => {
  it("keeps the pack title when the urgency was not raised", () => {
    expect(isEscalated("routine", "routine")).toBe(false);
    expect(outcomeHeadline("Book a routine dermatology visit", "routine", "routine")).toBe(
      "Book a routine dermatology visit",
    );
    expect(outcomeHeadline("Be seen today", "same-day", "same-day")).toBe("Be seen today");
  });

  it("never shows a less urgent title once red flags raised the urgency", () => {
    expect(isEscalated("routine", "same-day")).toBe(true);
    const today = outcomeHeadline("Book a routine dermatology visit", "routine", "same-day");
    expect(today).toBe("Be seen today");
    const days = outcomeHeadline("See a dermatology clinician soon", "routine", "within-days");
    expect(days).toBe("Be seen within a few days");
    expect(
      outcomeHeadline("See a cardiology clinician within a few days", "within-days", "same-day"),
    ).toBe("Be seen today");
    for (const h of [today, days]) expect(h).not.toMatch(/routine/i);
  });

  it("applies the same headline to the summary shown, printed and encoded", () => {
    const raised = summary("same-day");
    expect(displaySummary(raised, "routine").suggestion.outcomeTitle).toBe("Be seen today");
    expect(displaySummary(raised, undefined)).toBe(raised);
    const same = summary("routine");
    expect(displaySummary(same, "routine")).toBe(same);
  });
});
