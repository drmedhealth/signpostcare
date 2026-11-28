import { isBodyRegion } from "../bodyRegions";
import { type Condition, type Pack, PackSchema, type RedFlagAction } from "../schema";
import { conditionRefs } from "./conditions";
import type { PackIssue } from "./types";

/** Actions allowed on an emergency (hard-stop) red flag. */
export const EMERGENCY_ACTIONS: readonly RedFlagAction[] = [
  "call-911",
  "call-988",
  "go-to-er",
  "poison-control",
];

/** Formats a zod-style path as `questions[2].options[0].id`. */
export function formatPath(path: readonly PropertyKey[]): string {
  let out = "";
  for (const p of path) {
    if (typeof p === "number") out += `[${p}]`;
    else out += out ? `.${String(p)}` : String(p);
  }
  return out || "(root)";
}

function duplicates(ids: readonly string[]): Set<number> {
  const seen = new Set<string>();
  const dups = new Set<number>();
  ids.forEach((id, i) => {
    if (seen.has(id)) dups.add(i);
    seen.add(id);
  });
  return dups;
}

/** Referential checks on an already schema-valid pack. */
export function checkReferences(pack: Pack): PackIssue[] {
  const issues: PackIssue[] = [];
  const add = (path: string, message: string) => issues.push({ path, message });

  // --- unique ids ---------------------------------------------------------
  for (const i of duplicates(pack.questions.map((q) => q.id))) {
    add(`questions[${i}].id`, `Duplicate question id "${pack.questions[i]?.id}".`);
  }
  pack.questions.forEach((q, qi) => {
    for (const i of duplicates(q.options.map((o) => o.id))) {
      add(`questions[${qi}].options[${i}].id`, `Duplicate option id "${q.options[i]?.id}".`);
    }
  });
  for (const i of duplicates(pack.outcomes.map((o) => o.id))) {
    add(`outcomes[${i}].id`, `Duplicate outcome id "${pack.outcomes[i]?.id}".`);
  }
  for (const i of duplicates(pack.redFlags.map((f) => f.id))) {
    add(`redFlags[${i}].id`, `Duplicate red flag id "${pack.redFlags[i]?.id}".`);
  }
  for (const i of duplicates(pack.demographics)) {
    add(`demographics[${i}]`, `Duplicate demographic "${pack.demographics[i]}".`);
  }

  // The first question is asked before demographics (safety screen first), so
  // it must always be shown and cannot depend on anything.
  if (pack.questions[0]?.showIf !== undefined) {
    add("questions[0].showIf", "The first question is always asked first and cannot have showIf.");
  }

  const qIndex = new Map(pack.questions.map((q, i) => [q.id, i] as const));
  const outcomeIds = new Set(pack.outcomes.map((o) => o.id));

  // --- conditions ---------------------------------------------------------
  /** `beforeIndex` limits references to earlier questions (showIf: no cycles). */
  const checkCondition = (c: Condition, path: string, beforeIndex?: number) => {
    const refs = conditionRefs(c);
    for (const r of refs.questions) {
      const at = `${path}${r.path}`;
      const idx = qIndex.get(r.q);
      const question = idx === undefined ? undefined : pack.questions[idx];
      if (idx === undefined || !question) {
        add(at, `Unknown question "${r.q}".`);
        continue;
      }
      if (beforeIndex !== undefined && idx >= beforeIndex) {
        add(at, `showIf may only reference earlier questions; "${r.q}" is not earlier.`);
      }
      for (const opt of r.options) {
        if (!question.options.some((o) => o.id === opt)) {
          add(at, `Question "${r.q}" has no option "${opt}".`);
        }
      }
    }
    for (const d of refs.demographics) {
      const needed = d.field === "bmi" ? (["height", "weight"] as const) : ([d.field] as const);
      for (const f of needed) {
        if (!pack.demographics.includes(f)) {
          add(`${path}${d.path}`, `Condition uses ${d.field} but the pack never asks for ${f}.`);
        }
      }
    }
  };

  pack.questions.forEach((q, qi) => {
    const base = `questions[${qi}]`;
    if (q.showIf) checkCondition(q.showIf, `${base}.showIf`, qi);
    q.options.forEach((o, oi) => {
      if (o.exclusive && q.kind !== "multi") {
        add(`${base}.options[${oi}].exclusive`, "exclusive is only allowed on multi questions.");
      }
      for (const key of Object.keys(o.score ?? {})) {
        if (!outcomeIds.has(key)) {
          add(`${base}.options[${oi}].score.${key}`, `Unknown outcome "${key}".`);
        }
      }
    });
    if (q.display === "body-map" && !q.options.some((o) => isBodyRegion(o.id))) {
      add(`${base}.options`, "A body-map question needs options whose ids are BODY_REGIONS.");
    }
  });

  pack.redFlags.forEach((f, i) => {
    checkCondition(f.when, `redFlags[${i}].when`);
    if (f.level === "emergency" && !EMERGENCY_ACTIONS.includes(f.action)) {
      add(
        `redFlags[${i}].action`,
        `Emergency flags must use ${EMERGENCY_ACTIONS.join(", ")}; got "${f.action}".`,
      );
    }
  });

  pack.routing.forEach((r, i) => {
    checkCondition(r.when, `routing[${i}].when`);
    if (r.outcome !== undefined && !outcomeIds.has(r.outcome)) {
      add(`routing[${i}].outcome`, `Unknown outcome "${r.outcome}".`);
    }
  });

  if (!outcomeIds.has(pack.fallbackOutcome)) {
    add("fallbackOutcome", `Unknown outcome "${pack.fallbackOutcome}".`);
  }

  // --- reachability -------------------------------------------------------
  const reachable = new Set<string>([pack.fallbackOutcome]);
  for (const q of pack.questions) {
    for (const o of q.options) {
      for (const [k, v] of Object.entries(o.score ?? {})) if (v > 0) reachable.add(k);
    }
  }
  for (const r of pack.routing) if (r.outcome) reachable.add(r.outcome);
  pack.outcomes.forEach((o, i) => {
    if (!reachable.has(o.id)) {
      add(`outcomes[${i}]`, `Outcome "${o.id}" is unreachable (no score, rule or fallback).`);
    }
    if (o.continueWith === pack.id) {
      add(`outcomes[${i}].continueWith`, "An outcome cannot continue with its own pack.");
    }
  });

  return issues;
}

export function validatePack(
  input: unknown,
): { ok: true; pack: Pack } | { ok: false; issues: PackIssue[] } {
  const parsed = PackSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({ path: formatPath(i.path), message: i.message })),
    };
  }
  const issues = checkReferences(parsed.data);
  return issues.length ? { ok: false, issues } : { ok: true, pack: parsed.data };
}
