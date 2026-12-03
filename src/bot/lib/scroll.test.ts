import { afterEach, describe, expect, it, vi } from "vitest";
import { revealInThread, THREAD_GAP, threadScrollTarget, threadTailMinHeight } from "./scroll";

const metrics = { scrollTop: 0, scrollHeight: 2000, clientHeight: 600 };

describe("threadScrollTarget", () => {
  it("puts the anchor just below the top of the thread", () => {
    expect(threadScrollTarget({ ...metrics, anchorTop: 900 })).toBe(900 - THREAD_GAP);
  });

  it("never scrolls past the end of the content or above the start", () => {
    expect(threadScrollTarget({ ...metrics, anchorTop: 1900 })).toBe(1400);
    expect(threadScrollTarget({ ...metrics, scrollTop: 300, anchorTop: 4 })).toBe(0);
  });

  it("does nothing when the thread is already there (no jitter on re-render)", () => {
    expect(threadScrollTarget({ ...metrics, scrollTop: 888, anchorTop: 900 })).toBeNull();
    expect(threadScrollTarget({ ...metrics, scrollHeight: 500, anchorTop: 300 })).toBeNull();
  });

  it("with the tail spacer, the anchor is always reachable", () => {
    const clientHeight = 600;
    const anchorTop = 1500;
    // Content ends with a latest slot at least threadTailMinHeight tall + 20px padding.
    const scrollHeight = anchorTop + threadTailMinHeight(clientHeight) + 20;
    expect(threadScrollTarget({ anchorTop, scrollTop: 0, scrollHeight, clientHeight })).toBe(
      anchorTop - THREAD_GAP,
    );
  });
});

describe("revealInThread", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("scrolls only the thread container, never the page", () => {
    document.body.innerHTML = `<div data-cc-scroll><div id="a"></div><div id="l"></div></div>`;
    const sc = document.querySelector<HTMLElement>("[data-cc-scroll]");
    const latest = document.getElementById("l");
    const anchor = document.getElementById("a");
    if (!sc || !latest || !anchor) throw new Error("fixture");
    Object.defineProperties(sc, {
      scrollHeight: { value: 2000 },
      clientHeight: { value: 600 },
    });
    sc.getBoundingClientRect = () => ({ top: 100 }) as DOMRect;
    anchor.getBoundingClientRect = () => ({ top: 700 }) as DOMRect;
    const scrollTo = vi.fn();
    sc.scrollTo = scrollTo;
    const pageScroll = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const intoView = vi.fn();
    Element.prototype.scrollIntoView = intoView;

    revealInThread(latest, anchor, true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 600 - THREAD_GAP, behavior: "auto" });
    revealInThread(latest, anchor, false);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 600 - THREAD_GAP, behavior: "smooth" });
    expect(pageScroll).not.toHaveBeenCalled();
    expect(intoView).not.toHaveBeenCalled();
  });
});
