import type { Metadata } from "next";
import QRCode from "qrcode";
import { PageHero, PageShell } from "@/components/layout/PageShell";
import { buttonClass } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CodeBlock";
import { GitHubIcon, Icon } from "@/components/ui/Icon";
import { PRODUCTION_URL, REPO_URL } from "@/lib/site";
import { SUPPORT, supportButtons } from "@/lib/support";

export const metadata: Metadata = {
  title: "Support the project",
  description:
    "SignpostCare is free and open source. Donations help cover hosting, clinician review and development.",
  alternates: { canonical: "/support" },
};

/** QR codes are rendered at build time as plain SVG with solid colours (no network, no JS). */
function qrSvg(value: string): Promise<string> {
  return QRCode.toString(value, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}

const CRYPTO = [
  {
    id: "btc",
    name: "Bitcoin (BTC)",
    address: SUPPORT.btc,
    uri: `bitcoin:${SUPPORT.btc}`,
    note: "Native SegWit (bc1) address. Send only BTC on the Bitcoin network.",
  },
  {
    id: "eth",
    name: "Ethereum (ETH)",
    address: SUPPORT.eth,
    uri: `ethereum:${SUPPORT.eth}`,
    note: "Send on Ethereum mainnet only.",
  },
] as const;

export default async function SupportPage() {
  const codes = await Promise.all(CRYPTO.map((c) => qrSvg(c.address)));
  const domain = new URL(PRODUCTION_URL).host;
  return (
    <PageShell narrow>
      <PageHero
        kicker="support the project"
        title={
          <>
            Support <mark className="cc-mark">SignpostCare</mark>
          </>
        }
      >
        SignpostCare is free and always will be, for patients and for clinics. If it helps you or
        your clinic, a donation helps cover hosting, clinician review of packs and development time.
        Thank you, whatever you decide.
      </PageHero>
      <div className="flex max-w-3xl flex-col gap-6">
        <section aria-labelledby="give-title" className="cc-frame p-6 sm:p-7">
          <h2 id="give-title" className="text-fg mb-1 flex items-center gap-3 text-2xl font-bold">
            <span className="cc-tile h-10 w-10">
              <Icon name="HeartHandshake" size={20} />
            </span>
            One-off or monthly
          </h2>
          <p className="text-muted mt-2 mb-5">Pick whichever is easiest for you.</p>
          <ul className="flex flex-wrap gap-3">
            {supportButtons().map((b) => (
              <li key={b.id}>
                <a
                  href={b.href}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass("primary", "md")}
                >
                  {b.label}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div
          role="note"
          className="border-sameday bg-sameday-soft text-fg flex gap-3 rounded-2xl border-2 p-4 text-sm"
        >
          <Icon name="TriangleAlert" size={20} className="text-sameday mt-0.5 shrink-0" />
          <p>
            Only send to the addresses shown on the official site ({domain}) or the official GitHub
            repo ({REPO_URL.replace("https://", "")}). Forks may change them.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {CRYPTO.map((c, i) => (
            <section
              key={c.id}
              aria-labelledby={`${c.id}-title`}
              className="cc-card flex flex-col gap-3 p-6"
            >
              <h2 id={`${c.id}-title`} className="text-fg text-lg font-bold">
                {c.name}
              </h2>
              <a
                href={c.uri}
                role="img"
                aria-label={`QR code for the ${c.name} address`}
                className="border-fg mx-auto block w-48 rounded-xl border-2 bg-white p-1"
                // Trusted: SVG generated at build time by `qrcode` from a pinned constant.
                dangerouslySetInnerHTML={{ __html: codes[i] ?? "" }}
              />
              <code className="bg-surface-2 text-fg block rounded-lg p-2 font-mono text-xs break-all select-all">
                {c.address}
              </code>
              <p className="text-muted text-xs">{c.note}</p>
              <CopyButton
                text={c.address}
                label="Copy address"
                toastText={`${c.name} address copied`}
                className="w-fit"
              />
            </section>
          ))}
        </div>

        <p className="text-muted">
          Other ways to help:{" "}
          <a
            className="cc-link inline-flex items-center gap-1"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            <GitHubIcon size={14} /> star the project on GitHub
          </a>
          , review a pack if you are a clinician, report bugs, or contribute code and translations.
        </p>
      </div>
    </PageShell>
  );
}
