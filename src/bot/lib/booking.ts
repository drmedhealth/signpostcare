import type { Urgency } from "@/core/schema";

/**
 * Builds the clinic booking link from its template. Only the three routing
 * placeholders are ever filled: answers and the clinician summary never go
 * into a URL, because URLs end up in browser history, referrers and logs.
 * Returns undefined for anything that is not a plain http(s) URL.
 */
export function buildBookingUrl(
  template: string | undefined,
  vars: { specialty: string; urgency: Urgency; pack: string },
): string | undefined {
  if (!template) return undefined;
  const filled = template
    .replaceAll("{specialty}", encodeURIComponent(vars.specialty))
    .replaceAll("{urgency}", encodeURIComponent(vars.urgency))
    .replaceAll("{pack}", encodeURIComponent(vars.pack));
  try {
    const url = new URL(filled);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

/** Normalises a phone number for a tel: link (digits and a leading +). */
export function telHref(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d]/g, "");
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}
