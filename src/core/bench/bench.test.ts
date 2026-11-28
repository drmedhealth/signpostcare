import { describe, expect, it } from "vitest";
import { PACKS } from "../packs";
import { formatBenchReport, runBench, runVignette } from "./runBench";
import { VIGNETTES } from "./vignettes";

describe("TriageBench", () => {
  const report = runBench();

  it("has at least 60 vignettes with unique ids, covering every pack", () => {
    expect(VIGNETTES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(VIGNETTES.map((v) => v.id)).size).toBe(VIGNETTES.length);
    for (const p of PACKS)
      expect(
        VIGNETTES.some((v) => v.packId === p.id),
        p.id,
      ).toBe(true);
  });

  it("runs every vignette without errors", () => {
    expect(report.errors.map((r) => `${r.id}: ${r.errors.join("; ")}`)).toEqual([]);
  });

  it("has no unused answers (vignettes stay in sync with packs)", () => {
    const unused = report.results.filter((r) => r.unusedAnswers.length);
    expect(unused.map((r) => `${r.id}: ${r.unusedAnswers.join(", ")}`)).toEqual([]);
  });

  it("never under-triages", () => {
    expect(report.underTriage.map((r) => `${r.id}: ${r.underTriage}`)).toEqual([]);
  });

  it("reports specialty mismatches", () => {
    if (report.specialtyMismatches.length || process.env.BENCH_REPORT) {
      console.warn(formatBenchReport(report));
    }
    // Mismatches are a review signal, not a safety failure, so they don't fail CI.
    expect(report.total).toBe(VIGNETTES.length);
  });

  it("detects under-triage and errors in the runner itself", () => {
    const r = runVignette({
      id: "x",
      packId: "general",
      description: "expects emergency that does not happen",
      demographics: { age: 30 },
      answers: {
        "main-concern": ["skin"],
        duration: ["today"],
        severity: ["mild"],
        trend: ["same"],
      },
      expect: { emergency: true, specialty: "cardiology" },
    });
    expect(r.underTriage).toMatch(/emergency/);
    expect(r.specialtyMismatch).toMatch(/cardiology/);

    const r2 = runVignette({
      id: "y",
      packId: "general",
      description: "under minUrgency",
      demographics: { age: 30 },
      answers: {
        "main-concern": ["skin"],
        duration: ["today"],
        severity: ["mild"],
        trend: ["same"],
      },
      expect: { minUrgency: "same-day" },
    });
    expect(r2.underTriage).toMatch(/same-day/);

    expect(
      runVignette({ id: "z", packId: "nope", description: "", answers: {}, expect: {} }).errors,
    ).toHaveLength(1);
    const missing = runVignette({
      id: "m",
      packId: "general",
      description: "",
      answers: {},
      expect: {},
    });
    expect(missing.errors[0]).toMatch(/demographic/);
    const overVignette = {
      id: "o",
      packId: "general",
      description: "",
      demographics: { age: 30 },
      answers: { "emergency-now": ["chest-pain"] },
      expect: { emergency: false },
    };
    expect(runVignette(overVignette).overTriage).toMatch(/now-chest-pain/);
    expect(formatBenchReport(runBench([overVignette]))).toContain("OVER o");
  });
});
