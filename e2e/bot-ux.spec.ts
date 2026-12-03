import { expect, test, type Page } from "@playwright/test";
import { without3D } from "./helpers";

/**
 * Bot UX regressions found in owner testing: answering must scroll only the
 * thread (forward, without jumping back up), never the page; the floating
 * widget must be chat-sized with an accessible launcher.
 */

test.beforeEach(({ page }) => without3D(page));

/** Samples page scroll and thread scroll every frame for `ms`. */
async function recordScroll(page: Page, ms: number) {
  await page.evaluate((duration) => {
    const sc = document.querySelector<HTMLElement>("[data-cc-scroll]");
    const w = window as unknown as { __scroll: number[][]; __scrollDone: boolean };
    w.__scroll = [];
    w.__scrollDone = false;
    const t0 = performance.now();
    const tick = () => {
      w.__scroll.push([window.scrollY, sc?.scrollTop ?? 0]);
      if (performance.now() - t0 < duration) requestAnimationFrame(tick);
      else w.__scrollDone = true;
    };
    tick();
  }, ms);
  // Wait for the sampler itself to finish (not a fixed sleep).
  await page.waitForFunction(() => (window as unknown as { __scrollDone: boolean }).__scrollDone);
  return page.evaluate(() => (window as unknown as { __scroll: number[][] }).__scroll);
}

/** Asserts the page never moved and the thread never jumped back up. */
function expectSteady(samples: number[][]) {
  expect(new Set(samples.map(([y]) => y)).size, "the host page never scrolls").toBe(1);
  for (let s = 1; s < samples.length; s++) {
    const prev = samples[s - 1]?.[1] ?? 0;
    const cur = samples[s]?.[1] ?? 0;
    expect(cur, "the thread never jumps back up").toBeGreaterThanOrEqual(prev - 1);
  }
}

test("starting and answering scroll only the thread, forward, never the page", async ({ page }) => {
  // Deliberately samples ~6 s of scroll frames (1.2 s + 3 x 1.6 s windows) on
  // top of the page load and answers, so it gets slow()'s 3x budget.
  test.slow();
  await page.goto("/bots/dermatology");
  await page.getByRole("checkbox", { name: /general health information/ }).check();
  const thread = page.locator("[data-cc-scroll]");
  // Settle the page first (Playwright's own click scrolls it into view), so
  // any page movement measured below comes from the bot.
  await thread.evaluate((el) => el.scrollIntoView({ block: "center" }));
  let lastY = -1;
  await expect
    .poll(async () => {
      const y = await page.evaluate(() => window.scrollY);
      const settled = y === lastY;
      lastY = y;
      return settled;
    })
    .toBe(true);

  // dispatchEvent: a real click would let Playwright scroll the page itself.
  // Start removes the welcome avatar (the bubble shrinks): the page must not
  // follow it via the browser's scroll anchoring.
  const starting = recordScroll(page, 1200);
  await page.getByRole("button", { name: "Start" }).dispatchEvent("click");
  expectSteady(await starting);
  await expect(thread.getByRole("group", { name: /safety check/ }).first()).toBeVisible();

  for (let i = 0; i < 3; i++) {
    const options = thread.locator("[role=radio], [role=checkbox]");
    await expect(options.first()).toBeVisible();
    const last = options.last();
    const multi = (await last.getAttribute("role")) === "checkbox";
    // dispatchEvent: a real click would let Playwright scroll the page itself.
    const recording = recordScroll(page, 1600);
    await last.dispatchEvent("click");
    if (multi) await thread.getByRole("button", { name: /Continue/ }).dispatchEvent("click");
    expectSteady(await recording);
  }
  // The newest question starts inside the visible thread.
  const prompt = thread.getByRole("heading", { level: 2 }).last();
  const [box, view] = await Promise.all([prompt.boundingBox(), thread.boundingBox()]);
  expect(box && view && box.y >= view.y && box.y < view.y + view.height).toBe(true);
});

test.describe("floating widget", () => {
  test("is chat-sized above an accessible launcher; Escape returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/widget/demo.html");
    const launcher = page.getByRole("button", { name: /Open care guide/ });
    await expect(launcher).toHaveAttribute("aria-expanded", "false");
    // After its pop-in entrance (it scales up from 0).
    await expect.poll(async () => Math.round((await launcher.boundingBox())?.width ?? 0)).toBe(60);
    const lb = await launcher.boundingBox();

    await launcher.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("button", { name: "Close care guide" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const db = await dialog.boundingBox();
    expect(db?.width).toBeLessThanOrEqual(384);
    expect(db?.height).toBeLessThanOrEqual(644);
    // Anchored above the launcher, not over it.
    expect((db?.y ?? 0) + (db?.height ?? 0)).toBeLessThanOrEqual(lb?.y ?? 0);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(launcher).toBeFocused();
  });

  test("is a full-screen sheet on phones", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/widget/demo.html");
    const launcher = page.getByRole("button", { name: /Open care guide/ });
    await launcher.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const db = await dialog.boundingBox();
    expect(db?.width).toBe(390);
    expect(db?.height).toBe(844);
    // The launcher must not sit on top of the full-screen sheet: it is hidden
    // while open, and the sheet's own header X closes it.
    await expect(page.locator("[data-cc-launcher]")).toBeHidden();
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(launcher).toBeVisible();
    await expect(launcher).toBeFocused();
  });
});
