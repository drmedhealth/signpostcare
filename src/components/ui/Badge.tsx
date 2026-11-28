import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "accent" | "blue" | "pink" | "draft" | "reviewed" | "emergency";

const tones: Record<Tone, string> = {
  neutral: "border-line-strong bg-surface text-muted",
  accent: "border-fg bg-accent text-accent-fg",
  // Brand companions: soft tint + contrast-safe text token (never for severity).
  blue: "border-transparent bg-blue-soft text-blue-text",
  pink: "border-transparent bg-pink-soft text-pink-text",
  draft: "border-transparent bg-sameday-soft text-sameday",
  reviewed: "border-transparent bg-routine-soft text-routine",
  emergency: "border-transparent bg-emergency-soft text-emergency",
};

/** Small mono pill (status, version, audience). */
export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide whitespace-nowrap uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
