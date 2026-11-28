import { cn } from "@/lib/utils";

/** CareCompass mark: an ink compass needle with a blue hub on a yellow tile, pink hard shadow. */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn(
        "cc-tile cc-pop-yellow rounded-[10px] shadow-[3px_3px_0_var(--pink)]",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" width={size * 0.66} height={size * 0.66}>
        <circle cx="16" cy="16" r="12.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M16 6.5 19.4 16 16 25.5 12.6 16Z" fill="currentColor" />
        <circle cx="16" cy="16" r="2.4" fill="#5cb8ff" stroke="#0a0a0a" strokeWidth="1" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <LogoMark />
      <span className="text-fg text-[17px]">
        Care<span className="text-accent-2">Compass</span>
      </span>
    </span>
  );
}
