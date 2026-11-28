import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, PageShell, Prose } from "@/components/layout/PageShell";
import { REPO_URL, docsUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "Terms for using and deploying SignpostCare: MIT licensed, provided as is, not medical advice, and clinic deployment responsibilities.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PageShell narrow>
      <PageHero kicker="legal · terms" title="Terms of use">
        Please read these terms before using SignpostCare or adding it to a website.
      </PageHero>
      <Prose>
        <p>
          <em>Last updated: unreleased (0.1.0).</em>
        </p>

        <h2 id="emergency">Emergencies</h2>
        <p>
          <strong>
            If you think you or someone else may be having a medical emergency, call 911 (or your
            local emergency number) now.
          </strong>{" "}
          For a mental health crisis in the US, call or text 988. Do not wait for, or rely on, a
          bot.
        </p>

        <h2 id="not-advice">Not medical advice</h2>
        <p>
          SignpostCare provides general health information and care navigation only. It suggests
          which kind of clinician to see and how soon. It does not give a diagnosis, does not
          recommend treatment, and is not a substitute for a qualified healthcare professional who
          can examine you and knows your history. It has not been reviewed, cleared or approved by
          any regulator. A bot marked “Ready to use” is complete, follows the published guidelines
          listed with it and is tested against TriageBench, but it has not been signed off by a
          named clinician unless it is marked “Clinician reviewed”. Bots marked “Draft” are work in
          progress.
        </p>

        <h2 id="license">License and warranty</h2>
        <p>
          SignpostCare is open-source software under the{" "}
          <a href={docsUrl("LICENSE")} target="_blank" rel="noreferrer">
            MIT License
          </a>
          . It is provided “as is”, without warranty of any kind, express or implied, including the
          warranties of merchantability, fitness for a particular purpose and non-infringement. In
          no event shall the authors or contributors be liable for any claim, damages or other
          liability arising from the software or its use.
        </p>

        <h2 id="clinics">Deploying SignpostCare on a clinic website</h2>
        <p>By embedding SignpostCare, the deploying organisation (“the clinic”) agrees that:</p>
        <ul>
          <li>
            The clinic decides to deploy it, chooses which bots to offer, and is responsible for its
            clinical use, including reviewing each bot&apos;s questions and sources before going
            live and checking that they fit its patients, services and local obligations.
          </li>
          <li>
            The clinic must not add tracking pixels, session replay, or analytics that could capture
            use of the bot on pages where the bot appears, and must not modify the bot to collect
            identifiers or hide its emergency guidance and disclaimers.
          </li>
          <li>
            If the clinic deploys a relay, it must keep its AI provider key secure (as a server
            secret, never in a web page), restrict the relay to its own origins, and is responsible
            for its choice of AI provider and that provider&apos;s terms.
          </li>
          <li>
            The clinic must serve pages that host the bot over HTTPS and keep them accessible.
          </li>
          <li>
            Booking links and phone numbers configured by the clinic are the clinic&apos;s
            responsibility.
          </li>
        </ul>

        <h2 id="contributions">Contributions</h2>
        <p>
          Contributions are accepted under the MIT License through{" "}
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
          . Clinical content is published only after review as described in the{" "}
          <Link href="/safety">safety model</Link>.
        </p>

        <h2 id="accessibility">Accessibility statement</h2>
        <p>
          We aim for WCAG 2.2 AA. Every bot works with a keyboard and screen reader, with reduced
          motion, and with the 3D avatar turned off. If something gets in your way, please open an
          issue on GitHub.
        </p>

        <h2 id="changes">Changes</h2>
        <p>
          These terms may change as the project evolves; changes are tracked in the public
          repository. See also the <Link href="/privacy">privacy notice</Link>.
        </p>
      </Prose>
    </PageShell>
  );
}
