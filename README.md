# SignpostCare

**Free intake & care-navigation bots for every specialty.** SignpostCare is an open-source portal
of anonymous, multiple-choice bots for 20 specialties. Patients tap a few answers and learn
**where to go and how soon**, with emergencies caught first. Anonymous, nothing saved. Clinics add
a bot to their website with **one line of code**.

> [!IMPORTANT]
> **Care navigation, not a diagnosis.** SignpostCare provides general health information and care
> navigation only. It is not medical advice, diagnosis or treatment, and it does not replace a
> clinician. Each clinic reviews a bot's questions before going live. **If this may be an
> emergency, call 911.**

**Live site:** <https://signpostcare.com>

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/drmedhealth/signpostcare)
[![CI](https://github.com/drmedhealth/signpostcare/actions/workflows/ci.yml/badge.svg)](https://github.com/drmedhealth/signpostcare/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-0e6e9e)

---

## Features

- **Every specialty, one front door.** A general router bot sends people to the right specialty
  pack, or clinics link straight to one.
- **Red flags first.** A deterministic engine checks emergency rules after every answer. An
  emergency is a hard stop (911, 988, Poison Control, ER) that nothing can dismiss.
- **Designed to collect no personal identifiers.** Multiple choice only: no names, emails, phone
  numbers, dates of birth or free text. Age 90+ is grouped.
- **Stores nothing.** Answers live in memory in the browser tab. No cookies, no analytics, no
  database, no SignpostCare server.
- **Works without AI.** Routing, red flags and the clinician summary are fully deterministic.
- **Bring your own key, safely.** Optional warmer wording through the clinic's own no-log relay;
  the browser never talks to an AI provider.
- **One-tag embed.** A `<signpost-care>` custom element in Shadow DOM, configured in the Studio:
  packs, clinic name, brand colour, theme, layout, language, booking link, phone and relay.
- **TriageBench.** 365 synthetic patient vignettes run in CI and fail the build on any
  under-triage.
- **Friendly chat design.** Questions arrive as chat bubbles with large tap-to-answer cards, in a
  cheerful yellow, blue and pink look with light and dark themes. An optional 3D companion falls
  back to 2D. Also: a Ctrl/Cmd+K command palette, WCAG 2.2 AA, keyboard and screen-reader
  support, reduced-motion support and mobile layouts.

## How it works

**For patients**

1. Open the bot on the clinic's website.
2. Answer the safety check first: "Right now, are you having chest pain, trouble breathing…?"
   A yes stops the bot and shows the right emergency action.
3. Tap answers to a few simple questions. There is nowhere to type.
4. Get a clear result: which kind of care, how soon (emergency now, today, within a few days or
   routine), why, and what to bring.
5. Optionally show the clinician summary at the visit, or print it.

**For clinics**

1. **Pick bots** in the [Studio](https://signpostcare.com/studio): all 20, or only the
   specialties you see.
2. **Style it:** clinic name, brand colour, booking link and phone number.
3. **Paste one line** on any site (WordPress, Wix, Squarespace, Webflow or plain HTML).
4. **Optional:** deploy the relay with your own AI key (see
   [Bring your own key](#bring-your-own-key-relay)).

No account, no fee and no AI key are needed.

## 20 specialty bots

A front-door **"Where should I go?"** bot routes people to the right specialty bot:

> Primary care · Cardiology · Dermatology · Orthopedics · Gastroenterology · Neurology ·
> Ear, nose & throat · Eye care · Dental · Urology · Women's health · Mental health · Pediatrics ·
> Lungs & breathing · Diabetes & hormones · Allergy · Sleep · Weight management · Urgent care ·
> ER or urgent care?

Every bot is **v1.0.0, "Clinician reviewed" by Dr. Nilesh Panchal (MBBS, MPH, DrPH)**: built from
the published guidelines cited in each pack and tested against TriageBench. High-risk areas get extra safeguards: for example, fever in a
baby under 3 months goes to the ER, pregnancy warning signs go to labor and delivery or the ER,
and thoughts of self-harm go straight to 988. See [Packs](#packs) for the full catalogue and
review status.

## What AI adds (optional)

| Without a key (default)                      | With the clinic's relay and key                |
| -------------------------------------------- | ---------------------------------------------- |
| All questions, red flags and routing         | Same: AI never decides routing or emergencies  |
| Result: where to go, how soon, what to bring | Friendlier wording and "questions to ask"      |
| English                                      | Translation into es, hi, fr, de, pt, ar and zh |
| Structured clinician summary                 | Plus a short written note for the clinician    |

If the relay is missing or fails, the bot carries on without AI.

## Quick embed

Configure a bot in the **[Studio](https://signpostcare.com/studio)**, or paste this before
`</body>`:

```html
<script
  src="https://signpostcare.com/widget/signpostcare.js"
  data-packs="all"
  data-clinic-name="Riverside Family Clinic"
  data-brand-color="#0e6e9e"
  async
></script>
```

Inline instead of a floating bubble:

```html
<script src="https://signpostcare.com/widget/signpostcare.js" async></script>
<signpost-care packs="dermatology" start-pack="dermatology" layout="inline"></signpost-care>
```

| Attribute (`data-` on the script) | Values                                                      |
| --------------------------------- | ----------------------------------------------------------- |
| `packs`                           | `all` or comma-separated pack ids                           |
| `start-pack`                      | pack id to open directly                                    |
| `clinic-name`                     | shown in the header; never sent anywhere                    |
| `brand-color`                     | `#rrggbb` (chrome only; urgency colours never change)       |
| `theme`                           | `auto` \| `light` \| `dark`                                 |
| `layout`                          | `floating` \| `inline`                                      |
| `position`                        | `bottom-right` \| `bottom-left`                             |
| `quality`                         | `auto` \| `high` \| `low` \| `off`                          |
| `locale`                          | `en` `es` `hi` `fr` `de` `pt` `ar` `zh`                     |
| `booking-url`                     | https link; placeholders `{specialty}` `{urgency}` `{pack}` |
| `clinic-phone`                    | adds a "Call us" button                                     |
| `telehealth-url`                  | video-visit page; same placeholders as `booking-url`        |
| `contact-url`                     | your own call-back / contact form page; same placeholders   |
| `urgent-care-url`                 | urgent care finder (default: an OpenStreetMap search)       |
| `relay-url`                       | your relay (optional)                                       |
| `quick-starts`                    | pack ids for one-tap topic chips, in order; `none` = off    |
| `faqs`                            | JSON `[{"q":"…","a":"…"}]`, up to 8 clinic Q&A chips        |

**Next steps on the result.** The result card turns these links into buttons ordered by
urgency: same-day results put "Call the clinic" and "Find urgent care" first; routine results put
online booking, then video visits, first. Every link opens your page in a new tab and carries at
most `{specialty}` `{urgency}` `{pack}`, never answers. The bot never collects contact details
(a call-back request happens on your own form). Emergencies stay a hard stop with no booking.
The result also offers a "What to bring" checklist and "Show at front desk": a large summary
with a QR code of the same text, built in the browser (no network), printable as a PDF.

**Start-screen chips.** Without `quick-starts`, the welcome message offers six common topics from
the packs you enabled (a child chip only if `pediatrics` is on). A topic chip works once the
consent box is ticked and opens the pack exactly like the picker, so the safety check still comes
first. `faqs` adds "Clinic questions" chips (welcome, picker and the header menu) for things like
hours, parking or insurance. Questions are capped at 80 characters and answers at 400, control
characters are stripped and the text is shown as plain text (never HTML). They are hidden on the
emergency screen. In HTML, write the JSON inside a double-quoted attribute with `"` as `&quot;`
(the Studio does this for you):

<!-- prettier-ignore -->
```html
<signpost-care
  quick-starts="dermatology,pediatrics,orthopedics"
  faqs="[{&quot;q&quot;:&quot;What are your hours?&quot;,&quot;a&quot;:&quot;Mon to Fri 8am to 6pm.&quot;}]"
></signpost-care>
```

Install guides for WordPress, Wix, Squarespace, Webflow, Shopify and plain HTML are in the Studio.

## Privacy model

| Data                          | Where it goes                                                      |
| ----------------------------- | ------------------------------------------------------------------ |
| Multiple-choice answers       | Memory in the tab only. Never stored, never sent to the host page. |
| Age, sex, height, weight      | Only if a pack asks; memory only. Relay sees bands (e.g. `30-44`). |
| Theme / 3D quality preference | localStorage on the device (no health data).                       |
| Anything else                 | Not collected. There is nowhere to type it.                        |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Person's browser (in-memory session)"]
    UI["CareBot UI<br/>(portal or &lt;signpost-care&gt; widget)"]
    Engine["Deterministic engine<br/>red flags → scoring → routing"]
    Packs[("Specialty packs<br/>(versioned data)")]
    UI <--> Engine
    Engine --- Packs
  end
  Relay["Clinic relay (optional)<br/>clinic's key · no logs · hides IP"]
  AI["AI provider"]
  UI -- "typed task, banded data,<br/>no identifiers" --> Relay
  Relay -- "owns prompts" --> AI
  Bench["TriageBench (CI)"] -. "fails on under-triage" .-> Packs
```

| Path                 | What                                                       |
| -------------------- | ---------------------------------------------------------- |
| `src/core/schema.ts` | Pack format (zod).                                         |
| `src/core/engine/`   | Pure deterministic engine.                                 |
| `src/core/packs/`    | Bundled specialty packs and registry.                      |
| `src/core/bench/`    | TriageBench vignettes.                                     |
| `src/bot/`           | Bot UI (`<CareBot config/>`), shared by portal and widget. |
| `src/three/`         | 3D companion and hero scenes.                              |
| `widget/`            | Vite build of the embeddable `<signpost-care>` element.    |
| `src/app/`           | Next.js static portal (catalog, Studio, safety, legal).    |
| `relay/`             | Stateless no-log relay (Cloudflare Worker).                |

## Bring your own key (relay)

The relay is optional. It holds the clinic's provider key as a server secret, accepts only three
typed tasks (question localisation, outcome explanation, clinician narrative), owns the prompts,
keeps no logs, and never forwards the person's IP. AI output can only change wording, never the
specialty, urgency or a red flag. Deploy it with the guide in [relay/README.md](relay/README.md),
then paste its URL into step 3 of the setup wizard (`/studio`), which shows copy-ready commands
for Cloudflare Workers, Render and Docker with Anthropic Claude, OpenAI or any OpenAI-compatible
provider. The portal never asks for an API key.

## Packs

20 bots cover 20 specialties, with the general router as the front door for primary care:

| Pack                        | Specialty         | Audience             |
| --------------------------- | ----------------- | -------------------- |
| Where should I go? (router) | Primary care      | Anyone               |
| Skin, hair & nails          | Dermatology       | Anyone               |
| Weight management           | Weight management | Adults               |
| Bones, joints & muscles     | Orthopedics       | Anyone               |
| Heart & blood pressure      | Cardiology        | Adults               |
| Digestion & stomach         | Gastroenterology  | Adults               |
| Brain & nerves              | Neurology         | Adults               |
| Ear, nose & throat          | ENT               | Anyone               |
| Eyes & vision               | Eye care          | Anyone               |
| Teeth & mouth               | Dental            | Anyone               |
| Bladder, kidney & prostate  | Urology           | Adults               |
| Women's health              | OB/GYN            | Adults               |
| Mental health               | Mental health     | Adults               |
| Child health                | Pediatrics        | Parents & caregivers |
| Lungs & breathing           | Pulmonology       | Adults               |
| Diabetes & hormones         | Endocrinology     | Adults               |
| Allergy                     | Allergy           | Adults               |
| Sleep                       | Sleep medicine    | Adults               |
| Urgent care                 | Urgent care       | Anyone               |
| ER or urgent care?          | Emergency         | Anyone               |

Every pack has one of three review statuses, shown on its card and page:

- **`released` ("Ready to use")**: complete, built from the published guidelines listed with it,
  and tested against TriageBench. Ready to deploy; each clinic reviews the questions before going
  live.
- **`clinician-reviewed` ("Clinician reviewed")**: a named clinician signed off on that exact
  version.
- **`draft` ("Draft")**: community work in progress. New community packs start here.

All bundled packs are currently **released**. The live catalog with versions, sources and any
reviewers is at [/bots](https://signpostcare.com/bots). To add one, read the
[pack authoring guide](docs/packs.md) and open a
[New specialty pack](https://github.com/drmedhealth/signpostcare/issues/new?template=new_specialty_pack.yml)
issue.

## TriageBench

Synthetic vignettes in `src/core/bench` drive the real engine step by step. `npm test` fails if
any emergency is missed or any result is less urgent than expected. See
[docs/safety.md](docs/safety.md).

## Development

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/drmedhealth/signpostcare.git
cd signpostcare
npm install
npm run dev
```

| Script              | What it does                            |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Portal at http://localhost:3000         |
| `npm run build`     | Widget bundle + static export to `out/` |
| `npm run preview`   | Serve `out/` locally                    |
| `npm run lint`      | ESLint, zero warnings                   |
| `npm run typecheck` | TypeScript (strict)                     |
| `npm test`          | Vitest: engine, packs, TriageBench, UI  |
| `npm run test:e2e`  | Playwright smoke tests against `out/`   |
| `npm run format`    | Prettier                                |

Copy `.env.example` to `.env.local` to change `NEXT_PUBLIC_SITE_URL`.

## Deploy

### Render

[`render.yaml`](render.yaml) deploys the portal as a static site with strict security headers, a
CSP, long-lived caching for hashed assets, and cross-origin headers for `/widget/*` so clinic
sites can load the embed. Set `NEXT_PUBLIC_SITE_URL` to your domain (it is baked into canonical
URLs and the snippets the Studio generates).

### Anywhere else

`out/` is plain static files. Any static host works. Copy the headers from `render.yaml`, and make
sure `/widget/*` sends `Access-Control-Allow-Origin: *` and
`Cross-Origin-Resource-Policy: cross-origin`.

## Contributing

Contributions are welcome, especially clinicians willing to review packs. Please read
[CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md) (product rules) and our
[Code of Conduct](CODE_OF_CONDUCT.md). For security issues, see [SECURITY.md](SECURITY.md). Bugs
and ideas: [open an issue](https://github.com/drmedhealth/signpostcare/issues/new/choose).

## Support the project

SignpostCare is free and open source, for patients and clinics. If it helps you, donations help
cover hosting, clinician review and development time. Thank you!

- [GitHub Sponsors](https://github.com/sponsors/drmedhealth)
- [Ko-fi](https://ko-fi.com/drnileshlp)
- [Buy Me a Coffee](https://buymeacoffee.com/drnileshlp)
- **Bitcoin (BTC, native SegWit bc1):** `bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t`
- **Ethereum (ETH, Ethereum mainnet only):** `0xDaE66ac4dB7FF14EE7ceEEBaAa6d5a916fB30E0d`

> [!WARNING]
> Only send to the addresses shown on the official site or the official GitHub repo
> (github.com/drmedhealth/signpostcare). Forks may change them.

QR codes are on the [support page](https://signpostcare.com/support). Starring the repo, reviewing
packs, reporting bugs and contributing help too.

## Credits

- Developed by **Dr. Nilesh Panchal**.
- Icons by [Lucide](https://lucide.dev) (ISC).

## License

[MIT](LICENSE). Provided as is, without warranty of any kind. Not medical advice.
