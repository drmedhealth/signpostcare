/**
 * "Save as PDF / Print" for the clinician summary. The summary is rendered
 * into a standalone HTML document in a Blob URL (nothing leaves the device),
 * opened in a new window and printed; the browser's print dialog offers
 * "Save as PDF". The Blob URL is revoked shortly after.
 *
 * Why not window.print() in place: inside the widget the bot lives in a
 * Shadow DOM on the clinic's page, and printing would print the host page;
 * hiding it would need print CSS injected into the host document. A blob
 * document is same-origin, self-contained and prints the same everywhere.
 */
import type { ClinicianSummary } from "@/core/engine";
import { SPECIALTIES, URGENCY_COPY } from "@/core/specialties";
import { reviewWording } from "./review";
import { formatAge } from "./units";

const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function demographicsLine(d: ClinicianSummary["demographics"]): string {
  const parts: string[] = [];
  if (d.age !== undefined) parts.push(`Age: ${formatAge(d.age)}`);
  if (d.sex) parts.push(`Sex at birth: ${d.sex === "undisclosed" ? "not disclosed" : d.sex}`);
  if (d.heightCm !== undefined) parts.push(`Height: ${Math.round(d.heightCm)} cm`);
  if (d.weightKg !== undefined) parts.push(`Weight: ${Math.round(d.weightKg)} kg`);
  if (d.bmi !== undefined) parts.push(`BMI: ${d.bmi.toFixed(1)}`);
  return parts.join(" · ");
}

/**
 * `qrSvg` is trusted markup from `qrSvgMarkup` (numbers only, built here).
 * The CSP meta keeps the document fully offline: no scripts, no fetches.
 */
export function summaryToPrintHtml(
  summary: ClinicianSummary,
  narrative?: string,
  qrSvg?: string,
): string {
  const sp = SPECIALTIES[summary.suggestion.specialty];
  const urg = URGENCY_COPY[summary.suggestion.urgency];
  const list = (items: { label: string }[]) =>
    items.length
      ? `<ul>${items.map((i) => `<li>${esc(i.label)}</li>`).join("")}</ul>`
      : "<p>None</p>";
  const demo = demographicsLine(summary.demographics);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>SignpostCare clinician summary</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body{font:14px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0a0a0a;max-width:720px;margin:32px auto;padding:0 24px}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:14px;text-transform:uppercase;letter-spacing:.06em;color:#57534b;margin:24px 0 8px;border-bottom:1px solid #e3dccb;padding-bottom:4px}
  .meta{color:#57534b;font-size:12px} .box{border:1px solid #e3dccb;border-radius:8px;padding:12px 14px;margin-top:12px}
  table{width:100%;border-collapse:collapse} td{vertical-align:top;padding:6px 0;border-bottom:1px solid #f1ecdf} td:first-child{width:55%;color:#57534b;padding-right:12px}
  .disc{margin-top:28px;font-size:11px;color:#57534b} ul{margin:0;padding-left:18px}
  .top{display:flex;gap:20px;align-items:flex-start;justify-content:space-between}
  .qr{flex:none;width:168px;text-align:center;font-size:10px;color:#57534b} .qr svg{display:block;width:168px;height:168px}
  @media print{body{margin:0} .box,.qr{break-inside:avoid}}
</style></head><body>
<div class="top"><div>
<h1>Clinician summary</h1>
<p class="meta">${esc(summary.pack.title)} pack v${esc(summary.pack.version)} · ${esc(reviewWording(summary.pack.reviewStatus))} · generated ${esc(new Date().toISOString().slice(0, 10))}</p>
<div class="box"><strong>Suggested navigation:</strong> ${esc(sp.name)} · ${esc(urg.label)}<br>${esc(
    summary.suggestion.outcomeTitle,
  )}</div>
<p class="meta">Care navigation only, not a diagnosis. No name or contact details were collected.</p>
</div>${qrSvg ? `<div class="qr">${qrSvg}<p>Scan for this summary as text</p></div>` : ""}</div>
${demo ? `<h2>Demographics</h2><p>${esc(demo)}</p>` : ""}
${narrative ? `<h2>Narrative (AI-drafted from answers, verify)</h2><p>${esc(narrative)}</p>` : ""}
<h2>Answers</h2>
<table>${summary.items
    .map(
      (i) =>
        `<tr><td>${esc(i.prompt)}</td><td>${esc(i.answers.map((a) => a.label).join(", "))}</td></tr>`,
    )
    .join("")}</table>
<h2>Red flags positive</h2>${list(summary.redFlagsPositive)}
<h2>Red flags screened negative</h2>${list(summary.redFlagsScreenedNegative)}
${summary.rationale.length ? `<h2>Rationale</h2><ul>${summary.rationale.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}
<p class="disc">${esc(summary.disclaimer)}</p>
</body></html>`;
}

/** Returns false if the browser blocked the window. */
export function printSummary(
  summary: ClinicianSummary,
  narrative?: string,
  qrSvg?: string,
): boolean {
  const blob = new Blob([summaryToPrintHtml(summary, narrative, qrSvg)], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, "_blank");
  if (!w) {
    URL.revokeObjectURL(url);
    return false;
  }
  const done = () => {
    try {
      w.focus();
      w.print();
    } catch {
      // The person can still print from the opened tab.
    }
  };
  w.addEventListener("load", done, { once: true });
  // Keep the URL alive long enough for the new tab to load it.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
