import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SignpostCareElement, defineSignpostCare } from "./element";

afterEach(() => document.body.replaceChildren());

describe("<signpost-care>", () => {
  it("defines once (double-load safe) and renders into an open shadow root", async () => {
    defineSignpostCare();
    expect(() => defineSignpostCare()).not.toThrow();
    expect(customElements.get("signpost-care")).toBe(SignpostCareElement);

    const el = document.createElement("signpost-care");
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
