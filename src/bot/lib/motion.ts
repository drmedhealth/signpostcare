import type { Transition, Variants } from "framer-motion";

export const SPRING: Transition = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 };
export const SOFT_SPRING: Transition = { type: "spring", stiffness: 260, damping: 28 };
export const INSTANT: Transition = { duration: 0 };

/**
 * Screen-to-screen transition. `custom` is the direction: 1 = forward,
 * -1 = back, so Back visibly reverses. Reduced motion = instant swap.
 */
export function screenVariants(reduced: boolean): Variants {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: INSTANT },
      exit: { opacity: 0, transition: INSTANT },
    };
  }
  return {
    initial: (dir: number) => ({ opacity: 0, x: dir * 48, scale: 0.98, filter: "blur(8px)" }),
    animate: {
      opacity: 1,
      x: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: { ...SPRING, opacity: { duration: 0.2 }, filter: { duration: 0.25 } },
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir * -36,
      scale: 0.985,
      filter: "blur(6px)",
      transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
    }),
  };
}

/** Children cascade in after their screen. */
export function staggerParent(reduced: boolean): Variants {
  return {
    initial: {},
    animate: { transition: reduced ? INSTANT : { staggerChildren: 0.035, delayChildren: 0.06 } },
  };
}

export function staggerChild(reduced: boolean): Variants {
  if (reduced) return { initial: { opacity: 1 }, animate: { opacity: 1 } };
  return {
    initial: { opacity: 0, y: 12, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1, transition: SPRING },
  };
}

/** Delay before a single-choice answer auto-advances (confirm animation). */
export const autoAdvanceMs = (reduced: boolean) => (reduced ? 120 : 380);
/** "Thinking" beat between steps. */
export const THINK_MS = 350;
