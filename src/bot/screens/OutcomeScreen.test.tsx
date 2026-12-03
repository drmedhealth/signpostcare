import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fixturePack, fixtureTwo, lookupFixture } from "../__fixtures__/packs";
import { CareBotView } from "../CareBotView";
import { URGENT_CARE_FALLBACK } from "../lib/handoff";
import type { BotConfig } from "../types";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    (query: string): MediaQueryList =>
      ({
        matches: query.includes("reduce"),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
});

const CONFIG: BotConfig = {
  packs: "all",
  layout: "inline",
  quality: "off",
  clinicName: "Sample Clinic",
  clinicPhone: "+1 555 010 0000",
  bookingUrl: "https://clinic.example/book?s={specialty}&u={urgency}&p={pack}",
  telehealthUrl: "https://clinic.example/video?s={specialty}",
  contactUrl: "https://clinic.example/contact",
};

/** Answers the fixture: "Fever" fires the urgent flag (same-day); "Itching" + 0 is routine. */
async function toOutcome(symptom: "Fever" | "Itching") {
  const user = userEvent.setup();
  render(
    <CareBotView
      config={CONFIG}
      resolved={{ packs: [fixturePack, fixtureTwo], start: fixturePack }}
      lookupPack={lookupFixture}
    />,
  );
  await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
  await user.click(screen.getByRole("button", { name: "Start" }));
  await user.click(await screen.findByRole("radio", { name: /Itchy rash/ }));
  await screen.findByRole("heading", { name: "How old are you?" });
  await user.click(screen.getByRole("button", { name: "30" }));
  await user.click(screen.getByRole("button", { name: /Continue/ }));
  await screen.findByRole("heading", { name: "Which of these do you have?" });
  await user.click(screen.getByRole("checkbox", { name: symptom }));
  await user.click(screen.getByRole("button", { name: /Continue/ }));
  await screen.findByRole("heading", { name: "How much does it bother you?" });
  await user.click(screen.getByRole("radio", { name: symptom === "Fever" ? /^3/ : /^0/ }));
  // The fixture outcome is routine; the fever flag raises it to same-day.
  await screen.findByRole("heading", {
    name: symptom === "Fever" ? "Be seen today" : "See a dermatology clinician",
  });
  return user;
}

const steps = () =>
  within(screen.getByRole("list", { name: "Next steps" }))
    .getAllByRole("link")
    .map((a) => a.textContent?.replace(" (opens in a new tab)", ""));

// Whole flows (consent → questions → outcome) through user-event take 3-5 s
// each in jsdom; vitest's 5 s default made them flaky on a loaded machine.
describe("outcome next steps", { timeout: 20_000 }, () => {
  it("same-day: call and urgent care come first", async () => {
    await toOutcome("Fever");
    expect(steps()).toEqual([
      "Call Sample Clinic",
      "Find urgent care",
      "Book a visit today",
      "Video visit",
      "Request a call back",
    ]);
    const urgent = screen.getByRole("link", { name: /Find urgent care/ });
    expect(urgent).toHaveAttribute("href", URGENT_CARE_FALLBACK);
    expect(urgent).toHaveAttribute("target", "_blank");
    expect(urgent).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: /Call Sample Clinic/ })).not.toHaveAttribute("target");
  });

  it("routine: online booking first; links carry no answers", async () => {
    await toOutcome("Itching");
    expect(steps()).toEqual([
      "Book online",
      "Video visit",
      "Call Sample Clinic",
      "Request a call back",
    ]);
    for (const a of within(screen.getByRole("list", { name: "Next steps" })).getAllByRole("link")) {
      const href = a.getAttribute("href") ?? "";
      for (const leak of ["itch", "rash", "30", "concern", "severity"]) {
        expect(href.toLowerCase()).not.toContain(leak);
      }
    }
    expect(screen.getByText(/never your answers/)).toBeInTheDocument();
  });

  it("shows a What to bring checklist with the pack's own items first", async () => {
    const user = await toOutcome("Itching");
    const summary = screen.getByText("What to bring");
    await user.click(summary);
    const items = summary.closest("details")?.querySelectorAll("li") ?? [];
    expect(items[0]?.textContent).toBe("Photos of the area");
    expect(screen.getByText("Photo ID")).toBeVisible();
  });

  it("front desk sheet: summary, QR code, Esc closes and returns focus", async () => {
    const user = await toOutcome("Fever");
    const open = screen.getByRole("button", { name: "Show at front desk" });
    await user.click(open);
    const sheet = await screen.findByRole("dialog", { name: "Front desk summary" });
    // Same escalated headline as the card, never the routine pack title.
    expect(within(sheet).getByText("Be seen today")).toBeInTheDocument();
    expect(within(sheet).queryByText("See a dermatology clinician")).toBeNull();
    expect(within(sheet).getByText("Dermatology (skin)")).toBeInTheDocument();
    expect(within(sheet).getByText("Fever", { selector: "li" })).toBeInTheDocument();
    expect(within(sheet).getByText(/Not a diagnosis/)).toBeInTheDocument();
    expect(
      await within(sheet).findByRole("img", { name: "QR code of this summary as text" }),
    ).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: "Close front desk summary" })).toHaveFocus();

    // Print opens a self-contained blob document holding the QR, nothing else.
    const open$ = vi.fn<typeof window.open>(() => null);
    vi.stubGlobal("open", open$);
    await user.click(within(sheet).getByRole("button", { name: /Print/ }));
    expect(open$).toHaveBeenCalledTimes(1);
    expect(within(sheet).getByRole("status")).toHaveTextContent(/blocked the print window/);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(open).toHaveFocus();
  });
});
