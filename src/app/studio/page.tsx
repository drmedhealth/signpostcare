import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero, PageShell } from "@/components/layout/PageShell";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = {
  title: "For clinics: setup wizard",
  description:
    "Add SignpostCare to your clinic website in three steps: choose bots, set your clinic style, optionally connect your own AI key through a free relay, then copy one line of code.",
  alternates: { canonical: "/studio" },
};

export default function StudioPage() {
  return (
    <PageShell>
      <PageHero
        kicker="for clinics · setup wizard"
        title={
          <>
            Put a care guide on your site in <mark className="cc-mark">3 steps.</mark>
          </>
        }
      >
        Choose your bots, add your clinic name and colour, then copy one line of code. AI is
        optional. Free, no account, and nothing you enter here is saved or sent.
      </PageHero>
      {/* useSearchParams (?pack=) needs a Suspense boundary in a static export. */}
      <Suspense fallback={<div className="cc-card h-[600px] animate-pulse" />}>
        <Studio />
      </Suspense>
    </PageShell>
  );
}
