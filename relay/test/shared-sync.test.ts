import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { expected } from "../scripts/sync-shared.mjs";

describe("relay/src/shared", () => {
  it("matches the portal's protocol and constants (run `npm run sync` if this fails)", () => {
    for (const [name, text] of Object.entries(expected())) {
      expect(readFileSync(new URL(`../src/shared/${name}`, import.meta.url), "utf8")).toBe(text);
    }
  });
});
