import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "ink" | "outline-ink";
type Size = "sm" | "md" | "lg";

// Pill buttons with a hard offset shadow on hover, like InstantKnowledgeBot.
const base =
  "group inline-flex items-center justify-center gap-2 rounded-full border-2 font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,border-color,color] duration-150 active:translate-x-0 active:translate-y-0 active:shadow-none disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "border-accent bg-accent text-accent-fg hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-card",
  secondary: "border-line-strong bg-surface text-fg hover:border-fg",
  ghost: "border-transparent text-muted hover:bg-surface-2 hover:text-fg",
  // For use on a yellow (accent) band: ink pill with paper text.
  ink: "border-accent-fg bg-accent-fg text-[#faf7ef] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#faf7ef]",
  // Secondary action on a yellow band.
  "outline-ink": "border-accent-fg bg-transparent text-accent-fg hover:bg-[rgb(10_10_10/0.08)]",
};

const sizes: Record<Size, string> = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-12 px-5 text-[15px]",
  lg: "min-h-14 px-7 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

/** Internal links use next/link; external ones open in a new tab with rel=noreferrer. */
export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
  external,
  ...rest
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  external?: boolean;
  "aria-label"?: string;
}) {
  const cls = buttonClass(variant, size, className);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}

/** The little arrow that nudges right on hover. */
export function Arrow() {
  return (
    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
      →
    </span>
  );
}
