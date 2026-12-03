/**
 * "Smart next steps": the clinic's own pages and phone, ordered by how soon
 * the person should be seen. The bot stays anonymous: every link opens the
 * clinic's (or a public map's) page in a new tab and carries at most the
 * three routing placeholders {specialty} {urgency} {pack}, never answers.
 *
 * Emergency results never reach this: the engine turns them into the
 * EmergencyScreen hard stop. `nextStepActions` still returns nothing for
 * "emergency" so no future caller can offer booking past a hard stop.
 */
import type { SpecialtyId, Urgency } from "@/core/schema";
import { buildBookingUrl, telHref } from "./booking";

/** Optional clinic pages beyond bookingUrl / clinicPhone. */
export interface HandoffLinks {
  /** Telehealth / video-visit page. Same placeholders as bookingUrl. */
  telehealthUrl?: string;
  /** The clinic's own contact or callback-request page. Same placeholders. */
  contactUrl?: string;
  /** Urgent care finder. Falls back to URGENT_CARE_FALLBACK for same-day results. */
  urgentCareUrl?: string;
}

export type HandoffId = "book" | "call" | "telehealth" | "contact" | "urgent-care";

export interface HandoffAction {
  id: HandoffId;
  href: string;
  label: string;
  /** Opens in a new tab (everything except tel:). */
  external: boolean;
}

/** Public map search, no account, no Google. Nothing about the person is in it. */
export const URGENT_CARE_FALLBACK = "https://www.openstreetmap.org/search?query=urgent%20care";

/**
 * Order per urgency. Same-day puts a human first (call) and a walk-in option
 * second; routine puts self-serve booking first.
 */
export const ACTION_ORDER: Record<Exclude<Urgency, "emergency">, readonly HandoffId[]> = {
  "same-day": ["call", "urgent-care", "book", "telehealth", "contact"],
  "within-days": ["book", "call", "telehealth", "contact"],
  routine: ["book", "telehealth", "call", "contact"],
};

export interface NextStepInput extends HandoffLinks {
  urgency: Urgency;
  specialty: SpecialtyId;
  pack: string;
  bookingUrl?: string;
  clinicPhone?: string;
  clinicName?: string;
}

export function nextStepActions(input: NextStepInput): HandoffAction[] {
  if (input.urgency === "emergency") return [];
  const vars = { specialty: input.specialty, urgency: input.urgency, pack: input.pack };
  const sameDay = input.urgency === "same-day";
  const clinic = input.clinicName ?? "the clinic";

  const build: Record<HandoffId, () => HandoffAction | undefined> = {
    book: () => {
      const href = buildBookingUrl(input.bookingUrl, vars);
      const label = sameDay ? "Book a visit today" : "Book online";
      return href ? { id: "book", href, label, external: true } : undefined;
    },
    call: () =>
      input.clinicPhone
        ? {
            id: "call",
            href: telHref(input.clinicPhone),
            label: `Call ${clinic}`,
            external: false,
          }
        : undefined,
    telehealth: () => {
      const href = buildBookingUrl(input.telehealthUrl, vars);
      return href ? { id: "telehealth", href, label: "Video visit", external: true } : undefined;
    },
    contact: () => {
      const href = buildBookingUrl(input.contactUrl, vars);
      return href
        ? { id: "contact", href, label: "Request a call back", external: true }
        : undefined;
    },
    "urgent-care": () => {
      // A configured page must be a valid http(s) URL; otherwise the public map.
      const href =
        (input.urgentCareUrl ? buildBookingUrl(input.urgentCareUrl, vars) : undefined) ??
        URGENT_CARE_FALLBACK;
      return { id: "urgent-care", href, label: "Find urgent care", external: true };
    },
  };

  return ACTION_ORDER[input.urgency]
    .map((id) => build[id]())
    .filter((a): a is HandoffAction => a !== undefined);
}
