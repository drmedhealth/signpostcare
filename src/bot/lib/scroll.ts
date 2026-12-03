/**
 * Thread auto-scroll. Only the bot's own message list ever scrolls: we set
 * scrollTop on the `[data-cc-scroll]` container and never call
 * scrollIntoView (which would also scroll the host page around an inline
 * embed or the portal's try-it frame).
 */

/** Breathing room above the anchor when it is scrolled to the top. */
export const THREAD_GAP = 12;

export interface ThreadMetrics {
  /** Top of the anchor (the person's last answer, else the new message), in scroll coordinates. */
  anchorTop: number;
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

/**
 * Where the thread should scroll so the newest bot message starts in view
 * (with the person's last answer just above it for context), never past
 * the content. Returns null when the thread is already there, so
 * re-renders that don't move the anchor never restart a scroll (no jitter).
 */
export function threadScrollTarget(m: ThreadMetrics): number | null {
  const max = Math.max(0, m.scrollHeight - m.clientHeight);
  const target = Math.min(max, Math.max(0, m.anchorTop - THREAD_GAP));
  return Math.abs(target - m.scrollTop) < 2 ? null : target;
}

/**
 * Space to keep below the anchor so the target above is always reachable.
 * Without it the thread SHRINKS when an answered question's options are
 * replaced by the short typing indicator, the browser clamps scrollTop (the
 * view jumps up), and then the new question scrolls it back down: the
 * "jumps when I click an answer" bug.
 */
export function threadTailMinHeight(clientHeight: number): number {
  return Math.max(0, Math.round(clientHeight - 2 * THREAD_GAP));
}

/** Scrolls the thread containing `latest` so `anchor` (or `latest`) starts at its top. */
export function revealInThread(
  latest: HTMLElement | null,
  anchor: HTMLElement | null,
  reduced: boolean,
): void {
  const sc = latest?.closest<HTMLElement>("[data-cc-scroll]");
  if (!latest || !sc) return;
  const el = anchor ?? latest;
  const anchorTop = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
  const top = threadScrollTarget({
    anchorTop,
    scrollTop: sc.scrollTop,
    scrollHeight: sc.scrollHeight,
    clientHeight: sc.clientHeight,
  });
  if (top === null) return;
  if (typeof sc.scrollTo === "function") {
    sc.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  } else {
    sc.scrollTop = top;
  }
}
