"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

/**
 * Light/dark switch with a sliding yellow knob (InstantKnowledgeBot style).
 * Light is the default; next-themes persists only this display preference.
 * "Match system" stays available in the command palette.
 */
export function ThemeToggle({
  className,
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  // The stored theme is only known on the client; render "light" until then.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const dark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className={cn(
        "border-line-strong bg-surface text-fg hover:border-fg inline-flex min-h-11 items-center gap-2 rounded-full border-2 text-sm font-semibold transition-colors",
        showLabel ? "pr-3 pl-1.5" : "px-1.5",
        className,
      )}
    >
      <span className="bg-surface-2 relative h-7 w-12 shrink-0 rounded-full" aria-hidden>
        <span
          className={cn(
            "bg-accent text-accent-fg absolute top-0.5 left-0.5 grid h-6 w-6 place-items-center rounded-full transition-transform duration-200",
            dark && "translate-x-5",
          )}
        >
          <Icon name={dark ? "Moon" : "Sun"} size={14} strokeWidth={2.4} />
        </span>
      </span>
      {showLabel ? <span>Dark mode</span> : null}
    </button>
  );
}
