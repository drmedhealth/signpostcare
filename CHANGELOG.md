# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/). Pack content has its own per-pack `version`.

## [Unreleased]

### Changed

- Renamed from CareCompass to SignpostCare (site https://signpostcare.com, element
  `<signpost-care>`, widget `signpostcare.js`, relay `signpostcare-relay`).
- Portal redesign in the "Paper & Ink" style shared with InstantKnowledgeBot: warm paper light
  theme by default (ink dark theme one click away), Space Grotesk and JetBrains Mono, one yellow
  accent used as a fill, hard offset shadows and plain-language copy. The heavy 3D hero backdrop
  is gone; the home page shows the real bot in a framed card.
- Home page: a clear headline and two calls to action, "How it works" in three steps, a grid of
  all 20 specialties (every card opens its bot, no "coming soon"), and privacy, safety and FAQ
  sections.
- Bot gallery and bot pages: simple cards with "Try it" and "Get embed code", a quiet
  "Ready to use · version" badge, and a facts panel with an honest line about reviewing the
  questions before going live. Status filters only appear when packs differ.
- The Studio is now a setup wizard: 1. choose bots, 2. style (clinic info only), 3. optional AI,
  with Bring Your Own Key explained plainly and copy-ready relay commands for Cloudflare, Render
  and Docker (Anthropic Claude, OpenAI or any OpenAI-compatible provider), then copy your code.
  The portal never asks for an API key.
- New review status `released` ("Ready to use"): complete, guideline-sourced and tested against
  TriageBench. `clinician-reviewed` means a named clinician signed off that version, and `draft`
  means community work in progress. Docs, templates and the safety page explain all three.
- Restyled Open Graph image, icons, header and footer.

### Added

- 12 new packs, for 20 bundled bots covering 20 specialties: digestion, brain and nerves,
  urology, women's health, mental health, child health, lungs and breathing, diabetes and
  hormones, allergy, dental, urgent care, and "ER or urgent care?".

### 0.1.0 (first release, in progress)

#### Added

- Pack format (zod schema) for anonymous, multiple-choice care-navigation bots.
- Deterministic engine: red flags checked after every answer, emergency hard stop, scoring,
  routing and a clinician summary.
- Bundled packs: general front door, dermatology, weight
  management, orthopedics, cardiology, ENT, eye care and sleep medicine, each with a shared
  emergency screen.
- TriageBench vignettes that fail CI on under-triage.
- `<CareBot>` UI with a 3D companion, 2D fallback, keyboard and screen-reader support.
- Embeddable `<signpost-care>` widget (Shadow DOM) configured by script `data-*` attributes.
- Optional stateless, no-log relay (Cloudflare Worker) for the clinic's own AI key.
- Portal: animated landing page with 3D hero, bot catalog with search and filters, per-bot pages
  with facts and embed code, the clinic Studio (live preview, snippets, install guides,
  checklist), safety, developers, privacy, terms and support pages, Cmd/Ctrl+K palette, light and
  dark themes.
- Static deployment on Render with strict security headers and CSP.
