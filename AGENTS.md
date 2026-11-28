<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# SignpostCare: rules for contributors and coding agents

SignpostCare is one open-source portal of **anonymous, multiple-choice clinical intake and
care-navigation bots** for every specialty. Clinics embed it on their site with one script tag.
It tells a person **where to go and how soon** (specialty + urgency). It never diagnoses.

## Non-negotiable product rules

1. **No identifiers, ever.** No name, email, phone, DOB, address, ZIP, free-text box, file
   upload, or anything a person could type their identity into. Demographics are limited to
   age (capped: 90 means 90+), sex at birth, height, weight, and only when a pack lists them.
2. **Store nothing.** Session state lives in memory in the tab. No localStorage/IndexedDB/
   cookies for answers, no server database, no analytics events on answers. (A theme or 3D
   quality preference in localStorage is fine; it holds no health data.)
3. **Never talk to an AI provider from the browser.** AI calls go only to the clinic's relay
   (`/relay`), which hides the person's IP, keeps no logs and owns the prompts. The bot must
   work fully with no relay configured (deterministic mode).
4. **Navigation, not diagnosis.** Outcomes and AI text say which specialty and how urgent.
   Never "you have X", never treatment or dosing advice.
5. **Red flags first.** The deterministic red-flag engine decides emergencies. An emergency is a
   hard stop (911 / 988 / ER) that no AI output and no UI action can override or dismiss into
   continuing.
6. **Never emit events to the host page** (no `dataLayer`, no `postMessage` with answers, no
   bubbling custom events with health data), so clinic tracking pixels cannot see answers.
7. **Wording.** Never use "diagnose", "AI doctor", "FDA approved", "HIPAA compliant" in UI or
   docs. Say "care navigation", "designed to collect no personal identifiers".
8. **Accessible.** WCAG 2.2 AA. The 3D avatar is decorative; every interaction works by keyboard
   and screen reader, and with `quality: "off"` / `prefers-reduced-motion`.

## Layout

| Path                 | What                                                                 |
| -------------------- | -------------------------------------------------------------------- |
| `src/core/schema.ts` | Pack format (zod). Shared contract.                                  |
| `src/core/engine/`   | Pure deterministic engine (types.ts = contract).                     |
| `src/core/packs/`    | Bundled specialty packs + registry.                                  |
| `src/core/bench/`    | TriageBench vignettes: guards against under-triage.                  |
| `src/core/ai/`       | Relay protocol (protocol.ts = contract) + browser client.            |
| `src/three/`         | R3F scenes: companion avatar, hero.                                  |
| `src/bot/`           | Bot UI (`<CareBot config/>`), shared by portal and widget.           |
| `widget/`            | Vite build of the embeddable `<signpost-care>` element (Shadow DOM). |
| `src/app/`           | Next.js static portal (catalog, try-it, studio, safety, legal).      |
| `relay/`             | Stateless no-log relay (Cloudflare Worker) for the clinic's own key. |

## Code standards

TypeScript strict (`noUncheckedIndexedAccess`), no `any`, no non-null `!`, type-only imports
inline. `npm run lint`, `npm run typecheck`, `npm test` must pass with zero warnings. Prettier
(100 cols). Comments explain _why_. Tests next to code as `*.test.ts(x)`.
