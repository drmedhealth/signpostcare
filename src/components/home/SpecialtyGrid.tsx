import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export interface SpecialtyCardData {
  id: string;
  name: string;
  icon: string;
  /** Bot that serves this specialty. Specialties without one are not listed. */
  pack: { id: string; title: string; isRouter: boolean };
}

/** Specialty cards cycle yellow, blue, pink (tile tint, hover shadow, "Try it"). */
const POPS = ["cc-pop-yellow", "cc-pop-blue", "cc-pop-pink"] as const;

/**
 * Every specialty with a bot, as big tap targets (InstantKnowledgeBot template
 * chips). The front-door router card is filled yellow: "Not sure? Start here".
 */
export function SpecialtyGrid({ items }: { items: SpecialtyCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
      {items.map(({ id, name, icon, pack }, i) => (
        <li key={id} className={cn(pack.isRouter && "col-span-2 sm:col-span-1")}>
          <Link
            href={`/bots/${pack.id}`}
            aria-label={pack.isRouter ? `${name}: not sure which? Start here` : `${name}: try it`}
            className={cn(
              "cc-card cc-lift group flex h-full min-h-[9.5rem] flex-col gap-3 p-4",
              pack.isRouter
                ? "border-fg bg-accent text-accent-fg cc-pop-pink"
                : POPS[i % POPS.length],
            )}
          >
            <span
              className={cn(
                "grid h-12 w-12 place-items-center rounded-xl",
                pack.isRouter ? "bg-accent-fg text-[#faf7ef]" : "cc-pop-tint text-fg",
              )}
            >
              <Icon name={icon} size={24} strokeWidth={1.9} />
            </span>
            <span className="text-[15px] leading-snug font-bold">{name}</span>
            <span
              aria-hidden
              className={cn(
                "mt-auto font-mono text-xs font-semibold transition-transform group-hover:translate-x-1",
                pack.isRouter ? "text-accent-fg" : "cc-pop-fg",
              )}
            >
              {pack.isRouter ? "Not sure? Start here →" : "Try it →"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
