import { describe, expect, it } from "vitest";
import { ORIGIN_PLACEHOLDER, allowedOrigins, relayInstructions } from "./relaySetup";

describe("allowedOrigins", () => {
  it("keeps exact https origins and drops paths", () => {
    expect(allowedOrigins("https://www.clinic.org/new-patients")).toBe("https://www.clinic.org");
  });
  it("accepts bare hosts and lists", () => {
    expect(allowedOrigins("clinic.org, www.clinic.org")).toBe(
      "https://clinic.org,https://www.clinic.org",
    );
  });
  it("rejects plain http (except localhost) and junk", () => {
    expect(allowedOrigins("http://clinic.org")).toBe(ORIGIN_PLACEHOLDER);
    expect(allowedOrigins("")).toBe(ORIGIN_PLACEHOLDER);
    expect(allowedOrigins("http://localhost:3000")).toBe("http://localhost:3000");
  });
});

describe("relayInstructions", () => {
  it("uses the relay's real variable names and never a key value", () => {
    const anthropic = relayInstructions("anthropic", "https://clinic.org");
    expect(anthropic.wranglerVars).toContain('PROVIDER = "anthropic"');
    expect(anthropic.wranglerVars).toContain('ALLOWED_ORIGINS = "https://clinic.org"');
    expect(anthropic.wranglerVars).not.toContain("OPENAI_BASE_URL");
    expect(anthropic.cloudflareDeploy).toContain("npx wrangler secret put API_KEY");
    expect(anthropic.docker).toContain("-e API_KEY \\");
    expect(anthropic.docker).not.toMatch(/API_KEY=/);
  });
  it("adds the base URL for OpenAI-compatible providers", () => {
    const openai = relayInstructions("openai", "https://clinic.org");
    expect(openai.wranglerVars).toContain('PROVIDER = "openai-compatible"');
    expect(openai.renderEnv).toContain("OPENAI_BASE_URL  https://api.openai.com/v1");
    expect(openai.docker).toContain("-e OPENAI_BASE_URL=https://api.openai.com/v1");
  });
});
