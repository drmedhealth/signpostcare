import { describe, expect, it } from "vitest";
import { CONFIG_ATTRIBUTES, scriptSnippet } from "@/lib/snippets";
import { parseConfig } from "./attributes";

const parse = (attrs: Record<string, string>) =>
  parseConfig((n) => attrs[n] ?? null, new Set(["general"]));

describe("next-step link attributes", () => {
  it("maps telehealth-url, contact-url and urgent-care-url", () => {
    expect(CONFIG_ATTRIBUTES).toMatchObject({
      telehealthUrl: "telehealth-url",
      contactUrl: "contact-url",
      urgentCareUrl: "urgent-care-url",
    });
    const c = parse({
      "telehealth-url": " https://clinic.example/video?s={specialty}&u={urgency} ",
      "contact-url": "https://clinic.example/contact?p={pack}",
      "urgent-care-url": "https://clinic.example/urgent",
    });
    expect(c.telehealthUrl).toBe("https://clinic.example/video?s={specialty}&u={urgency}");
    expect(c.contactUrl).toBe("https://clinic.example/contact?p={pack}");
    expect(c.urgentCareUrl).toBe("https://clinic.example/urgent");
  });

  it("drops unsafe values", () => {
    const c = parse({
      "telehealth-url": "javascript:alert(1)",
      "contact-url": "https://user:pw@clinic.example/contact",
      "urgent-care-url": "ftp://clinic.example/urgent",
    });
    expect(c.telehealthUrl).toBeUndefined();
    expect(c.contactUrl).toBeUndefined();
    expect(c.urgentCareUrl).toBeUndefined();
    expect(parse({ "contact-url": "not a url" }).contactUrl).toBeUndefined();
  });

  it("round-trips through the generated snippet", () => {
    const snippet = scriptSnippet(
      {
        packs: "all",
        telehealthUrl: "https://clinic.example/video?s={specialty}&u={urgency}",
        contactUrl: "https://clinic.example/contact",
        urgentCareUrl: "https://clinic.example/urgent",
      },
      "https://signpostcare.com/widget/signpostcare.js",
    );
    expect(snippet).toContain(
      'data-telehealth-url="https://clinic.example/video?s={specialty}&amp;u={urgency}"',
    );
    expect(snippet).toContain('data-contact-url="https://clinic.example/contact"');
    expect(snippet).toContain('data-urgent-care-url="https://clinic.example/urgent"');
  });
});
