import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { brandOverrides, DARK_TOKENS, LIGHT_TOKENS, TOKEN_NAMES, type TokenSet } from "./tokens";

const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    if (m[1] && m[2]) out[m[1]] = m[2].trim();
  }
  return out;
}

function expectMatches(set: TokenSet, source: Record<string, string>) {
  for (const n of TOKEN_NAMES) expect(set[n], `--${n}`).toBe(source[n]);
}

describe("design tokens mirror globals.css", () => {
  it("light tokens match :root", () => expectMatches(LIGHT_TOKENS, block(":root")));
  it("dark tokens match .dark", () => expectMatches(DARK_TOKENS, block(".dark")));
});

describe("brandOverrides", () => {
  it("ignores invalid colours", () => {
    expect(brandOverrides("red")).toEqual({});
    expect(brandOverrides("#12345")).toEqual({});
  });
  it("picks a readable foreground", () => {
    expect(brandOverrides("#ffee00")["accent-fg"]).toBe("#03121a");
    expect(brandOverrides("#123456")["accent-fg"]).toBe("#ffffff");
    expect(brandOverrides("#abc").accent).toBe("#abc");
  });
});
