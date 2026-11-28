import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";

// Each proof point's tick takes one of the three brand colours, in order.
const PROOF: Array<[string, string]> = [
  ["No sign-up, no account", "text-accent-2"],
  ["Nothing saved, no cookies", "text-blue-text"],
  ["Works without AI", "text-pink-text"],
];

/**
 * Landing hero: one plain sentence of what it is, who it is for and the two
 * obvious next steps, with the real bot framed on the right. Flat on purpose
 * (no 3D backdrop) so a clinic owner gets it in five seconds.
 */
export function Hero({ specialtyCount, demo }: { specialtyCount: number; demo: ReactNode }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-20 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-28"
    >
      <div className="flex min-w-0 flex-col gap-7">
        <p className="border-line-strong bg-surface text-muted inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-xs tracking-wider uppercase">
          <span className="flex -space-x-1" aria-hidden>
            <span className="bg-accent border-fg h-2.5 w-2.5 rounded-full border" />
            <span className="bg-blue border-fg h-2.5 w-2.5 rounded-full border" />
            <span className="bg-pink border-fg h-2.5 w-2.5 rounded-full border" />
          </span>
          Free · open source · {specialtyCount} specialties
        </p>
        <h1
          id="hero-title"
          className="text-fg text-[2.5rem] leading-[1] font-bold tracking-[-0.05em] text-balance sm:text-6xl lg:text-[4.1rem]"
        >
          Free intake &amp;{" "}
          <span className="cc-hl cc-pop-blue whitespace-nowrap">care-navigation</span> bots for{" "}
          <mark className="cc-mark">every specialty.</mark>
        </h1>
        <p className="text-muted max-w-xl text-lg leading-relaxed text-pretty sm:text-xl">
          Patients tap a few answers and learn <strong className="text-fg">where to go</strong> and{" "}
          <strong className="text-fg">how soon</strong>. Anonymous, nothing saved. Add it to your
          clinic site with one line.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/bots/general" size="lg">
            Try a bot <span aria-hidden>→</span>
          </ButtonLink>
          <ButtonLink href="/studio" size="lg" variant="secondary">
            Add to your website
          </ButtonLink>
        </div>
        <ul className="text-muted flex flex-wrap gap-x-6 gap-y-2 font-mono text-[13px]">
          {PROOF.map(([p, tick]) => (
            <li key={p} className="flex items-center gap-2">
              <span aria-hidden className={`${tick} font-bold`}>
                ✓
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <p className="flex items-center gap-3">
          <span className="bg-blue border-fg shadow-card inline-flex shrink-0 -rotate-2 items-center gap-2 rounded-full border-2 px-3 py-1 font-mono text-xs font-semibold tracking-wide whitespace-nowrap text-[#0a0a0a] uppercase">
            <span
              className="h-2 w-2 rounded-full border border-[#0a0a0a] bg-[#faf7ef]"
              aria-hidden
            />
            Live demo
          </span>
          <span className="text-muted text-sm">The real bot. Nothing you tap is saved.</span>
        </p>
        <div className="cc-frame cc-pop-pink overflow-hidden">{demo}</div>
        <p className="text-muted text-xs leading-relaxed">
          Demo only. If you have a real health concern, the bot still points you to the right care.
          If this may be an emergency, call 911.
        </p>
      </div>
    </section>
  );
}
