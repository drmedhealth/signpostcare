import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { AUDIENCE_LABEL, type PackSummary } from "@/lib/packs";
import { cn, plural } from "@/lib/utils";
import { StatusBadge } from "./StatusBadge";

/** Cards rotate yellow, blue, pink by position (icon tile and hover shadow). */
const POPS = ["cc-pop-yellow", "cc-pop-blue", "cc-pop-pink"] as const;

/** Gallery card: icon, name, one-liner, and the two things a clinic wants to do. */
export function PackCard({ pack, index = 0 }: { pack: PackSummary; index?: number }) {
  return (
    <article
      className={cn(
        "cc-card cc-lift flex h-full flex-col gap-4 p-5 sm:p-6",
        pack.isRouter ? "cc-pop-pink" : POPS[index % POPS.length],
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={
            pack.isRouter
              ? "cc-tile cc-pop-yellow h-12 w-12"
              : "cc-pop-tint text-fg grid h-12 w-12 shrink-0 place-items-center rounded-xl"
          }
        >
          <Icon name={pack.icon} size={24} strokeWidth={1.9} />
        </span>
        <StatusBadge status={pack.reviewStatus} version={pack.version} />
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 className="text-fg text-xl leading-tight font-bold tracking-tight">
          <Link href={`/bots/${pack.id}`} className="hover:underline">
            {pack.title}
          </Link>
          {pack.isRouter ? (
            <span className="text-accent-2 ml-2 font-mono text-xs font-semibold whitespace-nowrap">
              ← start here
            </span>
          ) : null}
        </h3>
        <p className="text-muted leading-relaxed">{pack.tagline}</p>
      </div>
      <p className="text-muted font-mono text-xs">
        {plural(pack.questionCount, "question")} · {plural(pack.redFlagCount, "red flag")} ·{" "}
        {AUDIENCE_LABEL[pack.audience]}
      </p>
      {pack.reviewStatus === "clinician-reviewed" && pack.reviewers.length > 0 ? (
        <p className="text-routine flex items-start gap-1.5 text-sm font-medium">
          <Icon name="BadgeCheck" size={16} className="mt-0.5 shrink-0" />
          Clinician reviewed by {pack.reviewers.join("; ")}
        </p>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <ButtonLink href={`/bots/${pack.id}`} size="sm" aria-label={`Try the ${pack.title} bot`}>
          Try it <span aria-hidden>→</span>
        </ButtonLink>
        <ButtonLink
          href={`/studio?pack=${encodeURIComponent(pack.id)}`}
          size="sm"
          variant="secondary"
          aria-label={`Get embed code for ${pack.title}`}
        >
          <Icon name="Code" size={16} /> Get embed code
        </ButtonLink>
      </div>
    </article>
  );
}
