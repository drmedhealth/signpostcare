/**
 * Embed snippet generation for the Studio and bot pages.
 *
 * The attribute names here are the public embed contract read by the widget
 * (`widget/`): every BotConfig field maps to one kebab-case attribute, set as
 * `data-*` on the <script> tag or as a plain attribute on <signpost-care>.
 * Values equal to DEFAULT_BOT_CONFIG are omitted to keep snippets short.
 */
import { DEFAULT_BOT_CONFIG, type BotConfig } from "@/bot/types";

type ConfigKey = keyof BotConfig;

/** BotConfig field -> attribute name (without the `data-` prefix). */
export const CONFIG_ATTRIBUTES = {
  packs: "packs",
  startPack: "start-pack",
  clinicName: "clinic-name",
  brandColor: "brand-color",
  theme: "theme",
  locale: "locale",
  layout: "layout",
  position: "position",
  quality: "quality",
  relayUrl: "relay-url",
  bookingUrl: "booking-url",
  clinicPhone: "clinic-phone",
  telehealthUrl: "telehealth-url",
  contactUrl: "contact-url",
  urgentCareUrl: "urgent-care-url",
  quickStarts: "quick-starts",
  faqs: "faqs",
} as const satisfies Record<ConfigKey, string>;

const ORDER = Object.keys(CONFIG_ATTRIBUTES) as ConfigKey[];

/** Escapes a value for a double-quoted HTML attribute. */
export function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function serialize(key: ConfigKey, config: BotConfig): string | null {
  const value = config[key];
  if (value === undefined) return null;
  if (key === "packs") {
    const packs = config.packs;
    return packs === "all" ? "all" : packs.join(",");
  }
  if (key === "quickStarts") {
    const ids = config.quickStarts ?? [];
    return ids.length > 0 ? ids.join(",") : "none";
  }
  if (key === "faqs") {
    // JSON in an attribute: escapeAttr turns its quotes into &quot;, which the
    // HTML parser decodes back. (Zod-free on purpose: the loader imports this file.)
    const rows = (config.faqs ?? [])
      .map(({ q, a }) => ({ q: q.trim(), a: a.trim() }))
      .filter((f) => f.q && f.a);
    return rows.length > 0 ? JSON.stringify(rows) : null;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const fallback = (DEFAULT_BOT_CONFIG as Partial<Record<ConfigKey, unknown>>)[key];
  if (fallback === trimmed) return null;
  return trimmed;
}

/** Ordered [attributeName, value] pairs for the non-default fields of a config. */
export function configAttributes(config: BotConfig): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const key of ORDER) {
    const value = serialize(key, config);
    if (value !== null) out.push([CONFIG_ATTRIBUTES[key], value]);
  }
  return out;
}

/** `<script src=".../widget/signpostcare.js" data-packs="..." async></script>` */
export function scriptSnippet(config: BotConfig, widgetSrc: string): string {
  const attrs = configAttributes(config).map(([k, v]) => `  data-${k}="${escapeAttr(v)}"`);
  return [`<script`, `  src="${escapeAttr(widgetSrc)}"`, ...attrs, `  async`, `></script>`].join(
    "\n",
  );
}

/** Custom element form: the loader script once, then the element where the bot should go. */
export function elementSnippet(config: BotConfig, widgetSrc: string): string {
  const attrs = configAttributes(config).map(([k, v]) => `  ${k}="${escapeAttr(v)}"`);
  return [
    `<script src="${escapeAttr(widgetSrc)}" async></script>`,
    ``,
    `<signpost-care`,
    ...attrs,
    `></signpost-care>`,
  ].join("\n");
}

/** Pretty JSON of the non-empty fields, for "copy config JSON". */
export function configJson(config: BotConfig): string {
  const clean: Record<string, unknown> = {};
  for (const key of ORDER) {
    const value = config[key];
    if (value === undefined || value === "") continue;
    clean[key] = value;
  }
  return JSON.stringify(clean, null, 2);
}

/** Booking URL templates may use only these placeholders (never answers or summaries). */
export const BOOKING_PLACEHOLDERS = ["{specialty}", "{urgency}", "{pack}"] as const;

/** Returns the unknown `{placeholders}` in a booking URL template, if any. */
export function unknownPlaceholders(template: string): string[] {
  const found = template.match(/\{[^}]*\}/g) ?? [];
  return found.filter((p) => !(BOOKING_PLACEHOLDERS as readonly string[]).includes(p));
}

/** Only https: (or http://localhost for testing) relay and booking URLs are accepted. */
export function isAcceptableUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.replace(/\{[^}]*\}/g, "x"));
    return (
      url.protocol === "https:" ||
      (url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1"))
    );
  } catch {
    return false;
  }
}
