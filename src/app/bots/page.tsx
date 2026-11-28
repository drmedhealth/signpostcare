import type { Metadata } from "next";
import { BotCatalog } from "@/components/bots/BotCatalog";
import { PageHero, PageShell } from "@/components/layout/PageShell";
import { allPackSummaries, packTotals } from "@/lib/packs";

export const metadata: Metadata = {
  title: "Bots",
  description:
    "Every SignpostCare care-navigation bot: anonymous, multiple-choice, red flags first. Try one or get the embed code for your clinic's website.",
  alternates: { canonical: "/bots" },
};

export default function BotsPage() {
  const packs = allPackSummaries();
  const totals = packTotals();
  return (
    <PageShell>
      <PageHero
        kicker="bot gallery"
        title={
          <>
            Pick a bot. <mark className="cc-mark">Try it.</mark> Add it to your site.
          </>
        }
      >
        {totals.packs > 0
          ? `${totals.packs} free bots covering ${totals.specialties} specialties. Each one asks a few multiple-choice questions, checks for emergencies first, and says where to go and how soon.`
          : "Each bot asks a few multiple-choice questions, checks for emergencies first, and says where to go and how soon."}
      </PageHero>
      <BotCatalog packs={packs} />
    </PageShell>
  );
}
