import type { Page } from "@playwright/test";

/**
 * Turns the 3D avatar off through the person-facing quality setting (the
 * same localStorage key the bot's menu writes; it holds no health data).
 *
 * Why: headless Chromium renders WebGL in software (SwiftShader). With three
 * workers each running a demo page with two avatars, the GPU emulation
 * starves the CPU, and unrelated flows time out or hang on context teardown.
 * These specs test layout, scrolling and flows, not 3D; the smoke spec still
 * loads pages with 3D on.
 */
export async function without3D(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("signpostcare:quality", "off");
    } catch {
      // Storage blocked: the test still runs, just slower.
    }
  });
}
