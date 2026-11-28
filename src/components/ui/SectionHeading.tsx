import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Mono kicker ("// how it works") + big display title + optional lede.
 * `tone` is a .cc-pop-* class: it colours the kicker and any .cc-mark/.cc-hl
 * in the title, so sections can rotate yellow, blue and pink.
 */
export function SectionHeading({
  kicker,
  title,
  children,
  id,
  align = "left",
  tone,
  className,
}: {
  kicker?: string;
  tone?: "cc-pop-yellow" | "cc-pop-blue" | "cc-pop-pink";
  title: ReactNode;
  children?: ReactNode;
  id?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex max-w-3xl flex-col gap-4",
        align === "center" && "mx-auto items-center text-center",
        tone,
        className,
      )}
    >
      {kicker ? <p className="cc-kicker">{`// ${kicker}`}</p> : null}
      <h2 id={id} className="cc-h2 text-fg">
        {title}
      </h2>
      {children ? (
        <div className="text-muted max-w-2xl text-lg leading-relaxed text-pretty">{children}</div>
      ) : null}
    </div>
  );
}
