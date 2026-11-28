import { describe, expect, it } from "vitest";
import type { ClinicianSummary } from "@/core/engine";
import { summaryToPrintHtml } from "./print";
import { reviewWording } from "./review";

const summary = (reviewStatus: ClinicianSummary["pack"]["reviewStatus"]): ClinicianSummary => ({
  pack: { id: "p", version: "1.0.0", title: "Test", reviewStatus },
  demographics: {},
  items: [],
  redFlagsPositive: [],
  redFlagsScreenedNegative: [],
  suggestion: { specialty: "dermatology", urgency: "routine", outcomeTitle: "See someone" },
  rationale: [],
  disclaimer: "Care navigation only.",
});

describe("review wording", () => {
  it("maps every status to plain words, never calling released content a draft", () => {
    expect(reviewWording("released")).toBe("guideline-based content");
    expect(reviewWording("draft")).toBe("draft content");
    expect(reviewWording("clinician-reviewed")).toBe("clinician-reviewed");
  });

  it("is used by the printable summary", () => {
    expect(summaryToPrintHtml(summary("released"))).toContain("guideline-based content");
    expect(summaryToPrintHtml(summary("released"))).not.toContain("draft");
    expect(summaryToPrintHtml(summary("draft"))).toContain("draft content");
  });
});
