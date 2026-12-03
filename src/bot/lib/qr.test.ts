import { describe, expect, it } from "vitest";
import { summaryToText, type ClinicianSummary } from "@/core/engine";
import { summaryToPrintHtml } from "./print";
import { makeQr, qrPath, QR_MAX_BYTES, qrSvgMarkup, summaryQrText } from "./qr";

const summary = (items = 3): ClinicianSummary => ({
  pack: { id: "skin", version: "1.2.0", title: "Skin", reviewStatus: "draft" },
  demographics: { age: 92, sex: "female" },
  items: Array.from({ length: items }, (_, i) => ({
    questionId: `q${i}`,
    prompt: `Question number ${i} about how things have been lately, in some detail?`,
    answers: [{ id: `a${i}`, label: `Answer ${i} <b>` }],
  })),
  redFlagsPositive: [{ id: "f", label: "Fever" }],
  redFlagsScreenedNegative: [{ id: "n", label: "Spreading redness" }],
  suggestion: {
    specialty: "dermatology",
    urgency: "same-day",
    outcomeTitle: "See a skin clinician",
  },
  rationale: ["Fever raised urgency"],
  disclaimer: "Care navigation only: not a diagnosis.",
});
const bytes = (s: string) => new TextEncoder().encode(s).length;

describe("summaryQrText", () => {
  it("is the full clinician summary when it fits", () => {
    expect(summaryQrText(summary())).toBe(summaryToText(summary()));
  });

  it("switches to a compact form, then drops trailing answers, staying under the limit", () => {
    const long = summary(40);
    const text = summaryQrText(long);
    expect(bytes(text)).toBeLessThanOrEqual(QR_MAX_BYTES);
    expect(text).toContain("Suggested: Dermatology (skin), Today");
    expect(text).toContain("Age 90+");
    expect(text).toContain("Red flags positive: Fever");
    expect(text).toContain("shortened");
    expect(text.trim().endsWith("Not a diagnosis. Verify clinically.")).toBe(true);
  });
});

describe("QR symbol", () => {
  it("turns horizontal runs into one path with a quiet zone", () => {
    const grid = [
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const q = qrPath(3, (r, c) => grid[r]?.[c] === 1, 4);
    expect(q.size).toBe(11);
    expect(q.path).toBe("M4 4h2v1h-2zM5 5h1v1h-1zM6 6h1v1h-1z");
  });

  it("encodes the summary in the browser into a valid square symbol", async () => {
    const q = await makeQr(summaryQrText(summary()));
    // Version v has 4v + 17 modules per side, plus 8 for the quiet zone.
    expect((q.size - 8 - 17) % 4).toBe(0);
    expect(q.path.length).toBeGreaterThan(100);
    const svg = qrSvgMarkup(q, 'Code "x" <y>');
    expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 \d+ \d+"/);
    expect(svg).toContain('aria-label="Code &quot;x&quot; &lt;y>"');
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  });
});

describe("print layout", () => {
  it("embeds the QR, stays offline and escapes answers", async () => {
    const q = await makeQr("hello");
    const html = summaryToPrintHtml(summary(), undefined, qrSvgMarkup(q, "QR"));
    expect(html).toContain("Content-Security-Policy");
    expect(html).toContain("default-src 'none'");
    expect(html).toContain('<div class="qr"><svg');
    expect(html).toContain("not a diagnosis");
    expect(html).toContain("Answer 0 &lt;b&gt;");
    expect(html).not.toContain("<b>");
    expect(summaryToPrintHtml(summary())).not.toContain('class="qr"');
  });
});
