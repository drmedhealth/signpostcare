import { describe, expect, it } from "vitest";
import { validatePack } from "../engine";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_ID } from "./shared";
import { getPack, PACKS, ROUTER_PACK_ID } from "./index";

/** Outcome text must navigate, never diagnose or treat. */
const FORBIDDEN = [
  /you have\b/i,
  /diagnos/i,
  /\bdos(e|age|ing)\b/i,
  /\bmg\b/i,
  /semaglutide|tirzepatide|liraglutide|ozempic|wegovy|mounjaro|zepbound/i,
  /AI doctor|FDA approved|HIPAA compliant/i,
];

describe("bundled packs", () => {
  it("has the router first", () => {
    expect(PACKS[0]?.id).toBe(ROUTER_PACK_ID);
    expect(getPack(ROUTER_PACK_ID)).toBe(PACKS[0]);
    expect(getPack("nope")).toBeUndefined();
  });

  it("has unique pack ids", () => {
    const ids = PACKS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(PACKS.map((p) => [p.id, p] as const))("%s passes validatePack", (_id, pack) => {
    const r = validatePack(pack);
    if (!r.ok) throw new Error(JSON.stringify(r.issues, null, 2));
    expect(r.ok).toBe(true);
  });

  it.each(PACKS.map((p) => [p.id, p] as const))(
    "%s starts with the emergency screen",
    (_id, pack) => {
      expect(pack.questions[0]?.id).toBe(EMERGENCY_SCREEN_ID);
      expect(pack.redFlags.filter((f) => f.level === "emergency").length).toBeGreaterThan(0);
    },
  );

  it.each(PACKS.map((p) => [p.id, p] as const))("%s follows content rules", (_id, pack) => {
    expect(pack.version).toMatch(/^1\.\d+\.\d+$/);
    expect(pack.review.status).toBe("clinician-reviewed");
    expect(pack.review.reviewers).toEqual([
      { name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" },
    ]);
    expect(pack.review.reviewedOn).toBe("2026-11-29");
    expect(pack.review.sources.length).toBeGreaterThanOrEqual(2);
    expect(pack.accent).toBe(SPECIALTIES[pack.specialty].color);
    for (const o of pack.outcomes) {
      const text = [o.title, o.explanation, ...(o.prepare ?? [])].join(" ");
      for (const re of FORBIDDEN) expect(text, `${pack.id}/${o.id}`).not.toMatch(re);
    }
    for (const f of pack.redFlags) {
      for (const re of FORBIDDEN)
        expect(`${f.title} ${f.message}`, `${pack.id}/${f.id}`).not.toMatch(re);
    }
  });

  it("router continueWith targets exist and cover every specialty pack", () => {
    const router = getPack(ROUTER_PACK_ID);
    const targets = router?.outcomes.flatMap((o) => (o.continueWith ? [o.continueWith] : [])) ?? [];
    for (const t of targets) expect(getPack(t), t).toBeDefined();
    const specialtyPacks = PACKS.filter((p) => p.id !== ROUTER_PACK_ID).map((p) => p.id);
    expect([...targets].sort()).toEqual([...specialtyPacks].sort());
  });

  it("every continueWith in any pack exists", () => {
    for (const p of PACKS) {
      for (const o of p.outcomes) if (o.continueWith) expect(getPack(o.continueWith)).toBeDefined();
    }
  });
});
