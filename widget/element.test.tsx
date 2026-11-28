import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CareCompassElement, defineCareCompass } from "./element";

afterEach(() => document.body.replaceChildren());

describe("<care-compass>", () => {
  it("defines once (double-load safe) and renders into an open shadow root", async () => {
    defineCareCompass();
    expect(() => defineCareCompass()).not.toThrow();
    expect(customElements.get("care-compass")).toBe(CareCompassElement);

    const el = document.createElement("care-compass");
    el.setAttribute("packs", "dermatology");
    el.setAttribute("quality", "off");
    document.body.appendChild(el);

    const shadow = el.shadowRoot;
    expect(shadow).not.toBeNull();
    await waitFor(() =>
      expect(shadow?.querySelector("button[aria-haspopup='dialog']")).not.toBeNull(),
    );
    // Nothing is rendered into the light DOM of the host page.
    expect(el.children).toHaveLength(0);
  });
});
