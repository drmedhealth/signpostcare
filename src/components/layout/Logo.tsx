import { cn } from "@/lib/utils";

/** SignpostCare mark: an ink signpost (one ink, one blue arrow board) on a yellow tile, pink hard shadow. */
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
        <rect x="14.6" y="3" width="2.8" height="25" rx="1.4" fill="currentColor" />
        <path d="M6.5 6h15l4 3.75-4 3.75h-15Z" fill="currentColor" />
        <path
          d="M25.5 15.5h-15l-4 3.75 4 3.75h15Z"
          fill="#5cb8ff"
          stroke="#0a0a0a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="10.5" y="27" width="11" height="2.4" rx="1.2" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <LogoMark />
      <span className="text-fg text-[17px]">
        Signpost<span className="text-accent-2">Care</span>
      </span>
    </span>
  );
}
