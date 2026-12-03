import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { validatePack } from "@/core/engine";
import { fixturePack, fixtureTwo, lookupFixture } from "./__fixtures__/packs";
import { CareBotView } from "./CareBotView";
import type { BotConfig } from "./types";

function mockMatchMedia(reduce = true) {
  vi.stubGlobal(
    "matchMedia",
    (query: string): MediaQueryList =>
      ({
        matches: reduce && query.includes("reduce"),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );
}

beforeEach(() => mockMatchMedia());

const BOOKING = "https://clinic.example/book?s={specialty}&u={urgency}&p={pack}";

function renderBot(config: Partial<BotConfig> = {}) {
  const user = userEvent.setup();
  const utils = render(
    <CareBotView
      config={{ packs: "all", layout: "inline", quality: "off", bookingUrl: BOOKING, ...config }}
      resolved={{ packs: [fixturePack, fixtureTwo], start: fixturePack }}
      lookupPack={lookupFixture}
    />,
  );
  return { user, ...utils };
}

async function consentAndStart(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
  await user.click(screen.getByRole("button", { name: "Start" }));
  await screen.findByRole("heading", { name: "What brings you in?" });
}

async function answerAge(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole("heading", { name: "How old are you?" });
  await user.click(screen.getByRole("button", { name: "30" }));
  await user.click(screen.getByRole("button", { name: /Continue/ }));
}

/** The engine asks the pack's first question before demographics. */
async function toSymptoms(user: ReturnType<typeof userEvent.setup>) {
  await consentAndStart(user);
  await user.click(screen.getByRole("radio", { name: /Itchy rash/ }));
  await answerAge(user);
  await screen.findByRole("heading", { name: "Which of these do you have?" });
}

describe("fixtures", () => {
  it("are valid packs", () => {
    expect(validatePack(fixturePack).ok).toBe(true);
    expect(validatePack(fixtureTwo).ok).toBe(true);
  });
});

// Whole flows (consent → questions → outcome) through user-event take 3-5 s
// each in jsdom; vitest's 5 s default made them flaky on a loaded machine.
describe("<CareBot/> flow", { timeout: 20_000 }, () => {
  it("consent gate blocks Start until ticked", async () => {
    const { user } = renderBot();
    const start = screen.getByRole("button", { name: "Start" });
    expect(start).toBeDisabled();
    await user.click(start);
    expect(screen.queryByRole("heading", { name: "What brings you in?" })).toBeNull();
    expect(screen.getByText(/Anonymous · nothing saved/)).toBeInTheDocument();
    expect(screen.getByText("How privacy works")).toBeInTheDocument();
    await consentAndStart(user);
    // The thread keeps the greeting and shows the person's "Start" reply.
    expect(screen.getByText("You answered:", { exact: false })).toBeInTheDocument();
  });

  it("thread: answers appear as bubbles and Change answer goes back via the engine", async () => {
    const { user } = renderBot();
    await consentAndStart(user);
    await user.click(screen.getByRole("radio", { name: /Itchy rash/ }));
    await screen.findByRole("heading", { name: "How old are you?" });
    // The answered question is now history (not a heading) with the answer bubble.
    expect(screen.queryByRole("heading", { name: "What brings you in?" })).toBeNull();
    expect(screen.getByText("What brings you in?")).toBeInTheDocument();
    expect(screen.getByText("Itchy rash")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("progressbar", { name: "Progress" })).not.toHaveAttribute(
        "aria-valuenow",
        "0",
      ),
    );
    expect(screen.getByText(/Question 2 of ~/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Change answer: Itchy rash" }));
    await screen.findByRole("heading", { name: "What brings you in?" });
    expect(screen.queryByText("Itchy rash", { selector: "p" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Change answer/ })).toBeNull();
  });

  it("single choice auto-advances without a Continue button", async () => {
    const { user } = renderBot();
    await consentAndStart(user);
    expect(screen.queryByRole("button", { name: /Continue/ })).toBeNull();
    await user.click(screen.getByRole("radio", { name: /Itchy rash/ }));
    expect(screen.getByRole("radio", { name: /Itchy rash/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await screen.findByRole("heading", { name: "How old are you?" });
  });

  it("multi choice: exclusive option clears the others", async () => {
    const { user } = renderBot();
    await toSymptoms(user);

    const cont = screen.getByRole("button", { name: /Continue/ });
    expect(cont).toBeDisabled();
    const box = (name: string) => screen.getByRole("checkbox", { name });
    await user.click(box("Itching"));
    await user.click(box("Swelling"));
    expect(box("Itching")).toHaveAttribute("aria-checked", "true");
    expect(box("Swelling")).toHaveAttribute("aria-checked", "true");

    await user.click(box("None of these"));
    expect(box("None of these")).toHaveAttribute("aria-checked", "true");
    expect(box("Itching")).toHaveAttribute("aria-checked", "false");
    expect(box("Swelling")).toHaveAttribute("aria-checked", "false");

    await user.click(box("Itching"));
    expect(box("None of these")).toHaveAttribute("aria-checked", "false");
    expect(cont).toBeEnabled();
    await user.click(cont);
    await screen.findByRole("heading", { name: "How much does it bother you?" });
  });

  it("emergency takeover has call buttons and no way to continue", async () => {
    const { user } = renderBot({ clinicPhone: "+1 (555) 010-0000", clinicName: "Sample Clinic" });
    await consentAndStart(user);
    await user.click(screen.getByRole("radio", { name: /Crushing chest pressure/ }));

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByRole("heading", { name: "Please call 911 now" })).toBeInTheDocument();
    expect(within(alert).getByRole("link", { name: /Call 911/ })).toHaveAttribute(
      "href",
      "tel:911",
    );
    expect(within(alert).getByRole("link", { name: /Call Sample Clinic/ })).toHaveAttribute(
      "href",
      "tel:+15550100000",
    );
    expect(screen.queryByRole("button", { name: /continue/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Back$/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Change answer/ })).toBeNull();
    // No options of any kind remain once the hard stop shows.
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(within(alert).getByRole("button", { name: /Start over/ })).toBeInTheDocument();

    // Alt+Left must not leave the emergency screen.
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("outcome booking link never contains answers", async () => {
    const { user } = renderBot();
    await toSymptoms(user);
    await user.click(screen.getByRole("checkbox", { name: "Fever" }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    await screen.findByRole("heading", { name: "How much does it bother you?" });
    await user.click(screen.getByRole("radio", { name: /^3/ }));

    // The fever flag raised a routine outcome to same-day: the headline follows the urgency.
    await screen.findByRole("heading", { name: "Be seen today" });
    const book = screen.getByRole("link", { name: /Book/ });
    const href = book.getAttribute("href") ?? "";
    expect(href).toBe("https://clinic.example/book?s=dermatology&u=same-day&p=fixture-one");
    for (const leak of ["rash", "fever", "itch", "s3", "30", "concern", "severity", "Fever"]) {
      expect(href).not.toContain(leak);
    }
    expect(book).toHaveAttribute("target", "_blank");
    expect(book).toHaveAttribute("rel", expect.stringContaining("noopener"));
    // Urgent flag message is shown and urgency is not colour-only.
    expect(screen.getByText("Get seen today")).toBeInTheDocument();
    expect(screen.getAllByText("Today").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: /Continue with the Second fixture check/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show summary for your clinician" }),
    ).toBeInTheDocument();
    // The header offers the summary too, once there is an outcome.
    expect(await screen.findByRole("button", { name: "Clinician summary" })).toBeInTheDocument();
  });

  it("summary sheet opens from the outcome, shows answers and closes with Esc", async () => {
    const { user } = renderBot();
    await toSymptoms(user);
    await user.click(screen.getByRole("checkbox", { name: "Itching" }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    await screen.findByRole("heading", { name: "How much does it bother you?" });
    await user.click(screen.getByRole("radio", { name: /^0/ }));
    await user.click(
      await screen.findByRole("button", { name: "Show summary for your clinician" }),
    );
    const sheet = await screen.findByRole("dialog", { name: "Clinician summary" });
    expect(within(sheet).getByText(/v1\.0\.0 · draft content/)).toBeInTheDocument();
    expect(
      within(sheet).getByRole("button", { name: /Edit answer: What brings you in?/ }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("start over (with in-panel confirm) wipes the session", async () => {
    const { user } = renderBot();
    await toSymptoms(user);

    await user.click(screen.getByRole("button", { name: "Start over" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Start over" }));

    await screen.findByRole("heading", { name: "What brings you in?" });
    expect(screen.getByRole("radio", { name: /Itchy rash/ })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await user.click(screen.getByRole("radio", { name: /Itchy rash/ }));
    await screen.findByRole("heading", { name: "How old are you?" });
    // Age is unset again: Continue disabled, no remembered value.
    expect(screen.getByRole("button", { name: /Continue/ })).toBeDisabled();
    expect(screen.getByRole("slider", { name: "Age in years" })).toHaveAttribute(
      "aria-valuetext",
      "Not set",
    );
  });

  it("keyboard: digits select, Enter continues, Alt+Left goes back", async () => {
    const { user } = renderBot();
    await consentAndStart(user);

    await user.keyboard("1");
    await answerAge(user);
    await screen.findByRole("heading", { name: "Which of these do you have?" });
    await user.keyboard("2");
    expect(screen.getByRole("checkbox", { name: "Swelling" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
    await screen.findByRole("heading", { name: "How old are you?" });
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
    await screen.findByRole("heading", { name: "What brings you in?" });
    await user.keyboard("1");
    await answerAge(user);
    await screen.findByRole("heading", { name: "Which of these do you have?" });
    await user.keyboard("1");
    await user.keyboard("{Enter}");
    await screen.findByRole("heading", { name: "How much does it bother you?" });
  });

  it("floating: Esc closes the panel, with a confirm mid-flow", async () => {
    const { user } = renderBot({ layout: "floating" });
    await user.click(screen.getByRole("button", { name: /Open care guide/ }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await user.click(screen.getByRole("button", { name: /Open care guide/ }));
    await consentAndStart(user);
    await user.click(screen.getByRole("radio", { name: /Itchy rash/ }));
    await screen.findByRole("heading", { name: "How old are you?" });
    await user.keyboard("{Escape}");
    const confirm = await screen.findByRole("alertdialog");
    await user.click(within(confirm).getByRole("button", { name: "Close and clear" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    // Reopening starts fresh at the consent gate.
    await user.click(screen.getByRole("button", { name: /Open care guide/ }));
    expect(await screen.findByRole("button", { name: "Start" })).toBeDisabled();
  });

  it("continue-with starts a fresh session in the next pack and carries demographics", async () => {
    const { user } = renderBot();
    await toSymptoms(user);
    await user.click(screen.getByRole("checkbox", { name: "None of these" }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    await screen.findByRole("heading", { name: "How much does it bother you?" });
    await user.click(screen.getByRole("radio", { name: /^0/ }));
    await user.click(
      await screen.findByRole("button", { name: /Continue with the Second fixture check/ }),
    );
    await screen.findByRole("heading", { name: "Where does it hurt?" });
    expect(screen.getByRole("radio", { name: "Several places" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Knee" }));
    // Age carried over, so only sex is asked.
    await screen.findByRole("heading", { name: "What sex were you assigned at birth?" });
    await user.click(screen.getByRole("radio", { name: "Prefer not to say" }));
    await screen.findByRole("heading", { name: "See an orthopedics clinician" });
  });

  it("does not emit postMessage or custom events", async () => {
    const post = vi.spyOn(window, "postMessage");
    const dispatch = vi.spyOn(window, "dispatchEvent");
    const { user } = renderBot();
    await toSymptoms(user);
    expect(post).not.toHaveBeenCalled();
    expect(dispatch.mock.calls.some(([e]) => e instanceof CustomEvent)).toBe(false);
  });
});
