import { describe, expect, it } from "vitest";
import { CONFIG_ATTRIBUTES } from "@/lib/snippets";
import { CONFIG_ATTRIBUTE_NAMES, parseConfig } from "./attributes";
import { adaptCssForShadow } from "./shadowCss";

const KNOWN = new Set(["general", "dermatology", "orthopedics"]);
const parse = (attrs: Record<string, string>) => parseConfig((n) => attrs[n] ?? null, KNOWN);

describe("parseConfig", () => {
  it("covers every snippet attribute", () => {
    expect([...CONFIG_ATTRIBUTE_NAMES].sort()).toEqual(Object.values(CONFIG_ATTRIBUTES).sort());
  });

  it("defaults to all packs and omits unset fields", () => {
    expect(parse({})).toEqual({ packs: "all" });
    expect(parse({ packs: "all" })).toEqual({ packs: "all" });
  });

  it("keeps known pack ids, ignores unknown/invalid ones, dedupes", () => {
    expect(parse({ packs: " Dermatology, nope ,orthopedics,dermatology,<x>" }).packs).toEqual([
      "dermatology",
      "orthopedics",
    ]);
    expect(parse({ packs: "nope,also-nope" }).packs).toBe("all");
    expect(parse({ "start-pack": "nope" }).startPack).toBeUndefined();
    expect(parse({ "start-pack": "general" }).startPack).toBe("general");
  });

  it("maps and validates every field", () => {
    const c = parse({
      "clinic-name": "  Sample\u0000 Clinic ",
      "brand-color": "#0a7",
      theme: "dark",
      locale: "es",
      layout: "inline",
      position: "bottom-left",
      quality: "off",
      "relay-url": "https://relay.example.org",
      "booking-url": "https://book.example.org/new?s={specialty}&u={urgency}&p={pack}",
      "clinic-phone": "+1 (555) 010-0000",
    });
    expect(c).toEqual({
      packs: "all",
      clinicName: "Sample Clinic",
      brandColor: "#0a7",
      theme: "dark",
      locale: "es",
      layout: "inline",
      position: "bottom-left",
      quality: "off",
      relayUrl: "https://relay.example.org",
      bookingUrl: "https://book.example.org/new?s={specialty}&u={urgency}&p={pack}",
      clinicPhone: "+1 (555) 010-0000",
    });
  });

  it("drops unsafe or malformed values", () => {
    const c = parse({
      "brand-color": "red;background:url(x)",
      theme: "neon",
      locale: "xx",
      layout: "popup",
      quality: "ultra",
      "relay-url": "http://relay.example.org",
      "booking-url": "javascript:alert(1)",
      "clinic-phone": "call me maybe",
      "clinic-name": "x".repeat(200),
    });
    expect(c.brandColor).toBeUndefined();
    expect(c.theme).toBeUndefined();
    expect(c.locale).toBeUndefined();
    expect(c.layout).toBeUndefined();
    expect(c.quality).toBeUndefined();
    expect(c.relayUrl).toBeUndefined();
    expect(c.bookingUrl).toBeUndefined();
    expect(c.clinicPhone).toBeUndefined();
    expect(c.clinicName).toHaveLength(80);
    expect(parse({ "relay-url": "http://localhost:8787" }).relayUrl).toBe("http://localhost:8787");
    expect(parse({ "relay-url": "https://u:p@relay.example.org" }).relayUrl).toBeUndefined();
  });

  it("parses quick-starts and the faqs JSON attribute, dropping bad values", () => {
    const c = parse({
      "quick-starts": "orthopedics, nope, dermatology",
      faqs: '[{"q":"Hours?","a":"9 to 5"},{"q":1}]',
    });
    expect(c.quickStarts).toEqual(["orthopedics", "dermatology"]);
    expect(c.faqs).toEqual([{ q: "Hours?", a: "9 to 5" }]);
    expect(parse({ "quick-starts": "none" }).quickStarts).toEqual([]);
    const bad = parse({ "quick-starts": "nope", faqs: "[{oops" });
    expect(bad).not.toHaveProperty("quickStarts");
    expect(bad).not.toHaveProperty("faqs");
  });
});

describe("adaptCssForShadow", () => {
  it("converts rem to px and re-declares @property defaults in the base layer", () => {
    const out = adaptCssForShadow(
      '.p{padding:.5rem;margin:-1.25rem}@property --tw-shadow{syntax:"*";inherits:false;initial-value:0 0 #0000}',
    );
    expect(out).toContain("padding:8px");
    expect(out).toContain("margin:-20px");
    const sel = String.raw`.sm\:h-\[calc\(100dvh-7\.5rem\)\]{height:calc(100dvh - 7.5rem)}.p-\[2rem\]{padding:2rem}`;
    expect(adaptCssForShadow(sel)).toBe(
      String.raw`.sm\:h-\[calc\(100dvh-7\.5rem\)\]{height:calc(100dvh - 120px)}.p-\[2rem\]{padding:32px}`,
    );
    expect(out).toContain(
      "@layer base{:host,*,::before,::after,::backdrop{--tw-shadow:0 0 #0000}}",
    );
  });
});
