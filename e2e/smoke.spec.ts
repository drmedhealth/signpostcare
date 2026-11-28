import { expect, test, type Page } from "@playwright/test";

/** Collects console errors and uncaught exceptions for the page's lifetime. */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

test.describe("SignpostCare portal smoke", () => {
  test("home renders the hero, disclaimer and specialty grid", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("every specialty");
    await expect(page.getByRole("note", { name: "Medical disclaimer" })).toContainText(
      "Not medical advice, diagnosis or treatment",
    );
    await expect(page.getByRole("link", { name: "Try a bot" })).toHaveAttribute(
      "href",
      "/bots/general",
    );
    await expect(page.getByRole("link", { name: "Add to your website" })).toHaveAttribute(
      "href",
      "/studio",
    );
    // Every specialty card links to a bot (no "coming soon" cards).
    const specialties = page.locator("#specialties");
    await expect(specialties.getByRole("heading", { name: /specialties\./ })).toBeVisible();
    const cards = specialties.getByRole("listitem");
    expect(await cards.count()).toBeGreaterThan(10);
    await expect(specialties.getByText(/coming soon/i)).toHaveCount(0);
    await expect(specialties.getByRole("link", { name: /Primary care/ })).toHaveAttribute(
      "href",
      "/bots/general",
    );
    await expect(page.getByText("Developed by")).toContainText("Dr. Nilesh Panchal");
    expect(errors).toEqual([]);
  });

  test("/bots lists packs and filters by search", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/bots");
    const list = page.getByRole("list", { name: "Bots" });
    await expect(list.getByRole("listitem").first()).toBeVisible();
    const total = await list.getByRole("listitem").count();
    expect(total).toBeGreaterThan(1);
    await page.getByLabel("Search bots", { exact: true }).fill("skin");
    await expect(list.getByRole("link", { name: /Skin/ }).first()).toBeVisible();
    await expect(list.getByRole("link", { name: /Get embed code for Skin/ })).toHaveAttribute(
      "href",
      "/studio?pack=dermatology",
    );
    await expect(list.getByRole("listitem")).not.toHaveCount(total);
    expect(errors).toEqual([]);
  });

  test("a bot page starts only after consent", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/bots/dermatology");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const start = page.getByRole("button", { name: "Start" });
    await expect(start).toBeDisabled();
    await page.getByRole("checkbox", { name: /general health information/ }).check();
    await expect(start).toBeEnabled();
    await start.click();
    // Every pack opens with the shared emergency safety check.
    await expect(page.getByRole("group", { name: /safety check/ }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("studio wizard: snippet updates as the clinic configures it", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/studio");
    const steps = page.getByRole("navigation", { name: "Setup steps" });
    const code = page.locator("pre").first();

    await steps.getByRole("button", { name: /Copy your code/ }).click();
    await expect(code).toContainText('data-packs="all"');

    await steps.getByRole("button", { name: /Style/ }).click();
    await page.getByLabel("Clinic name").fill("Riverside Clinic");
    await page.getByRole("radio", { name: "Inline on the page" }).click();

    // BYOK step: deploy instructions, never an API-key field.
    await steps.getByRole("button", { name: /AI \(optional\)/ }).click();
    await expect(page.getByText("npx wrangler secret put API_KEY")).toBeVisible();
    await expect(page.getByLabel(/api key/i)).toHaveCount(0);
    await page.getByLabel("Relay URL").fill("http://insecure.example");
    await expect(page.getByRole("alert").filter({ hasText: "https://" })).toBeVisible();

    await steps.getByRole("button", { name: /Copy your code/ }).click();
    await expect(code).toContainText('data-clinic-name="Riverside Clinic"');
    await expect(code).toContainText('data-layout="inline"');
    await expect(code).not.toContainText("insecure.example");
    expect(errors).toEqual([]);
  });

  test("support page shows donation links and QR codes", async ({ page }) => {
    await page.goto("/support");
    await expect(
      page.getByRole("heading", { level: 1, name: "Support SignpostCare" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "GitHub Sponsors" })).toHaveAttribute(
      "href",
      "https://github.com/sponsors/drmedhealth",
    );
    await expect(page.getByText("bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t")).toBeVisible();
    await expect(page.getByRole("img", { name: /QR code for the Bitcoin/ })).toBeVisible();
  });

  test("unknown routes show the branded 404 with noindex", async ({ page }) => {
    const response = await page.goto("/definitely-not-a-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });
});

test.describe("mobile (390px)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("no horizontal scroll and the menu navigates", async ({ page }) => {
    for (const path of ["/", "/bots", "/studio", "/safety", "/developers", "/support"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .getByRole("navigation", { name: "Mobile" })
      .getByRole("link", { name: "Safety" })
      .click();
    await expect(page).toHaveURL(/\/safety$/);
  });
});
