import { describe, expect, it } from "vitest";
import type { Pack } from "../schema";
import { fixturePack } from "./fixture.test-helpers";
import { validatePack } from "./index";
import { formatPath } from "./validate";

function issuesOf(mutate: (p: Pack) => void): { path: string; message: string }[] {
  const p = structuredClone(fixturePack());
  mutate(p);
  const r = validatePack(p);
  return r.ok ? [] : r.issues;
}

const q = (p: Pack, i: number) => {
  const x = p.questions[i];
  if (!x) throw new Error("no question");
  return x;
};

describe("validatePack", () => {
  it("accepts the fixture", () => {
    const r = validatePack(fixturePack());
    expect(r.ok).toBe(true);
  });

  it("reports schema errors with paths", () => {
    const r = validatePack({ ...fixturePack(), id: "Bad Id" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0]?.path).toBe("id");
    const r2 = validatePack(null);
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.issues[0]?.path).toBe("(root)");
  });

  it("formats paths", () => {
    expect(formatPath(["questions", 2, "options", 0, "id"])).toBe("questions[2].options[0].id");
    expect(formatPath([])).toBe("(root)");
  });

  it("finds duplicate ids", () => {
    const issues = issuesOf((p) => {
      q(p, 1).id = "screen";
      q(p, 0).options.push({ id: "chest", label: "Again" });
      p.outcomes.push({ ...(p.outcomes[0] as Pack["outcomes"][number]) });
      p.redFlags.push({ ...(p.redFlags[0] as Pack["redFlags"][number]) });
    });
    const paths = issues.map((i) => i.path);
    expect(paths).toContain("questions[1].id");
    expect(paths).toContain("questions[0].options[3].id");
    expect(paths).toContain("outcomes[4].id");
    expect(paths).toContain("redFlags[4].id");
  });

  it("checks condition references", () => {
    const issues = issuesOf((p) => {
      q(p, 2).showIf = { q: "area", any: ["skin", "nope"] };
      p.redFlags[0] = {
        ...(p.redFlags[0] as Pack["redFlags"][number]),
        when: { q: "ghost", is: "x" },
      };
      p.routing[0] = {
        when: { allOf: [{ answered: "severity" }, { not: { q: "severity", is: "nah" } }] },
        urgencyAtLeast: "within-days",
        reason: "r",
      };
    });
    expect(issues).toContainEqual({
      path: "questions[2].showIf",
      message: 'Question "area" has no option "nope".',
    });
    expect(issues).toContainEqual({
      path: "redFlags[0].when",
      message: 'Unknown question "ghost".',
    });
    expect(issues).toContainEqual({
      path: "routing[0].when.allOf[1].not",
      message: 'Question "severity" has no option "nah".',
    });
  });

  it("rejects showIf referencing later questions or itself (no cycles)", () => {
    const issues = issuesOf((p) => {
      q(p, 1).showIf = { q: "severity", is: "mild" };
      q(p, 4).showIf = { anyOf: [{ answered: "severity" }, { answered: "screen" }] };
    });
    const paths = issues.map((i) => i.path);
    expect(paths).toContain("questions[1].showIf");
    expect(paths).toContain("questions[4].showIf.anyOf[0]");
    expect(paths).not.toContain("questions[4].showIf.anyOf[1]");
  });

  it("requires demographics used by conditions", () => {
    const issues = issuesOf((p) => {
      p.demographics = ["sex"];
      p.routing.push({ when: { bmi: { gte: 30 } }, urgencyAtLeast: "routine", reason: "r" });
    });
    expect(issues.map((i) => i.message).join(" ")).toContain("never asks for age");
    expect(issues.filter((i) => i.path === "routing[3].when")).toHaveLength(2);
  });

  it("checks outcome references", () => {
    const issues = issuesOf((p) => {
      q(p, 1).options[0] = { id: "skin", label: "Skin", score: { nope: 1 } };
      p.routing[1] = { when: { answered: "area" }, outcome: "ghost", reason: "r" };
      p.fallbackOutcome = "missing";
    });
    const paths = issues.map((i) => i.path);
    expect(paths).toContain("questions[1].options[0].score.nope");
    expect(paths).toContain("routing[1].outcome");
    expect(paths).toContain("fallbackOutcome");
  });

  it("flags unreachable outcomes", () => {
    const issues = issuesOf((p) => {
      p.routing = [];
    });
    expect(issues).toEqual([
      { path: "outcomes[3]", message: 'Outcome "uc" is unreachable (no score, rule or fallback).' },
    ]);
  });

  it("only allows exclusive on multi questions", () => {
    const issues = issuesOf((p) => {
      const opt = q(p, 1).options[3];
      if (opt) opt.exclusive = true;
    });
    expect(issues.map((i) => i.path)).toEqual(["questions[1].options[3].exclusive"]);
  });

  it("requires body-map questions to use body regions", () => {
    expect(issuesOf((p) => (q(p, 1).display = "body-map")).map((i) => i.path)).toEqual([
      "questions[1].options",
    ]);
    const ok = issuesOf((p) => {
      q(p, 1).display = "body-map";
      const opt = q(p, 1).options[3];
      if (opt) opt.id = "knee";
    });
    expect(ok).toEqual([]);
  });

  it("restricts emergency flag actions", () => {
    const issues = issuesOf((p) => {
      p.redFlags[0] = {
        ...(p.redFlags[0] as Pack["redFlags"][number]),
        action: "urgent-care-today",
      };
    });
    expect(issues.map((i) => i.path)).toEqual(["redFlags[0].action"]);
  });

  it("rejects continueWith pointing at itself", () => {
    const issues = issuesOf((p) => {
      p.outcomes[0] = { ...(p.outcomes[0] as Pack["outcomes"][number]), continueWith: "fixture" };
    });
    expect(issues.map((i) => i.path)).toEqual(["outcomes[0].continueWith"]);
  });

  it("flags duplicate demographics", () => {
    const issues = issuesOf((p) => {
      p.demographics = ["age", "sex", "age"];
    });
    expect(issues.map((i) => i.path)).toEqual(["demographics[2]"]);
  });
});
