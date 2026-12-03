/** Quick-start and clinic-question chips, against the real engine and bundled packs. */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CareBot from "./CareBot";
import type { BotConfig } from "./types";

beforeEach(() =>
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduce"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })),
);

const base: BotConfig = { packs: "all", layout: "inline", quality: "off" };
const FAQS = [
  { q: "What are your hours?", a: "Mon to Fri 8 to 6." },
  { q: `<img src=x onerror="alert(1)">`, a: `<script>alert("x")</script> & <b>bold</b>` },
];

describe("quick-start chips", () => {
  it("need the consent box, then open the pack at its red-flag safety check", async () => {
    const user = userEvent.setup();
    render(<CareBot config={{ ...base, quickStarts: ["dermatology", "pediatrics"] }} />);
    const group = screen.getByRole("group", { name: /jump straight to a topic/i });
    const chips = within(group).getAllByRole("button");
    expect(chips.map((c) => c.textContent)).toEqual(["Skin", "My child"]);

    // Before consent: nudges to the box instead of starting.
    await user.click(within(group).getByRole("button", { name: "Start: Skin, hair & nails" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/tick the box/i);
    expect(screen.queryByRole("heading", { name: /safety check/ })).toBeNull();

    await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
    await user.click(within(group).getByRole("button", { name: "Start: Skin, hair & nails" }));
    // Same path as the picker: the engine's first step is the emergency screen.
    await screen.findByRole("heading", { name: /safety check/ });
    expect(screen.getByText("Skin")).toBeInTheDocument();
  });

  it("a chip still ends in the emergency hard stop when a red flag is ticked", async () => {
    const user = userEvent.setup();
    render(<CareBot config={{ ...base, quickStarts: ["mental-health"], faqs: FAQS }} />);
    await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
    await user.click(screen.getByRole("button", { name: "Start: Mental health" }));
    await screen.findByRole("heading", { name: /safety check/ });
    await user.click(screen.getByRole("checkbox", { name: /hurting or killing yourself/ }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByRole("link", { name: /Call 988/ })).toBeInTheDocument();
    // No clinic-question entry points over the hard stop.
    await user.click(screen.getByRole("button", { name: "Options" }));
    expect(screen.queryByRole("menuitem", { name: "Clinic questions" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Clinic questions" })).toBeNull();
  });

  it("hidden with quick-starts none, or when the embed opens straight into a pack", () => {
    const { unmount } = render(<CareBot config={{ ...base, quickStarts: [] }} />);
    expect(screen.queryByRole("group", { name: /jump straight/i })).toBeNull();
    unmount();
    render(<CareBot config={{ ...base, startPack: "dermatology" }} />);
    expect(screen.queryByRole("group", { name: /jump straight/i })).toBeNull();
  });
});

describe("clinic questions", () => {
  it("renders clinic text as plain text, never HTML", async () => {
    const user = userEvent.setup();
    const { container } = render(<CareBot config={{ ...base, faqs: FAQS }} />);
    const group = screen.getByRole("group", { name: "Clinic questions" });
    await user.click(within(group).getByRole("button", { name: FAQS[1]?.q }));
    expect(await screen.findByText(FAQS[1]?.a ?? "")).toBeInTheDocument();
    expect(container.querySelector("img, script, b")).toBeNull();
  });

  it("shows an answer as a bot bubble and Back returns to the start", async () => {
    const user = userEvent.setup();
    render(<CareBot config={{ ...base, faqs: FAQS }} />);
    await user.click(screen.getByRole("button", { name: "What are your hours?" }));
    expect(await screen.findByText("Mon to Fri 8 to 6.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Questions for the clinic/ })).toHaveFocus();
    // The welcome message is hidden (not gone) while the side thread is open.
    expect(screen.queryByRole("checkbox", { name: /I understand/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("checkbox", { name: /I understand/ })).toBeInTheDocument();
  });

  it("opens from the header menu mid-check and keeps the answers", async () => {
    const user = userEvent.setup();
    render(<CareBot config={{ ...base, faqs: FAQS, clinicName: "Riverside" }} />);
    await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
    await user.click(screen.getByRole("button", { name: "Start" }));
    await user.click(await screen.findByRole("button", { name: /Skin, hair/ }));
    await screen.findByRole("heading", { name: /safety check/ });

    await user.click(screen.getByRole("button", { name: "Options" }));
    await user.click(screen.getByRole("menuitem", { name: "Clinic questions" }));
    await screen.findByRole("heading", { name: "Questions for Riverside" });
    // Digit shortcuts can't reach the hidden question underneath.
    await user.keyboard("1");
    await user.click(screen.getByRole("button", { name: "What are your hours?" }));
    expect(await screen.findByText("Mon to Fri 8 to 6.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to my check" }));
    expect(screen.getByRole("heading", { name: /safety check/ })).toBeVisible();
    expect(screen.queryByRole("heading", { name: /Questions for/ })).toBeNull();
  });

  it("are absent without clinic FAQs", async () => {
    const user = userEvent.setup();
    render(<CareBot config={base} />);
    expect(screen.queryByRole("group", { name: "Clinic questions" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Options" }));
    expect(screen.queryByRole("menuitem", { name: "Clinic questions" })).toBeNull();
  });
});
