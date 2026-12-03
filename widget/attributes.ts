/**
 * Embed attributes → BotConfig. Shared by the <signpost-care> element (plain
 * attributes) and the classic loader (the same names as `data-*`). Names come
 * from the portal's snippet generator so the Studio and the widget can never
 * disagree. Every value is validated; anything invalid is dropped, never fatal.
 */
import { LOCALES, type Locale } from "@/core/constants";
import { CONFIG_ATTRIBUTES } from "@/lib/snippets";
import type { BotConfig } from "@/bot/types";
import { parseFaqs, parseQuickStarts } from "@/bot/lib/clinicInfo";

export const CONFIG_ATTRIBUTE_NAMES: readonly string[] = Object.values(CONFIG_ATTRIBUTES);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const PHONE = /^\+?[\d\s().-]{3,24}$/;

const oneOf = <T extends string>(values: readonly T[], v: string | null): T | undefined =>
  v !== null && (values as readonly string[]).includes(v.trim()) ? (v.trim() as T) : undefined;

/** http(s) only, no embedded credentials. Placeholders like {pack} are allowed. */
function safeUrl(v: string | null, opts: { template?: boolean; relay?: boolean } = {}) {
  if (!v) return undefined;
  const raw = v.trim();
  try {
    const url = new URL(opts.template ? raw.replace(/\{(specialty|urgency|pack)\}/g, "x") : raw);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(url.protocol === "http:" && (local || !opts.relay))) {
      return undefined;
    }
    if (url.username || url.password) return undefined;
    if (opts.relay && (url.search || url.hash)) return undefined;
    return raw;
  } catch {
    return undefined;
  }
}

/** Removes control characters and caps length (it's display text only). */
function cleanText(v: string | null, max: number): string | undefined {
  if (!v) return undefined;
  const t = v
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
  return t || undefined;
}

export function parseConfig(
  get: (name: string) => string | null,
  knownPackIds: ReadonlySet<string>,
): BotConfig {
  const rawPacks = get(CONFIG_ATTRIBUTES.packs)?.trim().toLowerCase();
  let packs: BotConfig["packs"] = "all";
  if (rawPacks && rawPacks !== "all") {
    const ids = [
      ...new Set(
        rawPacks
          .split(",")
          .map((s) => s.trim())
          .filter((s) => SLUG.test(s) && knownPackIds.has(s)),
      ),
    ];
    if (ids.length > 0) packs = ids;
  }

  const startPack = get(CONFIG_ATTRIBUTES.startPack)?.trim().toLowerCase();
  const brand = get(CONFIG_ATTRIBUTES.brandColor)?.trim();
  const phone = get(CONFIG_ATTRIBUTES.clinicPhone)?.trim();

  const config: BotConfig = {
    packs,
    startPack: startPack && knownPackIds.has(startPack) ? startPack : undefined,
    clinicName: cleanText(get(CONFIG_ATTRIBUTES.clinicName), 80),
    brandColor: brand && HEX.test(brand) ? brand : undefined,
    theme: oneOf(["auto", "light", "dark"] as const, get(CONFIG_ATTRIBUTES.theme)),
    locale: oneOf<Locale>(LOCALES, get(CONFIG_ATTRIBUTES.locale)),
    layout: oneOf(["floating", "inline"] as const, get(CONFIG_ATTRIBUTES.layout)),
    position: oneOf(["bottom-right", "bottom-left"] as const, get(CONFIG_ATTRIBUTES.position)),
    quality: oneOf(["auto", "high", "low", "off"] as const, get(CONFIG_ATTRIBUTES.quality)),
    relayUrl: safeUrl(get(CONFIG_ATTRIBUTES.relayUrl), { relay: true }),
    bookingUrl: safeUrl(get(CONFIG_ATTRIBUTES.bookingUrl), { template: true }),
    clinicPhone: phone && PHONE.test(phone) ? phone : undefined,
    telehealthUrl: safeUrl(get(CONFIG_ATTRIBUTES.telehealthUrl), { template: true }),
    contactUrl: safeUrl(get(CONFIG_ATTRIBUTES.contactUrl), { template: true }),
    urgentCareUrl: safeUrl(get(CONFIG_ATTRIBUTES.urgentCareUrl)),
    quickStarts: parseQuickStarts(get(CONFIG_ATTRIBUTES.quickStarts), knownPackIds),
    faqs: parseFaqs(get(CONFIG_ATTRIBUTES.faqs)),
  };
  // Drop undefined keys so defaults apply downstream.
  return Object.fromEntries(
    Object.entries(config).filter(([, v]) => v !== undefined),
  ) as unknown as BotConfig;
}
