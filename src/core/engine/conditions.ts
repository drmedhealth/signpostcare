import type { Condition, DemographicField, Demographics } from "../schema";
import type { Answers } from "./types";

export interface ConditionContext {
  answers: Answers;
  demographics: Demographics;
}

/** BMI = kg / m². Undefined when height or weight is unknown. */
export function computeBmi(d: Demographics): number | undefined {
  if (d.heightCm === undefined || d.weightKg === undefined || d.heightCm <= 0) return undefined;
  const m = d.heightCm / 100;
  return d.weightKg / (m * m);
}

function inRange(value: number | undefined, r: { gte?: number; lt?: number }): boolean {
  // Unknown values never match, so a missing demographic can't trigger or skip anything silently.
  if (value === undefined) return false;
  if (r.gte !== undefined && value < r.gte) return false;
  if (r.lt !== undefined && value >= r.lt) return false;
  return true;
}

export function evaluateCondition(c: Condition, ctx: ConditionContext): boolean {
  if ("allOf" in c) return c.allOf.every((x) => evaluateCondition(x, ctx));
  if ("anyOf" in c) return c.anyOf.some((x) => evaluateCondition(x, ctx));
  if ("not" in c) return !evaluateCondition(c.not, ctx);
  if ("answered" in c) return (ctx.answers[c.answered]?.length ?? 0) > 0;
  if ("age" in c) return inRange(ctx.demographics.age, c.age);
  if ("sex" in c) return ctx.demographics.sex === c.sex;
  if ("bmi" in c) return inRange(computeBmi(ctx.demographics), c.bmi);
  const chosen = ctx.answers[c.q] ?? [];
  if ("is" in c) return chosen.includes(c.is);
  if ("any" in c) return c.any.some((o) => chosen.includes(o));
  return c.all.every((o) => chosen.includes(o));
}

/** A question (and the option ids) a condition refers to. */
export interface QuestionRef {
  q: string;
  options: string[];
  /** Dotted path of the leaf inside the condition, e.g. "allOf[1]". */
  path: string;
}

export interface ConditionRefs {
  questions: QuestionRef[];
  demographics: { field: DemographicField | "bmi"; path: string }[];
}

/** Collects every question/demographic reference inside a condition. */
export function conditionRefs(c: Condition, path = ""): ConditionRefs {
  const out: ConditionRefs = { questions: [], demographics: [] };
  const merge = (r: ConditionRefs) => {
    out.questions.push(...r.questions);
    out.demographics.push(...r.demographics);
  };
  if ("allOf" in c) c.allOf.forEach((x, i) => merge(conditionRefs(x, `${path}.allOf[${i}]`)));
  else if ("anyOf" in c) c.anyOf.forEach((x, i) => merge(conditionRefs(x, `${path}.anyOf[${i}]`)));
  else if ("not" in c) merge(conditionRefs(c.not, `${path}.not`));
  else if ("answered" in c) out.questions.push({ q: c.answered, options: [], path });
  else if ("age" in c) out.demographics.push({ field: "age", path });
  else if ("sex" in c) out.demographics.push({ field: "sex", path });
  else if ("bmi" in c) out.demographics.push({ field: "bmi", path });
  else if ("is" in c) out.questions.push({ q: c.q, options: [c.is], path });
  else if ("any" in c) out.questions.push({ q: c.q, options: c.any, path });
  else out.questions.push({ q: c.q, options: c.all, path });
  return out;
}

/** Ids of every question a condition mentions. */
export const referencedQuestionIds = (c: Condition): string[] => [
  ...new Set(conditionRefs(c).questions.map((r) => r.q)),
];
