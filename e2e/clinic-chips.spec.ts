import { expect, test } from "@playwright/test";
import { without3D } from "./helpers";

/**
 * Start-screen chips in the real widget (Shadow DOM, attributes): a topic
 * chip opens the safety check first, and clinic questions round-trip JSON
 * with quotes and apostrophes from an HTML attribute.
 */
const FAQS = [
  { q: "What are your hours?", a: "Mon to Fri 8am to 6pm.\nSat 9am to 1pm." },
  { q: `Do you take "Blue Cross"?`, a: `Yes, we're in network. <b>Bring</b> your card.` },
];

test.beforeEach(async ({ page }) => {
  await without3D(page);
  await page.goto("/widget/demo.html");
  await page.evaluate((faqs) => {
    const el = document.querySelector(".inline-bot signpost-care");
    el?.setAttribute("packs", "all");
    el?.setAttribute("quick-starts", "dermatology,pediatrics,orthopedics");
    el?.setAttribute("faqs", JSON.stringify(faqs));
  }, FAQS);
});

test("a quick-start chip goes through the safety check first", async ({ page }) => {
  const bot = page.locator(".inline-bot signpost-care");
  const chips = bot.getByRole("group", { name: /jump straight to a topic/i });
  await expect(chips.getByRole("button")).toHaveText(["Skin", "My child", "Back & joints"]);
  await bot.getByRole("checkbox", { name: /general health information/ }).check();
  await chips.getByRole("button", { name: /Start: Child health/ }).click();
  await expect(bot.getByRole("heading", { name: /safety check/ })).toBeVisible();
});

test("clinic questions show plain-text answers and go back", async ({ page }) => {
  const bot = page.locator(".inline-bot signpost-care");
  await bot.getByRole("button", { name: `Do you take "Blue Cross"?` }).click();
  await expect(bot.getByText(`Yes, we're in network. <b>Bring</b> your card.`)).toBeVisible();
  await expect(bot.locator("b")).toHaveCount(0);
  await bot.getByRole("button", { name: "What are your hours?" }).click();
  await expect(bot.getByText(/Sat 9am to 1pm/)).toBeVisible();
  await bot.getByRole("button", { name: "Back", exact: true }).click();
  await expect(bot.getByRole("checkbox", { name: /general health information/ })).toBeVisible();
});
