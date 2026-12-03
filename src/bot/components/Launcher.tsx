/**
 * The floating launcher: a 60px round button in the bot's accent with a
 * custom "signpost in a speech bubble" glyph that morphs to an X while the
 * panel is open, a gentle ring pulse until first opened (none with reduced
 * motion), and a one-time greeting bubble. Purely presentational: opening,
 * closing and focus return live in CareBotView.
 */
import { AnimatePresence, m } from "framer-motion";
import { X } from "lucide-react";
import { forwardRef, useEffect, useState } from "react";
import { cx } from "./ui";

/** The greeting's dismissal holds no health data, so it may persist (AGENTS.md rule 2). */
const GREETING_KEY = "signpostcare:greeting-dismissed:v1";
/** Delay before the greeting appears, so it never competes with the host page's first paint. */
export const GREETING_DELAY_MS = 4000;

function greetingDismissed(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(GREETING_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberGreetingDismissed() {
  try {
    localStorage.setItem(GREETING_KEY, "1");
  } catch {
    // Storage blocked: the dismissal lasts for this page view only.
  }
}

/**
 * A speech bubble holding a two-armed signpost (blue arm one way, pink the
 * other): "ask, and I'll point you the right way". Ink follows currentColor
 * (the accent's contrast colour), so it holds under any clinic brand colour.
 */
export function SignpostGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
      <path
        d="M8 4.5h16a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h-8.2l-5.6 4.6a.6.6 0 0 1-1-.47V24.5H8a5 5 0 0 1-5-5v-10a5 5 0 0 1 5-5Z"
        fill="#ffffff"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M16 8.6v13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M16 9h6.6l2.4 2.3-2.4 2.3H16Z"
        fill="var(--blue)"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M16 14.9H9.4L7 17.2l2.4 2.3H16Z"
        fill="var(--pink)"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
      <path
        d="M10 10l12 12M22 10 10 22"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface LauncherProps {
  open: boolean;
  reduced: boolean;
  left: boolean;
  onToggle: () => void;
}

export const Launcher = forwardRef<HTMLButtonElement, LauncherProps>(function Launcher(
  { open, reduced, left, onToggle },
  ref,
) {
  const [opened, setOpened] = useState(false);
  const [greeting, setGreeting] = useState(false);

  // Once opened, the idle pulse and the greeting are done for this page view.
  if (open && !opened) setOpened(true);

  // Shown once, a few seconds in, unless the bot was already opened or the
  // greeting was dismissed before (on this site).
  useEffect(() => {
    if (opened || greetingDismissed()) return;
    const t = window.setTimeout(() => setGreeting(true), GREETING_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [opened]);

  const dismiss = () => {
    setGreeting(false);
    rememberGreetingDismissed();
  };

  const showGreeting = greeting && !open && !opened;

  const greetingBubble = showGreeting && (
    <m.div
      key="greeting"
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
      style={{ transformOrigin: left ? "bottom left" : "bottom right" }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          dismiss();
        }
      }}
      className={cx(
        "bg-surface text-fg border-fg fixed bottom-[5.75rem] z-[2147483001] flex max-w-[calc(100vw-2.5rem)] items-center gap-1 rounded-2xl border-2 py-1 pr-1 pl-1 shadow-[3px_3px_0_var(--blue)]",
        left ? "left-5 rounded-bl-md" : "right-5 rounded-br-md",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className="text-fg min-h-10 cursor-pointer rounded-xl px-2.5 text-left text-sm leading-snug font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)]"
      >
        Not sure where to go?{" "}
        <span className="underline decoration-[var(--pink)] decoration-2 underline-offset-4">
          Ask me
        </span>
      </button>
      <button
        type="button"
        aria-label="Dismiss greeting"
        title="Dismiss"
        onClick={dismiss}
        className="text-muted hover:text-fg hover:bg-surface-2 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)]"
      >
        <X aria-hidden="true" className="size-4" strokeWidth={2.4} />
      </button>
    </m.div>
  );

  return (
    <>
      {/* No exit animation to wait for with reduced motion: it simply goes. */}
      {reduced ? greetingBubble : <AnimatePresence>{greetingBubble}</AnimatePresence>}

      <m.button
        ref={ref}
        type="button"
        aria-label={open ? "Close care guide" : "Open care guide: find the right care"}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-cc-launcher=""
        data-open={open ? "" : undefined}
        onClick={onToggle}
        initial={reduced ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={
          reduced ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 22, delay: 0.3 }
        }
        className={cx(
          "group bg-accent text-accent-fg border-fg fixed bottom-5 z-[2147483001] grid size-15 cursor-pointer place-items-center rounded-full border-2",
          // Hard pink offset + soft lift shadow; hover rises, press sinks into the shadow.
          "shadow-[3px_3px_0_var(--pink),0_10px_24px_-8px_rgb(10_10_10/0.45)] transition-[translate,box-shadow] duration-150",
          "hover:-translate-x-px hover:-translate-y-0.5 hover:shadow-[4px_5px_0_var(--pink),0_14px_28px_-8px_rgb(10_10_10/0.5)]",
          "active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--pink),0_4px_10px_-6px_rgb(10_10_10/0.4)]",
          "outline-none focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[var(--ring)]",
          left ? "left-5" : "right-5",
          open && "max-[480px]:hidden",
        )}
      >
        {!opened && !reduced && (
          <>
            {/* Idle pulse: two soft rings in the brand companions (decorative). */}
            <m.span
              aria-hidden="true"
              className="border-blue pointer-events-none absolute -inset-0.5 rounded-full border-2"
              animate={{ scale: [1, 1.45], opacity: [0.7, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 3.2, ease: "easeOut" }}
            />
            <m.span
              aria-hidden="true"
              className="border-pink pointer-events-none absolute -inset-0.5 rounded-full border-2"
              animate={{ scale: [1, 1.3], opacity: [0.7, 0] }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                repeatDelay: 3.2,
                ease: "easeOut",
                delay: 0.35,
              }}
            />
          </>
        )}
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <m.span
              key="x"
              initial={reduced ? false : { rotate: -90, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { rotate: 90, scale: 0.6, opacity: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.16 }}
              className="grid place-items-center"
            >
              <CloseGlyph className="size-8" />
            </m.span>
          ) : (
            <m.span
              key="glyph"
              initial={reduced ? false : { rotate: 90, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { rotate: -90, scale: 0.6, opacity: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.16 }}
              className="grid place-items-center transition-transform duration-200 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
            >
              <SignpostGlyph className="size-10" />
            </m.span>
          )}
        </AnimatePresence>
      </m.button>
    </>
  );
});
