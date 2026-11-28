import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Header block for interior pages, InstantKnowledgeBot style: mono kicker,
 * big tight headline (wrap a word in <mark className="cc-mark"> to highlight
 * it), plain-language lede and obvious actions.
 */
export function PageHero({
  kicker,
  title,
  children,
  actions,
  aside,
}: {
  kicker?: string;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  /** Optional right-hand card on wide screens. */
  aside?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid gap-10 pt-12 pb-12 sm:pt-16 sm:pb-14",
        aside ? "lg:grid-cols-[1.3fr_0.7fr] lg:items-center" : null,
      )}
    >
      <div className="flex max-w-3xl flex-col gap-6">
        {kicker ? <p className="cc-kicker">{`// ${kicker}`}</p> : null}
        <h1 className="cc-h1 text-fg">{title}</h1>
        {children ? (
          <div className="text-muted max-w-2xl text-lg leading-relaxed text-pretty sm:text-xl">
            {children}
          </div>
        ) : null}
        {actions ? <div className="flex flex-wrap gap-3 pt-1">{actions}</div> : null}
      </div>
      {aside ? <div className="min-w-0">{aside}</div> : null}
    </div>
  );
}

/** Standard width container for interior pages. */
export function PageShell({
  children,
  className,
  narrow = false,
}: {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6", narrow ? "max-w-4xl" : "max-w-7xl", className)}
    >
      {children}
    </div>
  );
}

/** Long-form prose styling for legal and safety pages. */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("cc-prose", className)}>{children}</div>;
}

/** "On this page" jump links, as a bordered card. */
export function Toc({ items }: { items: ReadonlyArray<readonly [string, string]> }) {
  return (
    <nav aria-label="On this page" className="cc-card mb-12 p-5 sm:p-6">
      <p className="cc-kicker mb-3">{"// on this page"}</p>
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {items.map(([id, label]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="text-fg hover:bg-surface-2 flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold"
            >
              <span aria-hidden className="text-muted font-mono text-sm">
                →
              </span>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
