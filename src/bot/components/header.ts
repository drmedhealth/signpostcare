/**
 * Classes for controls that sit on the accent-filled header. The theme ring
 * can be the accent itself (dark theme, or a clinic brand colour), which
 * would vanish on an accent background, so these rings use accent-fg.
 */
export const HEADER_FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-fg";

export const HEADER_BTN = [
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-current transition-colors",
  "hover:bg-[color-mix(in_srgb,var(--accent-fg)_12%,transparent)] disabled:cursor-not-allowed disabled:opacity-40",
  HEADER_FOCUS,
].join(" ");
