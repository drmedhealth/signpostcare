import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, PageShell, Prose } from "@/components/layout/PageShell";
import { REPO_URL, SECURITY_URL, docsUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "SignpostCare privacy notice: no accounts, no cookies, no analytics, no server database. Answers stay in memory in the browser tab.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PageShell narrow>
      <PageHero
        kicker="legal · privacy"
        title={
          <>
            Privacy: <mark className="cc-mark">nothing saved.</mark>
          </>
        }
      >
        Short version: SignpostCare is designed to collect no personal identifiers, stores nothing
        about your answers, and has no server of its own.
      </PageHero>
      <Prose>
        <p>
          <em>Last updated: unreleased (0.1.0).</em>
        </p>

        <h2>This website</h2>
        <ul>
          <li>
            The site is a set of static files. It has no accounts, no cookies, no analytics and no
            third-party scripts or fonts.
          </li>
          <li>
            Your hosting provider may keep standard access logs (IP address, time, page requested)
            for security and operations, as with any website. SignpostCare adds nothing to them.
          </li>
          <li>
            Two display preferences may be saved in your browser&apos;s local storage: colour theme
            and 3D avatar quality. They contain no health information and you can clear them in your
            browser settings.
          </li>
        </ul>

        <h2>The bots</h2>
        <ul>
          <li>
            You answer by tapping options. There are no text boxes, so there is nowhere to enter a
            name, email, phone number, address or date of birth.
          </li>
          <li>
            A bot may ask your age (90 and over is grouped as 90+), sex at birth, height or weight,
            only when that bot needs it.
          </li>
          <li>
            Answers live in memory in the browser tab. They are not written to cookies, local
            storage or any database, and they disappear when you close or reload the tab.
          </li>
          <li>
            On this website, the bots run in deterministic mode and send your answers nowhere.
          </li>
        </ul>

        <h2>Bots embedded on a clinic&apos;s website</h2>
        <p>
          When a clinic embeds SignpostCare, the clinic&apos;s own website and privacy notice also
          apply. The bot does not share your answers with the clinic&apos;s page or its analytics.
          If the clinic turned on optional AI wording, the bot sends a de-identified, banded task
          (for example age range and option labels, never exact values) to the clinic&apos;s own
          relay, which keeps no logs and does not pass your IP address to the AI provider. The
          clinic chooses the AI provider and is responsible for that relay.
        </p>
        <p>
          If you choose to download, print or copy the clinician summary, that copy is yours and is
          handled by your device.
        </p>

        <h2>Children</h2>
        <p>
          Some bots are written for parents and caregivers answering about a child. They are not
          meant to be used by children on their own.
        </p>

        <h2>Questions and security</h2>
        <p>
          The code is open source at{" "}
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            github.com/drmedhealth/signpostcare
          </a>
          , so these statements can be checked. Report security issues privately through{" "}
          <a href={SECURITY_URL} target="_blank" rel="noreferrer">
            GitHub security advisories
          </a>{" "}
          (see{" "}
          <a href={docsUrl("SECURITY.md")} target="_blank" rel="noreferrer">
            SECURITY.md
          </a>
          ). See also the <Link href="/safety">safety model</Link> and{" "}
          <Link href="/terms">terms</Link>.
        </p>
      </Prose>
    </PageShell>
  );
}
