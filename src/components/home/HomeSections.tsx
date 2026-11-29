import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Icon, type IconName } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { REVIEW_LABEL } from "@/lib/packs";
import { scriptSnippet } from "@/lib/snippets";
import { NEW_PACK_URL, WIDGET_SRC, docsUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export function Section({
  id,
  labelledBy,
  children,
  className,
}: {
  id?: string;
  labelledBy: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn("mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28", className)}
    >
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------

/** One scrolling row: names with round separators, doubled for a seamless loop. */
function MarqueeTrack({ names }: { names: string[] }) {
  const row = [...names, ...names];
  return (
    <div className="cc-marquee-track">
      {row.flatMap((t, i) => [
        <span key={`n${i}`}>{t}</span>,
        <span key={`d${i}`} className="cc-marquee-dot" />,
      ])}
    </div>
  );
}

/**
 * Two crossing tilted strips of specialty names, yellow over blue
 * (decorative; the grid below is the real list).
 */
export function Marquee({ names }: { names: string[] }) {
  const back = [...names].reverse();
  return (
    <div className="cc-marquee-wrap overflow-hidden py-10" aria-hidden>
      <div className="cc-marquee cc-marquee--back">
        <MarqueeTrack names={back} />
      </div>
      <div className="cc-marquee">
        <MarqueeTrack names={names} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

/** Yellow, blue, pink: one colour per step (fills carry ink text). */
const STEP_POP = ["cc-pop-yellow", "cc-pop-blue", "cc-pop-pink"] as const;

const STEPS: Array<{ title: string; body: string; art: ReactNode }> = [
  {
    title: "Pick your specialty bots",
    body: "Choose one bot, a few, or all of them. The general bot asks a few questions first and sends people to the right specialty.",
    art: (
      <div className="flex max-w-[15rem] flex-wrap justify-center gap-2">
        {["Skin", "Heart", "Knee", "Sleep", "Eyes", "Kids"].map((l, i) => (
          <span
            key={l}
            className={cn(
              "rounded-full border-2 px-3 py-1 text-xs font-bold",
              i === 1 ? "border-fg cc-pop-fill" : "border-line-strong text-fg",
            )}
          >
            {l}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "(Optional) Connect your own AI key",
    body: "Skip this and the bot still works fully. Want friendlier wording and translations? Put your own key on your own free relay. It never goes in the browser.",
    art: (
      <span className="cc-pop-fill grid h-20 w-20 place-items-center rounded-full">
        <Icon name="KeyRound" size={34} strokeWidth={2} />
      </span>
    ),
  },
  {
    title: "Paste one line on your site",
    body: "Copy one script tag into WordPress, Wix, Squarespace, Webflow, Shopify or plain HTML. That's it: the bot is live.",
    art: <code className="cc-pop-fg font-mono text-5xl font-semibold">&lt;/&gt;</code>,
  },
];

export function HowItWorks() {
  return (
    <Section id="how" labelledBy="how-title">
      <SectionHeading
        kicker="how it works"
        id="how-title"
        title={
          <>
            Three steps. <span className="text-muted">No account.</span>
          </>
        }
      >
        Set it up in the free setup wizard. Nothing you enter there is saved or sent.
      </SectionHeading>
      <ol className="mt-12 grid gap-5 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            className={cn("cc-card cc-lift relative flex flex-col p-6", STEP_POP[i])}
          >
            {/* Pop classes repeat inside .dark so the text colour resolves to dark tokens. */}
            <div
              className={cn(
                "dark bg-bg border-line relative grid h-40 place-items-center rounded-2xl border border-dashed",
                STEP_POP[i],
              )}
            >
              <span
                className="cc-pop-fill absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full font-mono text-xs font-bold"
                aria-hidden
              >
                0{i + 1}
              </span>
              <span aria-hidden>{step.art}</span>
            </div>
            <h3 className="text-fg mt-6 text-2xl leading-tight font-bold tracking-tight">
              <span className="sr-only">Step {i + 1}: </span>
              {step.title}
            </h3>
            <p className="text-muted mt-2 leading-relaxed">{step.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <ButtonLink href="/studio">
          Start the 3-step setup <span aria-hidden>→</span>
        </ButtonLink>
        <span className="text-muted font-mono text-[13px]">Free · about 5 minutes</span>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------

/** Always-ink band: the one-line embed, with a real generated snippet. */
export function EmbedBand() {
  const snippet = scriptSnippet(
    { packs: "all", clinicName: "Riverside Family Clinic", clinicPhone: "+1 555 010 2030" },
    WIDGET_SRC,
  );
  const ways: Array<[string, string, string]> = [
    ["Chat bubble", "A button in the corner of every page that opens the bot.", "border-accent"],
    ["Inline on a page", "Put the bot right inside your “New patients” page.", "border-blue"],
    ["Your clinic's look", "Your name, colour, phone number and booking link.", "border-pink"],
  ];
  return (
    <section aria-labelledby="embed-title" className="dark bg-bg text-fg border-line border-y-2">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[0.9fr_1.1fr] [&>*]:min-w-0">
        <div className="flex flex-col gap-5">
          <p className="cc-kicker cc-pop-pink">{"// one line of code"}</p>
          <h2 id="embed-title" className="cc-h2">
            Paste it. <span className="cc-hl cc-pop-blue">It&apos;s live.</span>
          </h2>
          <p className="text-muted max-w-lg text-lg leading-relaxed">
            Works on any website that can hold a script tag. The bot sits in its own sealed box, so
            your site&apos;s styles and the bot never clash.
          </p>
          <ul className="mt-2 grid gap-4">
            {ways.map(([title, body, border]) => (
              <li key={title} className={cn("border-l-4 pl-4", border)}>
                <p className="font-bold">{title}</p>
                <p className="text-muted">{body}</p>
              </li>
            ))}
          </ul>
          <div className="pt-3">
            <ButtonLink href="/studio">
              Get your code <span aria-hidden>→</span>
            </ButtonLink>
          </div>
        </div>
        <div className="cc-pop-blue min-w-0">
          <CodeBlock code={snippet} title="your-clinic-site.html · before </body>" />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

const PRIVACY: Array<{ icon: IconName; title: string; body: string; pop: string }> = [
  {
    pop: "cc-pop-yellow",
    icon: "EyeOff",
    title: "No identifiers asked",
    body: "No name, email, phone, birth date, address or ZIP, and no text boxes to type them into. People only tap answers. Age is grouped at 90+.",
  },
  {
    pop: "cc-pop-blue",
    icon: "Database",
    title: "Nothing stored",
    body: "Answers live in the open browser tab and vanish when it closes. No cookies, no database, no analytics on answers, nothing shared with your page.",
  },
  {
    pop: "cc-pop-pink",
    icon: "Server",
    title: "IP hidden by your relay",
    body: "AI is optional. If you turn it on, the bot talks only to your clinic's own relay, which hides the patient's IP from the AI provider and keeps no logs.",
  },
];

/** One hop of the data path. `pop` fills it (ink text); without it, a plain box. */
function FlowBox({ title, body, pop }: { title: string; body: string; pop?: string }) {
  return (
    <div
      className={cn(
        "flex-1 rounded-2xl border-2 p-4",
        pop ? cn("border-fg cc-pop-fill", pop) : "border-line-strong bg-surface",
      )}
    >
      <p className="font-bold">{title}</p>
      <p className={cn("text-sm", pop ? "text-[#0a0a0a]" : "text-muted")}>{body}</p>
    </div>
  );
}

function FlowArrow({ label }: { label: string }) {
  return (
    <div className="text-muted flex shrink-0 flex-col items-center justify-center gap-1 px-2 py-2 text-center font-mono text-[11px] md:w-32">
      <span aria-hidden className="text-fg text-xl leading-none">
        <span className="md:hidden">↓</span>
        <span className="hidden md:inline">→</span>
      </span>
      {label}
    </div>
  );
}

export function Privacy() {
  return (
    <Section id="privacy" labelledBy="privacy-title">
      <SectionHeading
        kicker="privacy"
        tone="cc-pop-pink"
        id="privacy-title"
        title={
          <>
            Designed to collect <span className="cc-hl cc-pop-pink">no personal identifiers.</span>
          </>
        }
      >
        There is no SignpostCare server and no account. Close the tab and the answers are gone.
      </SectionHeading>
      <ul className="mt-12 grid gap-5 md:grid-cols-3">
        {PRIVACY.map((p) => (
          <li key={p.title} className={cn("cc-card p-6", p.pop)}>
            <span className="cc-tile h-11 w-11">
              <Icon name={p.icon} size={20} strokeWidth={2} />
            </span>
            <h3 className="text-fg mt-5 text-xl font-bold tracking-tight">{p.title}</h3>
            <p className="text-muted mt-2 leading-relaxed">{p.body}</p>
          </li>
        ))}
      </ul>

      <figure className="cc-card mt-6 p-5 sm:p-6">
        <figcaption className="cc-kicker mb-4">{"// where the data goes"}</figcaption>
        <div className="flex flex-col md:flex-row md:items-stretch">
          <FlowBox
            pop="cc-pop-yellow"
            title="Patient's browser"
            body="Taps answers. Red flags, specialty and urgency are worked out right here."
          />
          <FlowArrow label="Only if you turn AI on · no identifiers" />
          <FlowBox
            pop="cc-pop-blue"
            title="Your relay"
            body="Holds your key. Hides the IP. Keeps no logs."
          />
          <FlowArrow label="Typed task · no IP" />
          <FlowBox title="AI provider" body="Rewords text only. Never decides urgency." />
        </div>
        <p className="text-muted border-line mt-5 border-t pt-4 text-sm">
          <strong className="text-fg">No relay?</strong> Everything still works, fully in the
          browser. That&apos;s the default.
        </p>
      </figure>
    </Section>
  );
}

// ---------------------------------------------------------------------------

export function Safety({ totals }: { totals: { packs: number; redFlags: number } }) {
  const flagLine =
    totals.redFlags > 0 ? ` ${totals.redFlags} red-flag rules across ${totals.packs} bots.` : "";
  // Tints rotate blue, pink, yellow (never red: that stays reserved for emergencies).
  const cards: Array<{ icon: IconName; title: string; body: string; tint: string }> = [
    {
      tint: "bg-blue-soft",
      icon: "Siren",
      title: "Red flags first",
      body: `After every answer, plain written rules check for emergencies before anything else.${flagLine}`,
    },
    {
      tint: "bg-pink-soft",
      icon: "FlaskConical",
      title: "Tested with TriageBench",
      body: "Written patient stories run against every bot on every change. If any emergency is under-called, the build fails.",
    },
    {
      tint: "bg-accent-soft",
      icon: "BadgeCheck",
      title: `“${REVIEW_LABEL.released}”, and yours to review`,
      body: "Every bundled bot is complete and built from published guidelines, listed on its page. Review the questions before you go live.",
    },
  ];
  return (
    <Section id="safety" labelledBy="safety-title">
      <SectionHeading
        kicker="clinical safety"
        tone="cc-pop-blue"
        id="safety-title"
        title={
          <>
            Navigation, <span className="text-muted">not diagnosis.</span>
          </>
        }
      >
        The bot says which kind of clinician to see and how soon. It never names a condition and
        never suggests treatment or doses.
      </SectionHeading>
      <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <article className="border-fg bg-accent text-accent-fg shadow-card flex flex-col gap-4 rounded-[1.25rem] border-2 p-6 sm:p-8">
          <span className="bg-accent-fg grid h-11 w-11 place-items-center rounded-xl text-[#faf7ef]">
            <Icon name="Siren" size={20} strokeWidth={2} />
          </span>
          <h3 className="text-3xl leading-tight font-bold tracking-tight">Emergency = hard stop</h3>
          <p className="text-accent-fg leading-relaxed">
            If an answer matches an emergency, the bot stops and shows 911, 988 or the ER. No AI
            output and no button can dismiss it or let the person carry on.
          </p>
          <div
            className="dark bg-bg text-fg mt-auto rounded-xl p-4 font-mono text-sm leading-relaxed"
            aria-hidden
          >
            <p className="text-emergency font-semibold">● Call 911 now.</p>
            <p className="text-muted">This can&apos;t wait.</p>
          </div>
        </article>
        <div className="grid gap-5">
          {cards.map((c) => (
            <article key={c.title} className="cc-card flex gap-4 p-6">
              <span
                className={cn(
                  "text-fg border-fg grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2",
                  c.tint,
                )}
              >
                <Icon name={c.icon} size={20} strokeWidth={2} />
              </span>
              <div>
                <h3 className="text-fg text-xl font-bold tracking-tight">{c.title}</h3>
                <p className="text-muted mt-1.5 leading-relaxed">{c.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <Link href="/safety" className="cc-link mt-8 inline-flex min-h-11 items-center gap-1.5">
        Read the full safety and privacy model <span aria-hidden>→</span>
      </Link>
    </Section>
  );
}

// ---------------------------------------------------------------------------

const FAQ: Array<{ q: string; a: ReactNode }> = [
  {
    q: "What does it actually do?",
    a: "It asks short multiple-choice questions, then tells the person which kind of clinician to see (for example dermatology or urgent care) and how soon (now, today, within days, or routine). It never says what condition someone has and never suggests treatment or doses.",
  },
  {
    q: "Is it really free?",
    a: "Yes. It is open source under the MIT license, with no account and no fees. If you turn on AI, you pay your own AI provider directly for what you use.",
  },
  {
    q: "Do I need an AI key?",
    a: "No. Red flags, routing, the result and the clinician summary all work without AI. A key is only for optional friendlier wording and translations, and it lives on your own relay, never in the web page.",
  },
  {
    q: "Is it ready to use?",
    a: (
      <>
        Every bundled bot is marked “{REVIEW_LABEL["clinician-reviewed"]}” by Dr. Nilesh Panchal
        (MBBS, MPH, DrPH): complete, built from the published guidelines listed on its page, and
        tested against TriageBench. Your clinic still reviews the questions before going live, and
        any change to a bot bumps its version and needs a new sign-off.
      </>
    ),
  },
  {
    q: "What does it collect from patients?",
    a: "Only taps. Some bots ask age (90+ is grouped), sex at birth, height or weight. There are no text boxes, so there is nowhere to type a name, email or phone number. Answers stay in memory in the tab and disappear when it closes.",
  },
  {
    q: "Can my website analytics see the answers?",
    a: "The bot never sends answers to your page: no events, no data layer, no messages. It runs in a sealed box (Shadow DOM). We still ask clinics not to run ad or tracking pixels on pages that show the bot.",
  },
  {
    q: "My specialty or language is missing. Can I help?",
    a: (
      <>
        Please do. Bots are plain data that clinicians can read.{" "}
        <a href={NEW_PACK_URL} target="_blank" rel="noreferrer" className="cc-link">
          Propose a pack
        </a>{" "}
        or read the{" "}
        <a href={docsUrl("docs/packs.md")} target="_blank" rel="noreferrer" className="cc-link">
          pack format
        </a>
        . New community packs start as drafts.
      </>
    ),
  },
];

export function Faq() {
  return (
    <Section id="faq" labelledBy="faq-title">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <SectionHeading
          kicker="faq"
          tone="cc-pop-pink"
          id="faq-title"
          title={
            <>
              Questions <mark className="cc-mark cc-pop-blue">clinics</mark> ask.
            </>
          }
        />
        <div className="border-line border-t">
          {FAQ.map((item) => (
            <details key={item.q} className="cc-faq border-line border-b">
              <summary className="text-fg flex min-h-11 cursor-pointer items-center justify-between gap-4 py-5 text-lg font-bold sm:text-xl">
                {item.q}
              </summary>
              <div className="text-muted max-w-2xl pb-6 leading-relaxed">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------

/**
 * Pink closing band (the footer's top margin is pulled under it). Ink text on
 * the pink fill; the yellow marker keeps the brand colour on the CTA.
 */
export function FinalCta() {
  return (
    <section
      aria-labelledby="cta-title"
      className="bg-pink -mb-24 border-y-2 border-[#0a0a0a] text-[#0a0a0a]"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-8 px-4 py-20 sm:px-6 sm:py-24">
        <h2 id="cta-title" className="cc-h2 max-w-4xl">
          Help patients reach the right care,{" "}
          <mark className="cc-mark cc-pop-yellow shadow-[0.06em_0.06em_0_#0a0a0a]">sooner.</mark>
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href="/studio" variant="ink" size="lg">
            Add it to my site, free <span aria-hidden>→</span>
          </ButtonLink>
          <ButtonLink href="/bots" variant="outline-ink" size="lg">
            Browse all bots
          </ButtonLink>
        </div>
        <p className="font-mono text-[13px]">No account · No fees · Works without AI</p>
      </div>
    </section>
  );
}
