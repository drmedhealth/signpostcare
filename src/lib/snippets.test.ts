import { describe, expect, it } from "vitest";
import {
  configAttributes,
  configJson,
  elementSnippet,
  escapeAttr,
  isAcceptableUrl,
  scriptSnippet,
  unknownPlaceholders,
} from "./snippets";

const SRC = "https://example.org/widget/signpostcare.js";

describe("embed snippets", () => {
  it("omits default values and always includes packs", () => {
    expect(configAttributes({ packs: "all", theme: "auto", layout: "floating" })).toEqual([
      ["packs", "all"],
    ]);
  });

  it("serialises pack lists and custom fields in a stable order", () => {
    const attrs = configAttributes({
      packs: ["dermatology", "general"],
      clinicName: "  Riverside Clinic ",
      layout: "inline",
      brandColor: "#123456",
    });
    expect(attrs).toEqual([
      ["packs", "dermatology,general"],
      ["clinic-name", "Riverside Clinic"],
      ["brand-color", "#123456"],
      ["layout", "inline"],
    ]);
  });

  it("escapes attribute values", () => {
    expect(escapeAttr(`a"b<c>&`)).toBe("a&quot;b&lt;c&gt;&amp;");
    const snippet = scriptSnippet({ packs: "all", clinicName: `"><script>` }, SRC);
    expect(snippet).not.toContain('<script>"');
    expect(snippet).toContain('data-clinic-name="&quot;&gt;&lt;script&gt;"');
  });

  it("builds script and element snippets", () => {
    const config = { packs: ["general"], startPack: "general" };
    expect(scriptSnippet(config, SRC)).toBe(
      `<script\n  src="${SRC}"\n  data-packs="general"\n  data-start-pack="general"\n  async\n></script>`,
    );
    expect(elementSnippet(config, SRC)).toContain('<signpost-care\n  packs="general"');
  });

  it("drops empty fields from config JSON", () => {
    expect(JSON.parse(configJson({ packs: "all", clinicName: "" }))).toEqual({ packs: "all" });
  });

  it("validates booking placeholders and URLs", () => {
    expect(unknownPlaceholders("https://x.org/book?s={specialty}&n={name}")).toEqual(["{name}"]);
    expect(isAcceptableUrl("https://x.org/book?s={specialty}")).toBe(true);
    expect(isAcceptableUrl("http://evil.example")).toBe(false);
    expect(isAcceptableUrl("http://localhost:8787")).toBe(true);
    expect(isAcceptableUrl("javascript:alert(1)")).toBe(false);
    expect(isAcceptableUrl("")).toBe(true);
  });
});
