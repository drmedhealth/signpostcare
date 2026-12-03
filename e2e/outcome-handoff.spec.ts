import { expect, test, type Locator, type Page } from "@playwright/test";
import { without3D } from "./helpers";

/**
 * Outcome hand-off inside the embedded widget (Shadow DOM): next steps are
 * ordered by urgency, open the clinic's pages in a new tab, and "Show at
 * front desk" builds a QR code and a print document entirely in the browser.
 */

/** Answers the dermatology pack with a same-day path ("spreading over hours"). */
async function answerToOutcome(page: Page, dlg: Locator) {
  const prefer =
    /^(None of these|A rash or itchy skin|Arm|I can see it spreading|Less than|A little)/;
  const outcome = dlg.getByText("Suggested next step");
  for (let i = 0; i < 20; i++) {
    if (await outcome.count()) return;
    const q = dlg
      .getByRole("group")
      .filter({ has: page.getByRole("heading", { level: 2 }) })
      .last();
    const heading = q.getByRole("heading", { level: 2 });
    const asked = await heading.textContent();
    const opts = q
      .getByRole("checkbox")
      .or(q.getByRole("radio").filter({ hasNotText: /^(front|back)$/ }));
    await expect(opts.first()).toBeVisible();
    const labels = await opts.evaluateAll((els) =>
      els.map((e) => (e.getAttribute("aria-label") ?? e.textContent ?? "").replace(/^\d/, "")),
    );
    const idx = labels.findIndex((l) => prefer.test(l));
    await opts.nth(Math.max(0, idx)).click();
    const cont = q.getByRole("button", { name: /Continue/ });
    if ((await cont.count()) && (await cont.isEnabled())) await cont.click();
    // Next step: either the outcome or a new question (no fixed sleeps).
    // allTextContents() doesn't auto-wait, so the poll never blocks on a missing heading.
    await expect
      .poll(async () => {
        if (await outcome.count()) return true;
        const now = await dlg
          .getByRole("group")
          .filter({ has: page.getByRole("heading", { level: 2 }) })
          .getByRole("heading", { level: 2 })
          .allTextContents();
        return now.length > 0 && now[now.length - 1] !== asked;
      })
      .toBe(true);
  }
  await expect(dlg.getByText("Suggested next step")).toBeVisible();
}

test("outcome next steps, front desk QR and print work inside the widget", async ({ page }) => {
  // A whole pack (8 questions), the front-desk sheet and a print pop-up:
  // several times the work of the other specs, so it gets slow()'s 3x budget.
  // Reduced motion skips entrance animations; this test is not about motion.
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await without3D(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/widget/demo.html");
  await page.getByRole("button", { name: /Open care guide/ }).click();
  const dlg = page.getByRole("dialog").first();
  await dlg.getByRole("checkbox", { name: /general health information|I understand/ }).check();
  await dlg.getByRole("button", { name: "Start: Skin, hair & nails" }).click();
  await answerToOutcome(page, dlg);

  const steps = dlg.getByRole("list", { name: "Next steps" }).getByRole("link");
  await expect(steps.first()).toHaveText(/Call Sample Clinic/);
  await expect(steps.nth(1)).toHaveText(/Find urgent care/);
  const book = dlg.getByRole("link", { name: /Book a visit today/ });
  await expect(book).toHaveAttribute("target", "_blank");
  await expect(book).toHaveAttribute("rel", "noopener noreferrer");
  expect(await book.getAttribute("href")).toBe(
    "https://example.com/book?specialty=dermatology&urgency=same-day&pack=dermatology",
  );

  await dlg.getByRole("button", { name: "Show at front desk" }).click();
  const sheet = page.getByRole("dialog", { name: "Front desk summary" });
  await expect(sheet.getByRole("img", { name: /QR code/ })).toBeVisible();

  // No network is used to build the QR or the print document.
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  const popupP = page.waitForEvent("popup");
  await sheet.getByRole("button", { name: /Print/ }).click();
  const popup = await popupP;
  await popup.waitForLoadState();
  expect(popup.url()).toMatch(/^blob:http:\/\/localhost:\d+\//);
  await expect(popup.locator(".qr svg")).toHaveCount(1);
  await expect(popup.getByText(/not a diagnosis/).first()).toBeVisible();
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
  await popup.close();

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(dlg.getByRole("button", { name: "Show at front desk" })).toBeFocused();
});
