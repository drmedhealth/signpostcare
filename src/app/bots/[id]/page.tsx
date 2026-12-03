import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import CareBot from "@/bot/CareBot";
import { StatusBadge } from "@/components/bots/StatusBadge";
import { PageShell } from "@/components/layout/PageShell";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Icon } from "@/components/ui/Icon";
import { PACKS, ROUTER_PACK_ID, getPack } from "@/core/packs";
import type { Pack } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { AUDIENCE_LABEL, DEMOGRAPHIC_LABEL, REVIEW_MEANING } from "@/lib/packs";
import { elementSnippet, scriptSnippet } from "@/lib/snippets";
import { WIDGET_SRC } from "@/lib/site";
import { plural } from "@/lib/utils";

// Only packs bundled at build time exist; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams(): Array<{ id: string }> {
  // A static export needs at least one param. Before any pack is registered the
  // router id is emitted and renders the 404 below, which keeps builds green.
  if (PACKS.length === 0) return [{ id: ROUTER_PACK_ID }];
  return PACKS.map((pack) => ({ id: pack.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const pack = getPack(id);
  if (!pack) return { title: "Bot not found", robots: { index: false } };
  return {
    title: `${pack.title} care-navigation bot`,
    description: `${pack.tagline} Anonymous, multiple-choice, red flags first. Care navigation, not a diagnosis.`,
    alternates: { canonical: `/bots/${pack.id}` },
  };
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-line flex flex-col gap-1 border-b py-3.5 last:border-b-0">
      <dt className="text-muted font-mono text-[11px] font-semibold tracking-wider uppercase">
        {label}
      </dt>
      <dd className="text-fg">{children}</dd>
    </div>
  );
}

function Facts({ pack }: { pack: Pack }) {
  const { review } = pack;
  const emergencies = pack.redFlags.filter((f) => f.level === "emergency").length;
  return (
    <aside aria-labelledby="facts-title" className="cc-card h-fit p-5 sm:p-6">
      <h2 id="facts-title" className="text-fg text-xl font-bold tracking-tight">
        About this bot
      </h2>
      <dl className="mt-2">
        <Fact label="Status">
          <div className="flex flex-col gap-2">
            <StatusBadge status={review.status} version={pack.version} className="w-fit" />
            <p className="text-muted text-sm leading-relaxed">{REVIEW_MEANING[review.status]}</p>
            {review.status === "clinician-reviewed" && review.reviewers.length > 0 ? (
              <p className="text-sm">
                Clinician reviewed by{" "}
                {review.reviewers.map((r) => `${r.name}, ${r.credentials}`).join("; ")}
                {review.reviewedOn ? ` on ${review.reviewedOn}` : null}.
              </p>
            ) : null}
          </div>
        </Fact>
        <Fact label="Questions">
          {pack.questions.length}{" "}
          <span className="text-muted text-sm">(some only appear when relevant)</span>
        </Fact>
        <Fact label="Red flags">
          {plural(pack.redFlags.length, "rule")}
          {emergencies > 0 ? (
            <span className="text-muted text-sm"> · {emergencies} emergency hard stops</span>
          ) : null}
        </Fact>
        <Fact label="Asks about">
          {pack.demographics.length > 0
            ? pack.demographics.map((d) => DEMOGRAPHIC_LABEL[d]).join(", ")
            : "No demographics"}
          <span className="text-muted block text-sm">No names, contact details or free text.</span>
        </Fact>
        <Fact label="For">{AUDIENCE_LABEL[pack.audience]}</Fact>
      </dl>
      <p className="border-fg bg-surface-2 text-fg my-2 rounded-xl border-l-4 p-3 text-sm leading-relaxed">
        Content follows the published guidelines listed below. Review the questions before going
        live on your site.
      </p>
      <dl>
        <Fact label="Sources">
          <ul className="flex flex-col gap-1.5 text-sm">
            {review.sources.map((s) => (
              <li key={s.title}>
                {s.url ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="cc-link inline-flex items-start gap-1 font-medium"
                  >
                    {s.title}
                    <Icon name="ExternalLink" size={12} className="mt-1 shrink-0" />
                  </a>
                ) : (
                  s.title
                )}
              </li>
            ))}
          </ul>
        </Fact>
      </dl>
    </aside>
  );
}

export default async function BotPage({ params }: Props) {
  const { id } = await params;
  const pack = getPack(id);
  if (!pack) notFound();

  const specialty = SPECIALTIES[pack.specialty];
  const embedConfig = { packs: [pack.id], startPack: pack.id };
  const studioHref = `/studio?pack=${encodeURIComponent(pack.id)}`;

  return (
    <PageShell>
      <nav aria-label="Breadcrumb" className="pt-8 font-mono text-sm">
        <ol className="text-muted flex flex-wrap items-center gap-2">
          <li>
            <Link href="/bots" className="hover:text-fg inline-flex min-h-11 items-center">
              Bots
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-fg">
            {pack.title}
          </li>
        </ol>
      </nav>
      <header className="flex flex-col gap-5 pt-4 pb-10 sm:flex-row sm:items-center sm:gap-6">
        <span className="cc-tile cc-pop-blue h-16 w-16 rounded-2xl">
          <Icon name={pack.icon} size={30} strokeWidth={1.9} />
        </span>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{specialty.name}</Badge>
            <StatusBadge status={pack.review.status} version={pack.version} />
          </div>
          <h1 className="cc-h1 text-fg">{pack.title}</h1>
          <p className="text-muted max-w-2xl text-lg text-pretty sm:text-xl">{pack.tagline}</p>
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* A chat-sized frame (like the embedded widget), not a full-width page. */}
        <section
          aria-label={`${pack.title} bot`}
          className="mx-auto flex w-full max-w-[400px] min-w-0 flex-col gap-3"
        >
          {/* A definite height: the thread scrolls inside, the page never reflows as it grows. */}
          <div className="cc-frame cc-pop-pink h-[min(640px,calc(100dvh-2rem))] min-h-[564px] overflow-hidden">
            <CareBot
              config={{ packs: [pack.id], startPack: pack.id, layout: "inline" }}
              className="w-full overflow-hidden"
            />
          </div>
          <p className="text-muted pt-2 text-sm">
            Runs entirely in your browser. Nothing you tap is sent or saved. Care navigation only,
            not a diagnosis. If this may be an emergency, call 911.
          </p>
        </section>
        <Facts pack={pack} />
      </div>

      <section aria-labelledby="embed-title" className="py-20">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-4">
            <p className="cc-kicker cc-pop-pink">{"// for clinics"}</p>
            <h2 id="embed-title" className="cc-h2 text-fg">
              Add this bot to your site
            </h2>
            <p className="text-muted text-lg leading-relaxed">
              Paste this just before <code className="font-mono text-base">&lt;/body&gt;</code>. It
              opens straight into {pack.title}. Use the setup wizard to add your clinic name,
              colour, phone and booking link.
            </p>
            <ButtonLink href={studioHref} className="w-fit">
              Customise in the setup wizard <span aria-hidden>→</span>
            </ButtonLink>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <CodeBlock
              code={scriptSnippet(embedConfig, WIDGET_SRC)}
              title="Chat bubble · script tag"
            />
            <CodeBlock
              code={elementSnippet({ ...embedConfig, layout: "inline" }, WIDGET_SRC)}
              title="Inline · place where the bot should appear"
              shadow={false}
            />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
