import { describe, expect, it } from "vitest";
import { PACKS, ROUTER_PACK_ID } from "@/core/packs";
import { elementSnippet, scriptSnippet } from "@/lib/snippets";
import {
  FAQ_A_MAX,
  FAQ_Q_MAX,
  MAX_FAQS,
  parseFaqs,
  parseQuickStarts,
  resolveQuickStarts,
  sanitizeFaqs,
} from "./clinicInfo";
import { resolvePacks } from "./packs";

const KNOWN = new Set(PACKS.map((p) => p.id));
const offered = (packs: string[] | "all") => resolvePacks({ packs }, PACKS, ROUTER_PACK_ID);
const ids = (ps: readonly { id: string }[]) => ps.map((p) => p.id);

describe("parseFaqs", () => {
  it("parses valid JSON Q&A pairs", () => {
    expect(parseFaqs('[{"q":"Hours?","a":"9 to 5"}]')).toEqual([{ q: "Hours?", a: "9 to 5" }]);
  });

  it("rejects bad JSON, non-arrays and empty results without throwing", () => {
    expect(parseFaqs("[{q:1}")).toBeUndefined();
    expect(parseFaqs('{"q":"a","a":"b"}')).toBeUndefined();
    expect(parseFaqs("[]")).toBeUndefined();
    expect(parseFaqs("")).toBeUndefined();
    expect(parseFaqs(null)).toBeUndefined();
    expect(parseFaqs("x".repeat(20_000))).toBeUndefined();
  });

  it("drops malformed and empty items, keeps the rest", () => {
    const raw = JSON.stringify([
      { q: "Parking?", a: "Free lot behind the building." },
      { q: 3, a: "x" },
      { q: "No answer" },
      { q: "   ", a: "blank question" },
      "string",
      null,
      { q: "Insurance?", a: "Most plans.", extra: "ignored" },
    ]);
    expect(parseFaqs(raw)).toEqual([
      { q: "Parking?", a: "Free lot behind the building." },
      { q: "Insurance?", a: "Most plans." },
    ]);
  });

  it(`keeps at most ${MAX_FAQS}`, () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ q: `Q${i}`, a: `A${i}` }));
    const out = parseFaqs(JSON.stringify(many));
    expect(out).toHaveLength(MAX_FAQS);
    expect(out?.[0]?.q).toBe("Q0");
  });

  it("caps length and strips control and bidi characters", () => {
    const [f] = sanitizeFaqs([
      {
        q: `Hi\u0000‮ ${"q".repeat(200)}`,
        a: `Line 1\r\nLine 2\n\n\n\nEnd\u0007 ${"a".repeat(900)}`,
      },
    ]);
    expect(f?.q.length).toBeLessThanOrEqual(FAQ_Q_MAX);
    expect(f?.q.startsWith("Hi q")).toBe(true);
    expect(f?.a.length).toBeLessThanOrEqual(FAQ_A_MAX);
    // Newlines survive in answers (max one blank line); other controls don't.
    expect(f?.a.startsWith("Line 1\nLine 2\n\nEnd a")).toBe(true);
  });

  it("turns newlines in questions into spaces", () => {
    expect(sanitizeFaqs([{ q: "Open\non Sundays?", a: "No" }])[0]?.q).toBe("Open on Sundays?");
  });
});

describe("parseQuickStarts", () => {
  it("keeps known ids in order, deduped; drops unknown and invalid ids", () => {
    expect(parseQuickStarts(" Pediatrics, nope,dermatology,pediatrics,<x>", KNOWN)).toEqual([
      "pediatrics",
      "dermatology",
    ]);
  });
  it('"none" turns chips off; nothing valid means defaults', () => {
    expect(parseQuickStarts("none", KNOWN)).toEqual([]);
    expect(parseQuickStarts("nope,also-nope", KNOWN)).toBeUndefined();
    expect(parseQuickStarts("", KNOWN)).toBeUndefined();
    expect(parseQuickStarts(null, KNOWN)).toBeUndefined();
  });
  it("caps the list at 8", () => {
    expect(parseQuickStarts([...KNOWN].join(","), KNOWN)).toHaveLength(8);
  });
});

describe("resolveQuickStarts", () => {
  it("defaults to six common topics from the offered packs, router excluded", () => {
    expect(ids(resolveQuickStarts(undefined, offered("all")))).toEqual([
      "dermatology",
      "pediatrics",
      "orthopedics",
      "mental-health",
      "cardiology",
      "ophthalmology",
    ]);
  });

  it("only offers packs the clinic enabled (no child chip without pediatrics)", () => {
    const r = resolveQuickStarts(undefined, offered(["general", "dental", "dermatology"]));
    expect(ids(r)).toEqual(["dermatology", "dental"]);
    expect(ids(r)).not.toContain("pediatrics");
  });

  it("uses the clinic's order, dropping packs that aren't offered", () => {
    const o = offered(["general", "dermatology", "ent"]);
    expect(ids(resolveQuickStarts(["ent", "pediatrics", "general"], o))).toEqual([
      "ent",
      "general",
    ]);
    expect(resolveQuickStarts([], o)).toEqual([]);
    // Every chosen pack gone: back to defaults rather than an empty row.
    expect(ids(resolveQuickStarts(["pediatrics"], o))).toEqual(["dermatology", "ent"]);
  });
});

describe("FAQ attribute in the embed snippet", () => {
  const faqs = [
    { q: `Do you take "Blue Cross"?`, a: `Yes, we're in network. <b>Bring</b> your card & ID.` },
    { q: "Parking?", a: "Lot's free\nafter 5pm." },
  ];

  it.each([
    ["element", elementSnippet, "signpost-care", "faqs"],
    ["script", scriptSnippet, "script", "data-faqs"],
  ] as const)("%s snippet round-trips quotes, apostrophes and markup", (_, make, tag, attr) => {
    const html = make({ packs: "all", faqs, quickStarts: ["dermatology"] }, "https://x.org/w.js");
    // The attribute value never contains a raw double quote or angle bracket.
    const raw = html.match(new RegExp(`\\s${attr}="([^"]*)"`))?.[1];
    expect(raw).toBeDefined();
    expect(raw).not.toMatch(/[<>]/);
    const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
    const el = doc.querySelector(tag);
    expect(parseFaqs(el?.getAttribute(attr))).toEqual(faqs);
  });

  it("leaves out empty rows and writes quick-starts / none", () => {
    const html = elementSnippet(
      { packs: "all", faqs: [{ q: " ", a: "x" }], quickStarts: [] },
      "https://x.org/w.js",
    );
    expect(html).not.toContain("faqs=");
    expect(html).toContain('quick-starts="none"');
  });
});
