import { act, fireEvent, render, screen } from "@testing-library/react";
import { LazyMotion, domAnimation } from "framer-motion";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GREETING_DELAY_MS, Launcher } from "./Launcher";

function renderLauncher(open = false, onToggle = vi.fn()) {
  const utils = render(
    <LazyMotion features={domAnimation} strict>
      <Launcher open={open} reduced left={false} onToggle={onToggle} />
    </LazyMotion>,
  );
  return { onToggle, ...utils };
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

describe("Launcher", () => {
  it("has an accessible name and reflects the open state", () => {
    const { rerender, onToggle } = renderLauncher(false);
    const btn = screen.getByRole("button", { name: /Open care guide/ });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(btn).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledOnce();
    rerender(
      <LazyMotion features={domAnimation} strict>
        <Launcher open reduced left={false} onToggle={onToggle} />
      </LazyMotion>,
    );
    expect(screen.getByRole("button", { name: "Close care guide" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("shows the greeting once after a delay; dismissing it is remembered", () => {
    const { unmount } = renderLauncher();
    expect(screen.queryByText(/Not sure where to go/)).toBeNull();
    act(() => vi.advanceTimersByTime(GREETING_DELAY_MS));
    expect(screen.getByText(/Not sure where to go/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss greeting" }));
    expect(screen.queryByText(/Not sure where to go/)).toBeNull();
    unmount();

    // Next page view: no greeting.
    renderLauncher();
    act(() => vi.advanceTimersByTime(GREETING_DELAY_MS * 2));
    expect(screen.queryByText(/Not sure where to go/)).toBeNull();
  });

  it("the greeting opens the bot and Escape dismisses it", () => {
    const { onToggle } = renderLauncher();
    act(() => vi.advanceTimersByTime(GREETING_DELAY_MS));
    fireEvent.click(screen.getByRole("button", { name: /Not sure where to go/ }));
    expect(onToggle).toHaveBeenCalledOnce();
    fireEvent.keyDown(screen.getByRole("button", { name: /Not sure where to go/ }), {
      key: "Escape",
    });
    expect(screen.queryByText(/Not sure where to go/)).toBeNull();
  });
});
