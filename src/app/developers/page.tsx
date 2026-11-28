import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, PageShell, Prose } from "@/components/layout/PageShell";
import { ButtonLink } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { GitHubIcon, Icon, type IconName } from "@/components/ui/Icon";
import { REVIEW_LABEL } from "@/lib/packs";
import { NEW_PACK_URL, REPO_URL, docsUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Developers",
  description:
    "SignpostCare architecture, the pack format, contributing a specialty pack, deploying the no-log relay and self-hosting the static portal.",
  alternates: { canonical: "/developers" },
};

const LAYERS: Array<{ icon: IconName; path: string; title: string; body: string }> = [
  {
    icon: "FileCode2",
    path: "src/core/schema.ts",
    title: "Pack format",
    body: "A zod schema for questions, red flags, outcomes and routing. Plain data that clinicians can review.",
  },
  {
    icon: "Cpu",
    path: "src/core/engine",
    title: "Deterministic engine",
    body: "Pure, synchronous functions: same answers, same result. No I/O, timers or storage.",
  },
  {
    icon: "FlaskConical",
    path: "src/core/bench",
    title: "TriageBench",
    body: "Clinical vignettes that fail CI if any emergency is under-triaged.",
  },
  {
    icon: "MessageCircle",
    path: "src/bot",
    title: "<CareBot />",
    body: "The accessible bot UI, shared by this portal and the embeddable widget.",
  },
  {
    icon: "Puzzle",
    path: "widget/",
    title: "Embed widget",
    body: "A Vite build of the <signpost-care> custom element in Shadow DOM, loaded by one script tag.",
  },
  {
    icon: "Server",
    path: "relay/",
    title: "Relay",
    body: "A stateless relay (Cloudflare Worker, Render or Docker) that holds the clinic's own key, owns the prompts and keeps no logs.",
  },
];

const PACK_EXAMPLE = `{
  "schema": 1,
  "id": "sleep",
  "version": "0.1.0",
  "title": "Sleep",
  "specialty": "sleep-medicine",
  "audience": "adult",
  "demographics": ["age"],
  "review": { "status": "draft", "reviewers": [], "sources": [{ "title": "…" }] },
  "questions": [
    {
      "id": "main-concern",
      "prompt": "What bothers you most about your sleep?",
      "kind": "single",
      "options": [
        { "id": "snoring", "label": "Loud snoring or pauses in breathing", "score": { "sleep-clinic": 3 } },
        { "id": "insomnia", "label": "Trouble falling or staying asleep", "score": { "primary": 2 } }
      ]
    }
  ],
  "redFlags": [ … ],
  "outcomes": [ … ],
  "routing": [ … ],
  "fallbackOutcome": "primary"
}`;

export default function DevelopersPage() {
  return (
    <PageShell>
      <PageHero
        kicker="developers"
        title={
          <>
            Plain data, pure functions, <mark className="cc-mark">no backend.</mark>
          </>
        }
        actions={
          <>
            <ButtonLink href={REPO_URL} external>
              <GitHubIcon size={17} /> View on GitHub
            </ButtonLink>
            <ButtonLink href={docsUrl("docs/packs.md")} external variant="secondary">
              Pack authoring guide
            </ButtonLink>
          </>
        }
      >
        SignpostCare is a static Next.js portal, a framework-free embed and an optional relay. Every
        clinical decision lives in versioned JSON packs and a deterministic engine you can test.
      </PageHero>

      <section aria-labelledby="arch-title" className="pb-16">
        <h2 id="arch-title" className="text-fg mb-8 text-3xl font-bold tracking-tight sm:text-4xl">
          Architecture
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LAYERS.map((l) => (
            <li key={l.path} className="cc-card flex flex-col gap-3 p-5">
              <div className="flex items-center gap-3">
                <span className="bg-surface-2 text-fg grid h-11 w-11 shrink-0 place-items-center rounded-xl">
                  <Icon name={l.icon} size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-fg text-lg font-bold">{l.title}</h3>
                  <p className="text-muted truncate font-mono text-xs">{l.path}</p>
                </div>
              </div>
              <p className="text-muted leading-relaxed">{l.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-12 pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Prose>
          <h2 id="packs" style={{ marginTop: 0 }}>
            The pack format
          </h2>
          <p>
            A pack is one specialty bot: ordered multiple-choice questions, red-flag rules,
            navigation outcomes (a specialty and an urgency, never a diagnosis) and routing rules.
            Questions can be shown conditionally with a tiny JSON logic (<code>showIf</code>), and
            options add points to outcomes.
          </p>
          <p>
            The full reference with a worked example is in{" "}
            <a href={docsUrl("docs/packs.md")} target="_blank" rel="noreferrer">
              docs/packs.md
            </a>
            . The schema itself is <code>src/core/schema.ts</code>.
          </p>

          <h2 id="contribute">Contribute a pack</h2>
          <ol>
            <li>
              <a href={NEW_PACK_URL} target="_blank" rel="noreferrer">
                Open a “New specialty pack” issue
              </a>{" "}
              with the scope and the published guidelines you will use.
            </li>
            <li>
              Add <code>src/core/packs/&lt;id&gt;.ts</code> exporting a typed <code>Pack</code>,
              register it in <code>src/core/packs/index.ts</code>, and start it as{" "}
              <code>review.status: &quot;draft&quot;</code>.
            </li>
            <li>
              Add TriageBench vignettes for every emergency and urgent red flag, then run{" "}
              <code>npm test</code>.
            </li>
            <li>
              When it is complete, guideline-sourced and passing TriageBench, maintainers mark it{" "}
              <code>released</code> (“{REVIEW_LABEL.released}”).
            </li>
            <li>
              It is marked <code>clinician-reviewed</code> only when a named, credentialed clinician
              signs off on that exact version.
            </li>
          </ol>

          <h2 id="relay">Deploy the relay (Bring Your Own Key)</h2>
          <p>
            The relay is optional. It adds translations, friendlier outcome explanations and a short
            clinician narrative, never decisions. It runs with the clinic&apos;s own key for
            Anthropic Claude, OpenAI or any OpenAI-compatible provider, on Cloudflare Workers,
            Render or Docker. Set <code>API_KEY</code> as a secret and <code>ALLOWED_ORIGINS</code>{" "}
            to your site, then paste the relay URL into the <Link href="/studio">setup wizard</Link>{" "}
            (step 3 shows the exact commands). It keeps no logs and never forwards IP addresses.
            Details are in{" "}
            <a href={docsUrl("relay/README.md")} target="_blank" rel="noreferrer">
              relay/README.md
            </a>
            .
          </p>

          <h2 id="self-host">Self-hosting</h2>
          <p>
            The portal is a static export. Build it and serve <code>out/</code> from any static
            host. Keep the security headers from <code>render.yaml</code>, and make sure{" "}
            <code>/widget/*</code> is served with <code>Access-Control-Allow-Origin: *</code> and{" "}
            <code>Cross-Origin-Resource-Policy: cross-origin</code> so clinic sites can load it.
          </p>
        </Prose>

        <div className="flex min-w-0 flex-col gap-6">
          <CodeBlock code={PACK_EXAMPLE} language="json" title="Pack shape (excerpt, as JSON)" />
          <CodeBlock
            language="bash"
            title="Terminal"
            code={`git clone ${REPO_URL}.git
cd signpostcare
npm install
npm run dev          # portal at http://localhost:3000
npm test             # engine, packs and TriageBench
npm run build        # widget + static export to ./out`}
          />
        </div>
      </div>
    </PageShell>
  );
}
