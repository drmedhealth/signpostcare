/**
 * Small presentational primitives shared by the bot screens.
 * "Paper & Ink": paper surfaces, ink text, the accent only as a fill (with
 * accent-fg on it), and hard offset shadows on things you can press.
 */
import { m, type HTMLMotionProps } from "framer-motion";
import { CalendarClock, CalendarDays, Clock, Siren, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Urgency } from "@/core/schema";
import { URGENCY_COPY } from "@/core/specialties";

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

export const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Pressable "pop": ink border + small hard shadow that lifts on hover and
 * presses in on tap. `translate` is its own CSS property in Tailwind 4, so
 * it never fights framer-motion's `transform`.
 */
export const POP =
  "border-[1.5px] border-fg shadow-[2px_2px_0_var(--fg)] enabled:hover:-translate-x-px enabled:hover:-translate-y-px enabled:hover:shadow-[3px_3px_0_var(--fg)] enabled:active:translate-x-px enabled:active:translate-y-px enabled:active:shadow-[1px_1px_0_var(--fg)] transition-[translate,box-shadow,background-color,border-color]";

/** Same lift for links (no :enabled on <a>). */
const POP_LINK =
  "border-[1.5px] border-fg shadow-[2px_2px_0_var(--fg)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_var(--fg)] active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0_var(--fg)] transition-[translate,box-shadow,background-color]";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "sos" | "sos-outline";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg font-semibold hover:bg-accent-hover",
  // Border at 60% ink keeps >= 3:1 against paper in both themes (WCAG 1.4.11).
  secondary:
    "bg-surface text-fg border-[1.5px] border-fg/60 hover:border-fg hover:bg-surface-2 font-medium",
  ghost: "text-muted hover:text-fg hover:bg-surface-2 font-medium",
  // `text-bg` on the emergency fill: paper on deep red (light), ink on coral (dark).
  danger: "bg-emergency text-bg font-semibold",
  // Used ON the red emergency card: inverted, so it is the brightest thing there.
  sos: "bg-bg text-emergency font-bold",
  "sos-outline": "border-2 border-bg/85 text-bg font-semibold hover:bg-bg/10",
};

const POPS: Partial<Record<Variant, boolean>> = { primary: true, danger: true };

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  children?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  icon: I,
  iconRight: IR,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <m.button
      type={type}
      className={cx(
        "relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" && "px-3 text-sm",
        size === "md" && "px-4 text-[0.95rem]",
        size === "lg" && "min-h-13 px-6 text-base",
        VARIANTS[variant],
        POPS[variant] && POP,
        POPS[variant] && "disabled:shadow-none",
        FOCUS,
        className,
      )}
      {...rest}
    >
      {I && <I aria-hidden="true" className="size-[1.1em] shrink-0" />}
      {children}
      {IR && <IR aria-hidden="true" className="size-[1.1em] shrink-0" />}
    </m.button>
  );
}

/** Link styled as a button (tel:, sms:, booking). */
export function LinkButton({
  href,
  variant = "primary",
  icon: I,
  children,
  className,
  newTab,
  size = "md",
}: {
  href: string;
  variant?: Variant;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  newTab?: boolean;
  size?: "md" | "lg";
}) {
  return (
    <a
      href={href}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-center no-underline",
        size === "lg" && "min-h-14 px-5 text-lg",
        VARIANTS[variant],
        (POPS[variant] || variant === "sos") && POP_LINK,
        FOCUS,
        className,
      )}
    >
      {I && <I aria-hidden="true" className="size-[1.1em] shrink-0" />}
      {children}
    </a>
  );
}

export const URGENCY_STYLE: Record<Urgency, { cls: string; icon: LucideIcon; dot: string }> = {
  emergency: { cls: "text-emergency bg-emergency-soft", icon: Siren, dot: "bg-emergency" },
  "same-day": { cls: "text-sameday bg-sameday-soft", icon: Clock, dot: "bg-sameday" },
  "within-days": { cls: "text-days bg-days-soft", icon: CalendarClock, dot: "bg-days" },
  routine: { cls: "text-routine bg-routine-soft", icon: CalendarDays, dot: "bg-routine" },
};

/** Urgency badge: colour + icon + words, so colour is never the only signal. */
export function UrgencyBadge({ urgency, className }: { urgency: Urgency; className?: string }) {
  const s = URGENCY_STYLE[urgency];
  const I = s.icon;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-current px-3 py-1 text-sm font-semibold",
        s.cls,
        className,
      )}
    >
      <I aria-hidden="true" className="size-4" />
      {URGENCY_COPY[urgency].label}
    </span>
  );
}

export function SrOnly({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("bg-surface-2 block animate-pulse rounded-md", className)}
    />
  );
}
