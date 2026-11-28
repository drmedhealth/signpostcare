/** Integration smoke test against the real engine and bundled packs. */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CareBot from "./CareBot";

beforeEach(() =>
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduce"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })),
);

describe("<CareBot/> with bundled packs", () => {
  it("router: picker → safety screen → 988 emergency hard stop", async () => {
    const user = userEvent.setup();
    render(<CareBot config={{ packs: "all", layout: "inline", quality: "off" }} />);
    await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
    await user.click(screen.getByRole("button", { name: "Start" }));
    await user.click(await screen.findByRole("button", { name: /Not sure\? Start here/ }));
    await screen.findByRole("heading", { name: /safety check/ });
    await user.click(screen.getByRole("checkbox", { name: /hurting or killing yourself/ }));
    await user.click(screen.getByRole("button", { name: /Continue/ }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByRole("link", { name: /Call 988/ })).toHaveAttribute(
      "href",
      "tel:988",
    );
    expect(within(alert).getByRole("link", { name: /Text 988/ })).toHaveAttribute(
      "href",
      "sms:988",
    );
  });

  it("explicit pack list skips unknown ids and shows the grid", async () => {
    const user = userEvent.setup();
    render(
      <CareBot
        config={{ packs: ["dermatology", "nope", "orthopedics"], layout: "inline", quality: "off" }}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: /I understand/ }));
    await user.click(screen.getByRole("button", { name: "Start" }));
    await screen.findByRole("heading", { name: "What can I help with?" });
    expect(screen.queryByRole("button", { name: /Not sure/ })).toBeNull();
    const list = screen.getByRole("list", { name: "Specialties" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    // Released packs carry no "Draft" badge.
    expect(within(list).queryByText(/draft/i)).toBeNull();
  });
});
