# Contributing to SignpostCare

Thanks for your interest in improving SignpostCare. This guide covers setup, conventions, and how
to contribute code and clinical content. By participating you agree to the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Ground rules

The product rules in [AGENTS.md](AGENTS.md) are non-negotiable. In short:

- **No identifiers, ever.** No free text, contact details, dates of birth, ZIP codes or uploads.
- **Store nothing.** No storage of answers, no server database, no analytics on answers.
- **Never call an AI provider from the browser.** AI goes only through the clinic's relay, and
  the bot must work fully without one.
- **Navigation, not diagnosis.** Outcomes say which specialty and how soon. No treatment advice.
- **Red flags first.** Emergencies are a deterministic hard stop that nothing can override.
- **Never emit events with health data to the host page.**
- **Wording.** Use "care navigation" and "designed to collect no personal identifiers". Do not
  use the banned terms listed in AGENTS.md.
- **Accessible.** WCAG 2.2 AA, keyboard and screen reader, reduced motion and 3D off.
- **Never commit secrets or real patient information**, including in tests and screenshots.

## Getting started

```bash
git clone https://github.com/drmedhealth/signpostcare.git
cd signpostcare
npm install          # also installs the Husky pre-commit hook
npm run dev
```

Node.js 22.12 or newer is required.

## Before you open a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The pre-commit hook runs ESLint and Prettier on staged files. CI runs the same checks, plus an
optional Playwright smoke run (`npm run test:e2e`).

## Contributing a pack (clinical content)

1. Open a **New specialty pack** issue. It asks for scope, red flags, outcomes and the published
   guidelines you will use, and optionally a **credentialed clinician reviewer**.
2. Follow the [pack authoring guide](docs/packs.md). Wrap the pack with `withEmergencyScreen()`,
   register it in `src/core/packs/index.ts`, and start it as `review.status: "draft"`.
3. Add TriageBench vignettes for every emergency and urgent red flag.
4. When the pack is complete, every outcome and red flag is backed by the guidelines in
   `review.sources`, and TriageBench passes, maintainers may set it to `released` ("Ready to
   use").
5. A named reviewer may review the exact version in the pull request. Only then may `review` be
   set to `clinician-reviewed` with `reviewers` and `reviewedOn`.
6. Any later change to questions, scores, red flags, outcomes or routing bumps `version`; a
   clinician sign-off then no longer applies until the new version is re-reviewed.

Maintainers will not merge a pack marked reviewed without a verifiable reviewer.

## Project conventions

- **Structure:** see the layout table in [AGENTS.md](AGENTS.md). Portal UI lives in `src/app`
  and `src/components`; pure helpers in `src/lib` with tests next to them.
- **Types:** TypeScript strict with `noUncheckedIndexedAccess`; no `any`, no non-null `!`,
  inline type imports.
- **Styling:** Tailwind with the design tokens in `src/app/globals.css`. Check light and dark.
- **3D:** load canvases with `next/dynamic({ ssr: false })`, respect reduced motion and the
  quality setting, and keep the 2D fallback working.
- **Comments** explain why, not what. Prettier, 100 columns.

## Commit messages

We loosely follow [Conventional Commits](https://www.conventionalcommits.org/), for example
`feat(packs): add sleep medicine pack` or `fix(studio): escape clinic name in snippet`.

## Pull requests

1. Fork the repo and branch from `main`.
2. Keep each PR focused, with tests for new logic.
3. Fill in the PR template, including light and dark screenshots for UI changes.
4. Add an entry under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) for user-facing changes.

## Reporting bugs and safety issues

Use the issue templates. For a pack that under-triages or uses diagnostic wording, include the pack
id, version and the synthetic answers that reproduce it. Security issues go through private
reporting: see [SECURITY.md](SECURITY.md).
