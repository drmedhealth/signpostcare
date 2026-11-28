import type { Metadata } from "next";
import CareBot from "@/bot/CareBot";
import { Hero } from "@/components/home/Hero";
import {
  EmbedBand,
  Faq,
  FinalCta,
  HowItWorks,
  Marquee,
  Privacy,
  Safety,
  Section,
} from "@/components/home/HomeSections";
import { SpecialtyGrid, type SpecialtyCardData } from "@/components/home/SpecialtyGrid";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ROUTER_PACK_ID } from "@/core/packs";
import { packTotals, specialtyBots } from "@/lib/packs";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  const totals = packTotals();
  // Only specialties that have a bot are shown; every card links to its bot.
  const cards: SpecialtyCardData[] = specialtyBots().map(({ specialty, pack }) => ({
    id: specialty.id,
    name: specialty.name,
    icon: specialty.icon,
    pack: { id: pack.id, title: pack.title, isRouter: pack.id === ROUTER_PACK_ID },
  }));

  return (
    <>
      <Hero
        specialtyCount={cards.length}
        demo={
          <CareBot
            config={{ packs: "all", layout: "inline" }}
            className="min-h-[600px] w-full overflow-hidden"
          />
        }
      />
      <Marquee names={cards.map((c) => c.name)} />
      <HowItWorks />

      <Section id="specialties" labelledBy="specialties-title">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            kicker="every specialty"
            tone="cc-pop-blue"
            id="specialties-title"
            title={
              <>
                {cards.length} specialties. <span className="text-muted">Each has a bot.</span>
              </>
            }
          >
            Tap one to try it. Not sure which? The general bot asks first and routes to the right
            one.
          </SectionHeading>
          <ButtonLink href="/bots" variant="secondary">
            See all bots <span aria-hidden>→</span>
          </ButtonLink>
        </div>
        <div className="mt-12">
          <SpecialtyGrid items={cards} />
        </div>
      </Section>

      <EmbedBand />
      <Privacy />
      <Safety totals={totals} />
      <Faq />
      <FinalCta />
    </>
  );
}
