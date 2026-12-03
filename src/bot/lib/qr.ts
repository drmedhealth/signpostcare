/**
 * QR code of the clinician summary, built entirely in the browser. The
 * encoder (`qrcode`) is loaded lazily so it never counts against the
 * widget's initial bundle, and it only computes a module matrix: nothing is
 * fetched, stored or sent. The summary holds no identifiers by design
 * (multiple-choice labels, capped age, sex at birth, height, weight).
 */
import { useEffect, useState } from "react";
import { summaryToText, type ClinicianSummary } from "@/core/engine";
import { SPECIALTIES, URGENCY_COPY } from "@/core/specialties";

/**
 * Keeps the symbol at a size a phone camera reads off a phone screen or a
 * printout (about version 18 at error-correction L).
 */
export const QR_MAX_BYTES = 700;

export const QR_LABEL = "QR code of this summary as text";

const SHORTENED = "(shortened, see the printed summary)";
const byteLength = (s: string) => new TextEncoder().encode(s).length;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * Short form for long sessions: clipped prompts, no rationale, and only a
 * count of negative screens (the printed sheet lists them).
 */
export function compactSummaryText(s: ClinicianSummary): string[] {
  const d = s.demographics;
  const demo = [
    d.age !== undefined && `Age ${d.age >= 90 ? "90+" : d.age}`,
    d.sex !== undefined && `Sex at birth ${d.sex}`,
    d.heightCm !== undefined && `${Math.round(d.heightCm)} cm`,
    d.weightKg !== undefined && `${Math.round(d.weightKg)} kg`,
    d.bmi !== undefined && `BMI ${d.bmi.toFixed(1)}`,
  ].filter((x): x is string => typeof x === "string");
  return [
    "SignpostCare summary (care navigation, not a diagnosis)",
    `Pack: ${s.pack.id} v${s.pack.version}`,
    `Suggested: ${SPECIALTIES[s.suggestion.specialty].name}, ${URGENCY_COPY[s.suggestion.urgency].label}`,
    `Outcome: ${s.suggestion.outcomeTitle}`,
    ...(demo.length ? [demo.join(", ")] : []),
    `Red flags positive: ${s.redFlagsPositive.map((f) => f.label).join("; ") || "none"}`,
    `Red flags screened negative: ${s.redFlagsScreenedNegative.length}`,
    "Answers:",
    ...s.items.map((i) => `- ${clip(i.prompt, 48)}: ${i.answers.map((a) => a.label).join(", ")}`),
  ];
}

/**
 * The text the QR code carries: the full clinician summary when it fits,
 * otherwise the compact form, dropping trailing answers if it still doesn't.
 * Always ends with the "not a diagnosis" line.
 */
export function summaryQrText(s: ClinicianSummary, maxBytes = QR_MAX_BYTES): string {
  const full = summaryToText(s);
  if (byteLength(full) <= maxBytes) return full;
  const tail = "No identifiers collected. Not a diagnosis. Verify clinically.";
  const lines = compactSummaryText(s);
  let text = [...lines, tail].join("\n");
  let dropped = false;
  while (byteLength(text) > maxBytes && lines.length > 1) {
    lines.pop();
    dropped = true;
    text = [...lines, SHORTENED, tail].join("\n");
  }
  return dropped ? text : [...lines, tail].join("\n");
}

export interface QrSymbol {
  /** Modules per side, including the 4-module quiet zone. */
  size: number;
  /** SVG path of the dark modules, one subpath per horizontal run. */
  path: string;
}

/** Turns a module matrix into one compact SVG path (pure; tested). */
export function qrPath(n: number, dark: (row: number, col: number) => boolean, margin = 4) {
  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!dark(r, c)) {
        c++;
        continue;
      }
      const start = c;
      while (c < n && dark(r, c)) c++;
      const run = c - start;
      parts.push(`M${start + margin} ${r + margin}h${run}v1h-${run}z`);
    }
  }
  return { size: n + margin * 2, path: parts.join("") };
}

export async function makeQr(text: string): Promise<QrSymbol> {
  const { create } = await import("qrcode");
  const { modules } = create(text, { errorCorrectionLevel: "L" });
  return qrPath(modules.size, (r, c) => Boolean(modules.get(r, c)));
}

/** Standalone SVG markup for the print document (black on white for scanners). */
export function qrSvgMarkup(q: QrSymbol, label: string): string {
  const esc = label.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${q.size} ${q.size}" role="img" aria-label="${esc}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="${q.path}"/></svg>`;
}

export type QrState =
  { status: "loading" } | { status: "ready"; qr: QrSymbol } | { status: "failed" };

/** Builds the QR for a summary once per mount (lazy encoder, no network). */
export function useSummaryQr(summary: ClinicianSummary): QrState {
  const [state, setState] = useState<{ key: ClinicianSummary; value: QrState } | null>(null);
  useEffect(() => {
    let live = true;
    const settle = (value: QrState) => {
      if (live) setState({ key: summary, value });
    };
    makeQr(summaryQrText(summary)).then(
      (qr) => settle({ status: "ready", qr }),
      () => settle({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [summary]);
  return state?.key === summary ? state.value : { status: "loading" };
}
