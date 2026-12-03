# Clinical safety and privacy model

SignpostCare provides **general health information and care navigation**. It tells people when and
where to seek care. It does not give a diagnosis, does not recommend treatment, and does not replace a
clinician. This document describes how the software is built to stay inside that scope, and where
its limits are. It is a description of design intent, not a legal opinion or a guarantee.

## 1. Scope

| SignpostCare does                                                       | SignpostCare does not                             |
| ----------------------------------------------------------------------- | ------------------------------------------------- |
| Suggest a kind of clinician (specialty) and a time frame                | Name a condition the person has                   |
| Send people with red-flag answers to 911, 988, Poison Control or the ER | Suggest medicines, doses or self-treatment        |
| Produce a structured summary the person can bring to a visit            | Store, transmit or analyse answers on a server    |
| Explain why a destination fits, in plain language                       | Replace an examination or a clinician's judgement |

## 2. Data

**Collected (in memory, in the browser tab only):** multiple-choice option ids; and only when a
pack lists them, age (90+ grouped), sex at birth, height and weight. Answers are never written to
cookies, localStorage, IndexedDB or any server. Closing or reloading the tab ends the session.

**Never collected:** names, emails, phone numbers, addresses, ZIP codes, dates of birth, free
text, uploads, device identifiers, analytics events about answers.

**Host page isolation.** The embedded widget renders in Shadow DOM and never emits events,
`dataLayer` pushes or `postMessage`s with health data, so a clinic's tags cannot read answers.
Clinics are still asked not to run tracking pixels on pages that host the bot.

**Display preferences** (theme, 3D quality) may be stored in localStorage. They hold no health
data.

## 3. Red flags first

- Every bundled pack starts with a shared emergency screen (chest pain, severe breathing trouble,
  stroke signs, severe bleeding, anaphylaxis signs, seizure or confusion, thoughts of self-harm or
  harming others, poisoning) before any specialty question.
- The deterministic engine checks every pack's red flags **after every answer**, in order.
- An **emergency** match is a hard stop: the bot shows the action (call 911, call or text 988,
  call Poison Control, go to the ER). The screen cannot be dismissed back into the flow, and no AI
  output or UI setting can override it.
- An **urgent** match raises the final urgency to at least "Today" and lets the flow continue.
- Scoring and routing rules can only raise urgency, never lower it below a fired red flag.
- Quick-start chips are only a shortcut to picking a pack: they set the same pack the picker
  would, so the emergency screen still comes first. Clinic-question chips show the clinic's own
  plain-text answers (no health logic) and are not offered on the emergency screen.

## 4. TriageBench

[`src/core/bench`](../src/core/bench) holds synthetic clinical vignettes (no real patients) with
conservative expectations: whether an emergency must fire, the least urgent acceptable result,
and the expected specialty. The runner drives the real engine one step at a time.

`npm test` fails on any **under-triage**: a missed emergency, or a result less urgent than
expected. Specialty mismatches and over-triage are reported for review. Every new red flag must
come with at least one vignette.

## 5. Review status

- **`released` ("Ready to use")**: complete, built from the published guidelines listed in
  `review.sources`, and tested against TriageBench. Ready for clinics to deploy; each clinic
  reviews the questions before going live.
- **`clinician-reviewed` ("Clinician reviewed")**: a named, credentialed clinician reviewed this
  exact version, with sources and a review date.
- **`draft` ("Draft: work in progress")**: community work in progress, not ready for a clinic
  website. New community packs start here. Labelled in the UI.

Any change to questions, options, scores, red flags, outcomes or routing bumps the pack version.
A clinician sign-off covers only the version it names, so a changed pack drops back to `released`
(or `draft`, if incomplete) until it is reviewed again. Reviewers are listed publicly in the pack and
on its page. Proposals use the "New specialty pack" issue template, which requires reviewer
details and a verification link.

## 6. AI, only through the clinic's relay

- The browser never calls an AI provider.
- A clinic can deploy its own stateless relay ([`relay/`](../relay/README.md)) with its own key.
  It accepts three typed tasks (question localisation, outcome explanation, clinician narrative),
  owns the prompts, rejects unknown fields, keeps no logs and builds upstream requests from
  scratch so the person's IP is not forwarded.
- Only banded data leaves the browser: age band, BMI band, sex, option labels and pack titles.
- Model output is validated and can only change wording. It cannot change the specialty, the
  urgency or a red flag. If the relay is missing or fails, the deterministic text is used.

## 7. Accessibility

Target: WCAG 2.2 AA. Every interaction works with keyboard and screen reader, with
`prefers-reduced-motion`, and with 3D off. The 3D companion is decorative. Urgency is never
conveyed by colour alone.

## 8. Regulatory positioning

SignpostCare is intended as general health information and care navigation: it tells people when
and where to seek care, and does not give a diagnosis or recommend treatment. It has not been reviewed,
cleared or approved by any regulator. This positioning is a design goal that shapes the product
rules in [AGENTS.md](../AGENTS.md); it is not legal advice. Each clinic that deploys SignpostCare
decides whether it fits its own obligations and is responsible for its clinical use.

## 9. Limitations

- Multiple-choice questions cannot capture everything a clinician would ask or examine.
- Emergency numbers and resources are US-specific today.
- Translations may lag behind English pack content.
- People may answer inaccurately or for someone else; the bot leans toward more urgent care when
  unsure but cannot verify anything.
- "Ready to use" packs follow published guidelines and pass TriageBench, but are not signed off
  by a named clinician unless marked "Clinician reviewed". Each clinic reviews the questions
  before going live. Draft packs are work in progress.

## 10. Reporting a safety issue

If a pack under-triages, misroutes, or uses wording that suggests a diagnosis or treatment, open an
issue with the pack id, version and the answers that reproduce it (synthetic only, never real
patient details). For security vulnerabilities, see [SECURITY.md](../SECURITY.md).
