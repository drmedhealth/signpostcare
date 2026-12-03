import { describe, expect, it } from "vitest";
import { GENERIC_BRING, SPECIALTY_BRING, whatToBring } from "./bring";

describe("whatToBring", () => {
  it("lists the outcome's own items first, then specialty extras, then the basics", () => {
    const list = whatToBring("ophthalmology", ["Photos of the eye"]);
    expect(list[0]).toBe("Photos of the eye");
    expect(list.slice(1, 3)).toEqual(SPECIALTY_BRING.ophthalmology);
    expect(list).toContain("Photo ID");
  });

  it("falls back to the generic list and de-duplicates case-insensitively", () => {
    expect(whatToBring("urgent-care")).toEqual([...GENERIC_BRING]);
    expect(whatToBring("urgent-care", ["photo id", "  "])).toEqual([
      "photo id",
      ...GENERIC_BRING.slice(1),
    ]);
  });

  it("is capped so the card stays compact", () => {
    const many = Array.from({ length: 8 }, (_, i) => `Item ${i}`);
    expect(whatToBring("pediatrics", many)).toHaveLength(10);
  });

  it("holds no dosing or treatment advice", () => {
    const all = [...GENERIC_BRING, ...Object.values(SPECIALTY_BRING).flat()].join(" ");
    expect(all).not.toMatch(/\b(mg|dose|dosing|take \d|diagnos)/i);
  });
});
