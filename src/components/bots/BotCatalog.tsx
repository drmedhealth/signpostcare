"use client";

import { useDeferredValue, useId, useMemo, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  AUDIENCE_LABEL,
  REVIEW_LABEL,
  reviewStatuses,
  type Audience,
  type PackSummary,
  type ReviewStatus,
} from "@/lib/packs";
import { NEW_PACK_URL } from "@/lib/site";
import { cn, plural } from "@/lib/utils";
import { PackCard } from "./PackCard";

type Filter<T extends string> = T | "all";

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-11 shrink-0 rounded-full border-2 px-4 text-sm font-bold whitespace-nowrap transition-colors",
        pressed
          ? "border-fg bg-fg text-bg"
          : "border-line-strong bg-surface text-muted hover:text-fg hover:border-fg",
      )}
    >
      {children}
    </button>
  );
}

/** Searchable gallery of every bundled pack. All filtering is in memory. */
export function BotCatalog({ packs }: { packs: PackSummary[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [audience, setAudience] = useState<Filter<Audience>>("all");
  const [review, setReview] = useState<Filter<ReviewStatus>>("all");
  const searchId = useId();

  const audiences = useMemo(() => [...new Set(packs.map((p) => p.audience))], [packs]);
  // A status filter only helps when packs differ (today every bundled pack is "released").
  const statuses = useMemo(() => reviewStatuses(packs), [packs]);

  const results = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    return packs.filter(
      (p) =>
        (audience === "all" || p.audience === audience) &&
        (review === "all" || p.reviewStatus === review) &&
        (!q ||
          [p.title, p.tagline, p.specialtyName, p.id].some((s) => s.toLowerCase().includes(q))),
    );
  }, [packs, deferred, audience, review]);

  const reset = () => {
    setQuery("");
    setAudience("all");
    setReview("all");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="relative max-w-2xl">
          <label htmlFor={searchId} className="sr-only">
            Search bots
          </label>
          <Icon
            name="Search"
            size={19}
            strokeWidth={2.2}
            className="text-muted pointer-events-none absolute top-1/2 left-5 -translate-y-1/2"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: skin, knee, sleep, child…"
            autoComplete="off"
            className="border-line-strong bg-surface text-fg placeholder:text-muted focus:border-fg focus:shadow-glow h-14 w-full rounded-full border-2 pr-5 pl-13 text-base transition-shadow outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <div role="group" aria-label="Filter by audience" className="flex flex-wrap gap-2">
            <Chip pressed={audience === "all"} onClick={() => setAudience("all")}>
              All bots
            </Chip>
            {audiences.map((a) => (
              <Chip key={a} pressed={audience === a} onClick={() => setAudience(a)}>
                {AUDIENCE_LABEL[a]}
              </Chip>
            ))}
          </div>
          {statuses.length > 1 ? (
            <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
              <Chip pressed={review === "all"} onClick={() => setReview("all")}>
                Any status
              </Chip>
              {statuses.map((s) => (
                <Chip key={s} pressed={review === s} onClick={() => setReview(s)}>
                  {REVIEW_LABEL[s]}
                </Chip>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <p className="text-muted font-mono text-[13px]" role="status" aria-live="polite">
        {packs.length === 0
          ? "Bots are being prepared."
          : `Showing ${plural(results.length, "bot")} of ${packs.length}`}
      </p>

      {results.length > 0 ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Bots">
          {results.map((pack, i) => (
            <li key={pack.id}>
              <PackCard pack={pack} index={i} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="cc-card flex flex-col items-center gap-4 px-6 py-14 text-center">
          <span className="cc-tile h-12 w-12">
            <Icon name="Compass" size={22} />
          </span>
          <p className="text-fg text-lg font-bold">No bot matches that yet.</p>
          <p className="text-muted max-w-md">
            Try the general bot, which asks a few questions and routes to the right specialty, or
            help add a pack for your specialty.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {packs.length > 0 ? (
              <button
                type="button"
                onClick={reset}
                className="border-line-strong text-fg hover:border-fg min-h-11 rounded-full border-2 px-5 text-sm font-bold"
              >
                Clear search
              </button>
            ) : null}
            <a
              href={NEW_PACK_URL}
              target="_blank"
              rel="noreferrer"
              className="cc-link inline-flex min-h-11 items-center gap-1.5 px-2 text-sm"
            >
              Propose a pack <Icon name="ExternalLink" size={14} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
