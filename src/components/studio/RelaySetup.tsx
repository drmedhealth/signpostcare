"use client";

import { useId, useState, type ChangeEvent, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { Tabs } from "@/components/ui/Tabs";
import {
  ORIGIN_PLACEHOLDER,
  RELAY_PROVIDERS,
  allowedOrigins,
  relayInstructions,
  type RelayProvider,
} from "@/lib/relaySetup";
import { RELAY_DEPLOY_URL, docsUrl } from "@/lib/site";
import { Field, inputClass } from "./Field";

function Part({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="flex gap-4">
      <span
        className="bg-fg text-bg grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-sm font-bold"
        aria-hidden
      >
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <h3 className="text-fg text-xl font-bold tracking-tight">
          <span className="sr-only">Part {n}: </span>
          {title}
        </h3>
        {children}
      </div>
    </section>
  );
}

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="text-muted flex flex-col gap-2 leading-relaxed">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2">
          <span className="text-fg font-mono text-sm font-bold">{i + 1}.</span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

const mono = "text-fg font-mono text-[0.9em]";

/**
 * Step 3 of the setup wizard: Bring Your Own Key, explained plainly. The key
 * is never typed into this page (AGENTS.md rule 3). The clinic deploys the
 * free relay with its own key as a server secret, then pastes only the relay
 * URL here.
 */
export function RelaySetup({
  relayUrl,
  onRelayUrl,
  relayError,
}: {
  relayUrl: string;
  onRelayUrl: (e: ChangeEvent<HTMLInputElement>) => void;
  relayError: string | null;
}) {
  const [provider, setProvider] = useState<RelayProvider>("anthropic");
  const [site, setSite] = useState("");
  const siteId = useId();
  const relayId = useId();
  const steps = relayInstructions(provider, allowedOrigins(site));
  const p = RELAY_PROVIDERS[provider];
  const healthUrl = relayUrl && !relayError ? `${relayUrl.replace(/\/+$/, "")}/v1/health` : null;

  return (
    <>
      <div className="dark bg-bg text-fg border-line flex flex-col gap-3 rounded-2xl border-2 p-5">
        <p className="flex items-center gap-2 text-lg font-bold">
          <Icon name="Check" size={20} strokeWidth={3} className="text-routine" />
          The bot already works fully without AI.
        </p>
        <p className="text-muted leading-relaxed">
          Questions, emergency checks, the specialty and the urgency never use AI, so you can skip
          this step. AI only adds three extras: translated questions, a friendlier explanation of
          the result, and a short summary note for your staff. It can never change the urgency or
          override an emergency.
        </p>
      </div>

      <div className="border-line-strong flex flex-col gap-3 rounded-2xl border-2 border-dashed p-5">
        <h3 className="text-fg flex items-center gap-2 text-lg font-bold">
          <Icon name="KeyRound" size={20} /> Why your key never goes in the browser
        </h3>
        <ul className="text-muted flex flex-col gap-2 leading-relaxed">
          <li className="flex gap-2">
            <span className="text-fg font-bold" aria-hidden>
              →
            </span>
            <span>
              <strong className="text-fg">It would be exposed.</strong> Anything in a web page can
              be copied by any visitor, who could then run up your AI bill.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-fg font-bold" aria-hidden>
              →
            </span>
            <span>
              <strong className="text-fg">
                The patient&apos;s IP address would reach the AI provider.
              </strong>{" "}
              Your relay talks to the provider for them, so the provider only ever sees the relay.
            </span>
          </li>
        </ul>
        <p className="text-muted text-sm">
          So you run a tiny free relay with your key stored as a secret. It keeps no logs and only
          answers your own website. This page never asks for your key.
        </p>
      </div>

      <Part n={1} title="Choose your AI provider">
        <Segmented<RelayProvider>
          label="AI provider"
          value={provider}
          onChange={setProvider}
          options={(Object.keys(RELAY_PROVIDERS) as RelayProvider[]).map((id) => ({
            value: id,
            label: RELAY_PROVIDERS[id].label,
          }))}
        />
        <p className="text-muted text-sm leading-relaxed">
          Create an API key at {p.keyFrom}. You will paste it into your own terminal or hosting
          dashboard, not here.
          {provider === "anthropic"
            ? ` The default model, ${p.model}, is fast and low-cost for these short rewrites.`
            : " Replace YOUR_MODEL_ID below with the model you want to use."}
          {provider === "other"
            ? " Works with Azure OpenAI, OpenRouter, or a self-hosted server (vLLM, Ollama, LM Studio) that supports JSON-schema responses: use its /v1 address as the base URL."
            : null}
        </p>
      </Part>

      <Part n={2} title="Your website address">
        <Field
          label="Website address"
          htmlFor={siteId}
          hint="Only pages on this address can use your relay (ALLOWED_ORIGINS). Separate several with commas."
        >
          <input
            id={siteId}
            type="url"
            inputMode="url"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            placeholder={ORIGIN_PLACEHOLDER}
            className={inputClass}
            autoComplete="url"
          />
        </Field>
      </Part>

      <Part n={3} title="Deploy your free relay">
        <p className="text-muted leading-relaxed">
          Pick where to host it. The commands already include your choices. Full details are in the{" "}
          <a href={docsUrl("relay/README.md")} target="_blank" rel="noreferrer" className="cc-link">
            relay guide
          </a>
          .
        </p>
        <Tabs
          label="Where to host the relay"
          items={[
            {
              id: "cloudflare",
              label: "Cloudflare (recommended)",
              content: (
                <div className="flex flex-col gap-4">
                  <p className="text-muted text-sm leading-relaxed">
                    Needs a free Cloudflare account and Node.js 22 or newer on your computer.
                  </p>
                  <CodeBlock
                    code={steps.clone}
                    language="bash"
                    title="1 · Get the relay"
                    shadow={false}
                  />
                  <CodeBlock
                    code={steps.wranglerVars}
                    language="toml"
                    title="2 · In relay/wrangler.toml, replace the [vars] block with"
                    shadow={false}
                  />
                  <CodeBlock
                    code={steps.cloudflareDeploy}
                    language="bash"
                    title="3 · Add your key as a secret, then deploy"
                    shadow={false}
                  />
                  <p className="text-muted text-sm leading-relaxed">
                    Wrangler prints your relay URL, like{" "}
                    <code className={mono}>https://signpostcare-relay.&lt;you&gt;.workers.dev</code>
                    . Prefer clicking? Use the{" "}
                    <a href={RELAY_DEPLOY_URL} target="_blank" rel="noreferrer" className="cc-link">
                      Deploy to Cloudflare
                    </a>{" "}
                    button, then set the same variables and the{" "}
                    <code className={mono}>API_KEY</code> secret in the Cloudflare dashboard.
                  </p>
                </div>
              ),
            },
            {
              id: "render",
              label: "Render",
              content: (
                <div className="flex flex-col gap-4">
                  <Steps
                    items={[
                      "Fork the SignpostCare repository on GitHub.",
                      <>
                        In Render, choose <strong className="text-fg">New › Blueprint</strong>, pick
                        your fork and set the Blueprint path to{" "}
                        <code className={mono}>relay/render.yaml</code>.
                      </>,
                      <>
                        When asked, enter <code className={mono}>API_KEY</code> (your key) and{" "}
                        <code className={mono}>ALLOWED_ORIGINS</code>.
                        {provider !== "anthropic"
                          ? " Then, in the service's Environment settings, set PROVIDER and MODEL and add OPENAI_BASE_URL as below."
                          : null}
                      </>,
                      <>
                        Your relay URL is the service URL, like{" "}
                        <code className={mono}>https://signpostcare-relay.onrender.com</code>.
                      </>,
                    ]}
                  />
                  <CodeBlock
                    code={steps.renderEnv}
                    language="text"
                    title="Environment variables"
                    shadow={false}
                  />
                  <p className="text-muted text-sm">
                    Free Render instances sleep when idle, so the first AI reply after a pause may
                    be skipped. The bot simply keeps its standard wording.
                  </p>
                </div>
              ),
            },
            {
              id: "docker",
              label: "Docker",
              content: (
                <div className="flex flex-col gap-4">
                  <CodeBlock
                    code={steps.docker}
                    language="bash"
                    title="Any server with Docker"
                    shadow={false}
                  />
                  <p className="text-muted text-sm leading-relaxed">
                    Put it behind HTTPS (for example a reverse proxy with a certificate) and turn
                    off access logs for this service. Your relay URL is that HTTPS address.
                  </p>
                </div>
              ),
            },
          ]}
        />
      </Part>

      <Part n={4} title="Paste your relay URL">
        <Field
          label="Relay URL"
          htmlFor={relayId}
          error={relayError}
          hint="Leave empty to run without AI. Only the address goes here, never the key."
        >
          <input
            id={relayId}
            type="url"
            inputMode="url"
            value={relayUrl}
            onChange={onRelayUrl}
            placeholder="https://signpostcare-relay.your-clinic.workers.dev"
            aria-invalid={!!relayError}
            className={inputClass}
          />
        </Field>
        {healthUrl ? (
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href={healthUrl} external variant="secondary" size="sm">
              <Icon name="ExternalLink" size={15} /> Check that it is running
            </ButtonLink>
            <span className="text-muted text-sm">
              You should see <code className={mono}>&quot;ok&quot;: true</code>.
            </span>
          </div>
        ) : null}
      </Part>
    </>
  );
}
