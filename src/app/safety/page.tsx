import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, PageShell, Prose, Toc } from "@/components/layout/PageShell";
import { REVIEW_LABEL, REVIEW_MEANING, packTotals } from "@/lib/packs";
import { NEW_PACK_URL, docsUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Clinical safety & privacy",
  description:
    "How SignpostCare handles clinical safety and privacy: what it collects, what it never collects, the red-flag engine and hard stop, TriageBench, clinician review and the optional no-log relay.",
  alternates: { canonical: "/safety" },
};

const COLLECTED: Array<[string, string, string]> = [
  [
    "Multiple-choice answers",
    "Option ids from the pack, e.g. “Itching: yes”",
    "In memory in the tab; gone when it closes",
  ],
  ["Age", "Whole years; 90 and over is recorded as 90+", "Only if the pack asks; in memory"],
  ["Sex at birth", "Female, male, or prefer not to say", "Only if the pack asks; in memory"],
  ["Height and weight", "Picked from ranges to compute BMI", "Only if the pack asks; in memory"],
  [
    "Display preferences",
    "Theme and 3D avatar quality",
    "localStorage on the device; no health data",
  ],
];

const NEVER = [
  "Names, email addresses, phone numbers or postal addresses",
  "Date of birth, ZIP code, or any free-text field",
  "File or photo uploads",
  "Cookies, analytics or tracking events about answers",
  "Accounts, logins or a server-side database",
];

export default function SafetyPage() {
  const totals = packTotals();
  return (
    <PageShell narrow>
      <PageHero
        kicker="safety & privacy"
        title={
          <>
            Cautious by design. <mark className="cc-mark">Plain about limits.</mark>
          </>
        }
      >
        SignpostCare is general health information and care navigation. It tells people when and
        where to seek care. It does not give a diagnosis or recommend treatment. This page explains
        how that is enforced and where its limits are.
      </PageHero>
      <Toc
        items={[
          ["collect", "What we collect"],
          ["never", "What we never collect"],
          ["red-flags", "Red flags and the hard stop"],
          ["triagebench", "TriageBench"],
          ["status", "Bot status: ready, reviewed, draft"],
          ["positioning", "Regulatory positioning"],
          ["relay", "The optional relay"],
          ["limits", "Limitations"],
        ]}
      />
      <Prose>
        <h2 id="collect">What we collect</h2>
        <p>
          Everything a person enters is picked, not typed. The session lives in memory in the
          browser tab. There is no SignpostCare server and no database.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Form</th>
              <th scope="col">Where it lives</th>
            </tr>
          </thead>
          <tbody>
            {COLLECTED.map(([what, form, where]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>{form}</td>
                <td>{where}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 id="never">What we never collect</h2>
        <ul>
          {NEVER.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <p>
          The bot is designed to collect no personal identifiers. It never sends events, data-layer
          pushes or messages with answers to the page that hosts it, so a clinic&apos;s analytics
          scripts cannot read them.
        </p>

        <h2 id="red-flags">Red flags and the hard stop</h2>
        <p>
          Each pack lists red-flag rules written as plain data. A deterministic engine checks them
          after every answer, before any scoring and before any AI is involved.
        </p>
        <ul>
          <li>
            <strong>Emergency</strong> rules stop the flow immediately and show a clear action: call
            911, call or text 988, call Poison Control, or go to the nearest emergency department.
            This screen cannot be dismissed into continuing, and no AI output can change it.
          </li>
          <li>
            <strong>Urgent</strong> rules raise the final urgency to at least “today” and let the
            flow continue.
          </li>
          <li>
            Scoring and routing can only <em>raise</em> urgency from a pack&apos;s defaults, never
            lower it below a fired red flag.
          </li>
        </ul>

        <h2 id="triagebench">TriageBench</h2>
        <p>
          TriageBench is a set of written clinical vignettes with the expected safe answer (for
          example, “sudden worst headache of life” must reach emergency). It runs against every pack
          in continuous integration. A change that under-triages any emergency vignette fails the
          build.
        </p>

        <h2 id="status">Bot status: ready, reviewed, draft</h2>
        <p>Every bot carries one of three statuses, shown on its card, its page and its summary:</p>
        <ul>
          <li>
            <strong>{REVIEW_LABEL.released}</strong> (<code>released</code>):{" "}
            {REVIEW_MEANING.released}
          </li>
          <li>
            <strong>{REVIEW_LABEL["clinician-reviewed"]}</strong> (<code>clinician-reviewed</code>):{" "}
            {REVIEW_MEANING["clinician-reviewed"]} The reviewer&apos;s name, credentials and review
            date are listed with the bot.
          </li>
          <li>
            <strong>Draft</strong> (<code>draft</code>): {REVIEW_MEANING.draft} New community packs
            always start here.
          </li>
        </ul>
        <p>
          Any change to questions, red flags or routing bumps the bot&apos;s version. A clinician
          sign-off covers only the version it names.
          {totals.packs > 0
            ? ` Today ${totals.released} of ${totals.packs} bundled bots are “${REVIEW_LABEL.released}” and ${totals.reviewed} ${totals.reviewed === 1 ? "is" : "are"} clinician reviewed.`
            : null}{" "}
          Clinicians who want to help can{" "}
          <a href={NEW_PACK_URL} target="_blank" rel="noreferrer">
            volunteer as a reviewer or propose a pack
          </a>
          .
        </p>
        <p>
          <strong>Before going live,</strong> each clinic tries the bots it offers and reviews their
          questions and sources. The clinic decides whether a bot fits its patients and services.
        </p>

        <h2 id="positioning">Regulatory positioning, in plain words</h2>
        <p>
          SignpostCare provides general health information and care navigation. It tells people when
          and where to seek care. It does not give a diagnosis, does not recommend treatment or
          doses, and does not replace a clinician. Its outcomes name a kind of clinician and a time
          frame, never a condition. It has not been reviewed, cleared or approved by any regulator.
        </p>
        <p>
          This is a description of intent, not a legal opinion. Each clinic that deploys
          SignpostCare decides whether it fits its own obligations and is responsible for its
          clinical use.
        </p>

        <h2 id="relay">The optional relay</h2>
        <p>
          The browser never talks to an AI provider. If a clinic wants warmer wording, it deploys
          its own small relay with its own key (Bring Your Own Key: Anthropic Claude, OpenAI or any
          OpenAI-compatible provider). The key lives only in the relay as a secret, never in a web
          page. The relay accepts only a few typed tasks with banded data (age range, BMI range and
          option labels), owns the prompts, keeps no logs and does not forward the person&apos;s IP
          address. Model output is validated and can only rephrase; it cannot change the specialty,
          the urgency or a red flag. See the{" "}
          <a href={docsUrl("relay/README.md")} target="_blank" rel="noreferrer">
            relay README
          </a>
          .
        </p>

        <h2 id="limits">Limitations</h2>
        <ul>
          <li>Multiple-choice questions cannot capture everything a clinician would ask.</li>
          <li>
            Packs are written for adults or for caregivers of children as labelled, and for US
            emergency numbers today.
          </li>
          <li>Translations of pack content may lag behind English.</li>
          <li>
            A person can answer inaccurately. The bot errs toward more urgent care when unsure, but
            it cannot examine anyone.
          </li>
          <li>When in doubt, people should contact a clinician, and in an emergency call 911.</li>
        </ul>
        <p>
          Read the full write-up in{" "}
          <a href={docsUrl("docs/safety.md")} target="_blank" rel="noreferrer">
            docs/safety.md
          </a>{" "}
          or see the <Link href="/privacy">privacy notice</Link>.
        </p>
      </Prose>
    </PageShell>
  );
}
