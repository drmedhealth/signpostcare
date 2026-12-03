/**
 * Public configuration of the bot. The same object drives the portal
 * (<CareBot/> React component) and the embed (<signpost-care> element /
 * <script data-*> attributes), so keep every field serialisable.
 */
import type { Locale } from "@/core/ai/protocol";
import type { QualityLevel } from "@/three/avatar/types";

export interface BotConfig {
  /** Pack ids to offer. "all" = the front-door router plus every pack. */
  packs: string[] | "all";
  /** Start straight in this pack (skips the picker / router). */
  startPack?: string;
  /** Shown in the header: "Ask {clinicName}'s care guide". Not sent anywhere. */
  clinicName?: string;
  /** Hex brand colour; overrides pack accents for chrome (not severity colours). */
  brandColor?: string;
  theme?: "light" | "dark" | "auto";
  locale?: Locale;
  /** "floating" = launcher bubble + panel; "inline" = fills its container. */
  layout?: "floating" | "inline";
  /** Corner for the floating launcher. */
  position?: "bottom-right" | "bottom-left";
  /** 3D quality; "auto" picks by device and downgrades on low FPS. */
  quality?: QualityLevel | "auto";
  /**
   * Clinic's relay URL (see /relay). Without it the bot runs fully
   * deterministic with no AI: every core feature still works.
   */
  relayUrl?: string;
  /**
   * Booking link template. Placeholders: {specialty} {urgency} {pack}.
   * The clinical summary is NEVER put in the URL (URLs end up in logs).
   */
  bookingUrl?: string;
  /** Clinic phone for "Call us" (tel: link). */
  clinicPhone?: string;
  /** Telehealth / video-visit page. Same placeholders as bookingUrl. */
  telehealthUrl?: string;
  /**
   * The clinic's own contact or call-back form page (the bot itself never
   * collects contact details). Same placeholders as bookingUrl.
   */
  contactUrl?: string;
  /** Urgent care finder for same-day results. Default: an OpenStreetMap search. */
  urgentCareUrl?: string;
  /**
   * Quick-start chips on the start screen, as pack ids in display order
   * (only offered packs show). Unset = a default set; [] = no chips.
   */
  quickStarts?: string[];
  /** Clinic Q&A chips (hours, parking…), plain text, max 8. See bot/lib/clinicInfo. */
  faqs?: { q: string; a: string }[];
}

export const DEFAULT_BOT_CONFIG = {
  packs: "all",
  theme: "auto",
  locale: "en",
  layout: "floating",
  position: "bottom-right",
  quality: "auto",
} as const satisfies BotConfig;
