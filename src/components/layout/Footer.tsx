import Link from "next/link";
import { GitHubIcon, Icon } from "@/components/ui/Icon";
import { LEGAL_NAV, PRIMARY_NAV } from "@/lib/nav";
import {
  DISCLAIMER,
  NEW_ISSUE_URL,
  NEW_PACK_URL,
  REPO_URL,
  SITE_TAGLINE,
  docsUrl,
} from "@/lib/site";
import { Logo } from "./Logo";
import { QualityToggle } from "./QualityToggle";
import { ThemeToggle } from "./ThemeToggle";

const colLink =
  "text-muted hover:text-fg w-fit font-medium decoration-accent decoration-2 underline-offset-4 hover:underline";
const bottomLink =
  "hover:text-fg underline-offset-4 decoration-accent decoration-2 hover:underline";

const RESOURCES = [
  { href: docsUrl("docs/packs.md"), label: "Pack format" },
  { href: docsUrl("docs/safety.md"), label: "Safety model" },
  { href: docsUrl("relay/README.md"), label: "Deploy the AI relay" },
  { href: NEW_PACK_URL, label: "Propose a pack" },
] as const;

/** Column headings rotate the brand colours (contrast-safe text tokens). */
function FooterHeading({ children, tone }: { children: string; tone: string }) {
  return (
    <p className={`${tone} font-mono text-xs font-semibold tracking-wider uppercase`}>{children}</p>
  );
}

export function Footer() {
  return (
    <footer className="border-line bg-bg mt-24 border-t">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div
          role="note"
          aria-label="Medical disclaimer"
          className="border-fg bg-surface mb-12 flex gap-4 rounded-2xl border-2 p-4 sm:items-center sm:p-5"
        >
          <span className="bg-emergency text-bg grid h-10 w-10 shrink-0 place-items-center rounded-xl">
            <Icon name="Siren" size={19} strokeWidth={2.2} />
          </span>
          <p className="text-fg text-[15px] leading-relaxed font-medium">{DISCLAIMER}</p>
        </div>

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.7fr_0.9fr_1fr]">
          <div className="flex flex-col gap-4">
            <Logo />
            <p className="text-muted max-w-xs leading-relaxed">
              {SITE_TAGLINE} Anonymous, nothing saved, free and open source.
            </p>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-fg hover:text-muted inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold"
            >
              <GitHubIcon size={17} />
              drmedhealth/signpostcare
            </a>
          </div>

          <nav aria-label="Product" className="flex flex-col gap-3">
            <FooterHeading tone="text-accent-2">Product</FooterHeading>
            {PRIMARY_NAV.map((item) => (
              <Link key={item.href} href={item.href} className={colLink}>
                {item.label}
              </Link>
            ))}
            <Link href="/support" className={colLink}>
              Support
            </Link>
          </nav>

          <nav aria-label="Resources" className="flex flex-col gap-3">
            <FooterHeading tone="text-blue-text">Resources</FooterHeading>
            {RESOURCES.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={colLink}
              >
                {item.label}
              </a>
            ))}
            {LEGAL_NAV.map((item) => (
              <Link key={item.href} href={item.href} className={colLink}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-col gap-3">
            <FooterHeading tone="text-pink-text">Display</FooterHeading>
            <ThemeToggle showLabel className="w-fit" />
            <p className="text-muted pt-2 text-sm leading-relaxed">
              3D avatar. Choose Off for a flat 2D version. Saved on this device only.
            </p>
            <QualityToggle />
          </div>
        </div>

        <div className="border-line mt-12 flex flex-col gap-3 border-t pt-6">
          <nav
            aria-label="Footer"
            className="text-muted flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs"
          >
            <a className={bottomLink} href={REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a className={bottomLink} href={REPO_URL} target="_blank" rel="noreferrer">
              ⭐ Star on GitHub
            </a>
            <a className={bottomLink} href={NEW_ISSUE_URL} target="_blank" rel="noreferrer">
              Report an issue
            </a>
            <Link className={bottomLink} href="/privacy">
              Privacy
            </Link>
            <Link className={bottomLink} href="/terms">
              Terms
            </Link>
            <Link className={bottomLink} href="/support">
              Support
            </Link>
          </nav>
          <div className="text-muted flex flex-col gap-2 font-mono text-xs sm:flex-row sm:justify-between">
            <p>
              Developed by <span className="text-fg font-semibold">Dr. Nilesh Panchal</span> · Open
              source · MIT
            </p>
            <p>No cookies · No analytics · Answers stay in the tab</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
