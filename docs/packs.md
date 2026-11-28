# Pack authoring guide

A **pack** is one SignpostCare bot: an ordered list of multiple-choice questions, red-flag rules
that can stop the flow, and the navigation outcomes it can reach. Packs are plain, typed data so
clinicians can review them line by line and the community can contribute them by pull request.

The source of truth is the zod schema in [`src/core/schema.ts`](../src/core/schema.ts). This
guide explains every field, the rules the engine relies on, and walks through a worked example.

> [!IMPORTANT]
> Outcomes describe **where to go and how soon**. A pack must never name a condition the person
> "has", and must never suggest treatment, medicines or doses. New packs start as `draft`, become
> `released` when complete, guideline-sourced and passing TriageBench, and are marked
> `clinician-reviewed` only when a named clinician signs off on that exact version. See
> [safety.md](safety.md).

## Contents

- [How the engine uses a pack](#how-the-engine-uses-a-pack)
- [Top-level fields](#top-level-fields)
- [Demographics](#demographics)
- [Questions and options](#questions-and-options)
- [Conditions](#conditions)
- [Red flags](#red-flags)
- [Outcomes](#outcomes)
- [Routing rules](#routing-rules)
- [The shared emergency screen](#the-shared-emergency-screen)
- [Worked example](#worked-example)
- [TriageBench vignettes](#triagebench-vignettes)
- [Review and versioning](#review-and-versioning)
- [Checklist](#checklist)

## How the engine uses a pack

The engine ([`src/core/engine`](../src/core/engine)) is pure and deterministic: the same pack
and answers always give the same result. For each session it:

1. Asks the pack's `demographics` in order (only the ones listed).
2. Asks each question in order, skipping any whose `showIf` does not hold.
3. **After every answer**, checks `redFlags` in order. The first matching `emergency` flag stops
   the session immediately (hard stop; it cannot be dismissed into continuing). Matching
   `urgent` flags raise the final urgency floor to `same-day`.
4. When no questions remain, adds up option `score`s per outcome, applies `routing` rules in
   order, and falls back to `fallbackOutcome` if nothing scored.
5. Produces a navigation result (outcome, final urgency, rationale) and a clinician summary.

Urgency can only go **up** from an outcome's default: through urgent red flags or a routing
rule's `urgencyAtLeast`. `emergency` is only ever produced by a red flag.

## Top-level fields

| Field             | Type                                        | Notes                                                                                            |
| ----------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `schema`          | `1`                                         | Bump only on breaking format changes.                                                            |
| `id`              | kebab-case slug                             | Unique; used in URLs (`/bots/<id>`) and embed attributes (`data-packs`).                         |
| `version`         | semver `x.y.z`                              | Version of the clinical content. Shown in every clinician summary.                               |
| `title`           | string ≤ 60                                 | Patient-facing name, e.g. "Skin, hair & nails".                                                  |
| `specialty`       | one of `SPECIALTY_IDS`                      | The specialty this pack serves.                                                                  |
| `tagline`         | string ≤ 140                                | One line for cards and metadata.                                                                 |
| `audience`        | `adult` \| `caregiver-of-child` \| `any`    | Who answers. `caregiver-of-child` packs phrase questions about "your child".                     |
| `icon`            | lucide icon name                            | e.g. `ScanFace`. Prefer the specialty's icon in `src/core/specialties.ts`.                       |
| `accent`          | hex `#rrggbb`                               | Use `SPECIALTIES[<id>].color` unless there is a reason not to.                                   |
| `demographics`    | up to 4 of `age`, `sex`, `height`, `weight` | Only these are asked, in this order, before questions. Ask only what routing needs.              |
| `review`          | object                                      | Status, reviewers, review date and sources. See [Review and versioning](#review-and-versioning). |
| `questions`       | 1 to 40 questions                           | Asked in order; each may be skipped by `showIf`.                                                 |
| `redFlags`        | array                                       | Checked after every answer, in order.                                                            |
| `outcomes`        | at least 1                                  | Where the person can be sent.                                                                    |
| `routing`         | array                                       | Applied in order after scoring.                                                                  |
| `fallbackOutcome` | outcome id                                  | Used when no score is positive and no rule forces an outcome.                                    |

## Demographics

The only data that is not an option id. It is still picked from controls, never typed.

| Field    | Stored as                           | Notes                                                |
| -------- | ----------------------------------- | ---------------------------------------------------- |
| `age`    | whole years, 0 to 90                | 90 means "90 or older".                              |
| `sex`    | `female` \| `male` \| `undisclosed` | Sex at birth. "Prefer not to say" is always offered. |
| `height` | cm (40 to 250)                      | Shown in the person's preferred units.               |
| `weight` | kg (2 to 350)                       | Height + weight give BMI for `bmi` conditions.       |

If the relay is used, only bands leave the browser (age `30-44`, BMI `25-29.9`).

## Questions and options

```ts
{
  id: "skin-concern",               // kebab-case, unique in the pack
  prompt: "What is your main skin concern?", // ≤ 200, addressed to the person answering
  help: "Pick the one that bothers you most.", // optional, ≤ 280
  kind: "single",                   // "single" | "multi"
  display: "cards",                 // optional: "chips" | "cards" | "body-map" | "scale"
  showIf: { q: "age-group", is: "adult" }, // optional Condition
  options: [                        // 2 to 14 options
    {
      id: "mole",
      label: "A mole or spot that is new or changing", // ≤ 120
      hint: "Size, shape or colour",                    // optional, ≤ 160
      score: { "derm-soon": 3 },    // points added to outcomes when chosen
      icon: "ScanFace",             // optional lucide name
    },
    { id: "none", label: "None of these", exclusive: true }, // multi only: clears the others
  ],
}
```

Rules of thumb:

- Write prompts in plain language at about a 6th-grade reading level. One idea per question.
- Every `multi` question should end with an `exclusive` "None of these" option.
- Prefer a few well-chosen questions. Use `showIf` instead of asking everyone everything.
- `body-map` lets the UI render a body picker; option ids should be body regions (see
  [`src/core/bodyRegions.ts`](../src/core/bodyRegions.ts)).
- There is no free text, on purpose. Do not add "Other (please describe)".

## Conditions

A tiny JSON logic used by `showIf`, red flags and routing rules:

| Condition                | Matches when                                                            |
| ------------------------ | ----------------------------------------------------------------------- |
| `{ q, is }`              | Question `q` was answered with option `is`.                             |
| `{ q, any: [...] }`      | `q` includes at least one of the options.                               |
| `{ q, all: [...] }`      | `q` includes every listed option.                                       |
| `{ answered: q }`        | `q` has been answered at all.                                           |
| `{ age: { gte?, lt? } }` | Age in range (inclusive min, exclusive max). Unknown age never matches. |
| `{ sex }`                | Sex at birth equals the value.                                          |
| `{ bmi: { gte?, lt? } }` | BMI in range. Unknown BMI never matches.                                |
| `{ allOf: [...] }`       | Every sub-condition matches.                                            |
| `{ anyOf: [...] }`       | At least one sub-condition matches.                                     |
| `{ not: ... }`           | The sub-condition does not match.                                       |

Because unknown values never match, a red flag that depends on age should also be reachable
without age, or the pack should list `age` in `demographics`.

## Red flags

```ts
{
  id: "derm-spreading-redness-fever",
  when: { allOf: [{ q: "skin-concern", is: "infection" }, { q: "fever", is: "yes" }] },
  level: "urgent",                 // "emergency" = hard stop; "urgent" = same-day floor
  action: "urgent-care-today",     // call-911 | call-988 | poison-control | go-to-er | urgent-care-today
  title: "Get seen today",         // ≤ 120, calm and plain
  message: "Spreading redness with fever should be checked today…", // ≤ 400
  clinicalLabel: "Possible spreading skin infection with fever", // ≤ 120, for the clinician summary
}
```

- Order matters: the first matching **emergency** flag wins, so put the most time-critical
  actions (911) first.
- Emergency flags must use `call-911`, `call-988`, `poison-control` or `go-to-er`.
- `title` and `message` are shown to the person. They say what to do now, not what they have.
- `clinicalLabel` may use clinical shorthand; it appears only in the summary.

## Outcomes

```ts
{
  id: "derm-soon",
  specialty: "dermatology",
  urgency: "within-days",          // same-day | within-days | routine (never emergency)
  title: "See a dermatology clinician in the next few days",
  explanation: "Changes in a mole are worth a prompt look by a skin specialist…", // ≤ 600, no diagnosis
  prepare: ["Take a clear photo of the spot today so changes can be compared"],   // ≤ 8 items
  continueWith: "another-pack-id", // optional: offer a more specific pack next
}
```

## Routing rules

Applied in order after scoring. A rule can force an outcome (first matching `outcome` wins) and/or
raise urgency. Each needs a `reason`, shown in the clinician summary rationale.

```ts
{ when: { q: "duration", is: "over-3-months" }, urgencyAtLeast: "within-days", reason: "Long-standing problem" }
{ when: { age: { lt: 2 } }, outcome: "pediatrics-today", reason: "Infant under 2" }
```

## The shared emergency screen

Every bundled pack is wrapped with `withEmergencyScreen()` from
[`src/core/packs/shared.ts`](../src/core/packs/shared.ts). It prepends a universal "Right now, are
you having any of these?" question (chest pain, severe trouble breathing, stroke signs, thoughts
of self-harm, poisoning and more) and its emergency red flags, so no specialty flow can start
while someone has a time-critical problem. Add `EMERGENCY_SCREEN_SOURCE` to your sources.

## Worked example

A minimal sleep pack, in `src/core/packs/sleepExample.ts`:

```ts
import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const sleepExamplePack: Pack = withEmergencyScreen({
  schema: 1,
  id: "sleep-example",
  version: "0.1.0",
  title: "Sleep",
  specialty: "sleep-medicine",
  tagline: "Snoring, insomnia or daytime sleepiness: find out who to see and how soon.",
  audience: "adult",
  icon: "Moon",
  accent: SPECIALTIES["sleep-medicine"].color,
  demographics: ["age"],
  review: {
    status: "draft",
    reviewers: [],
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title: "AASM: Clinical guideline for diagnostic testing for adult obstructive sleep apnea",
      },
    ],
  },
  questions: [
    {
      id: "main-concern",
      prompt: "What bothers you most about your sleep?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "snoring",
          label: "Loud snoring or pauses in breathing",
          score: { "sleep-clinic": 3 },
        },
        {
          id: "insomnia",
          label: "Trouble falling or staying asleep",
          score: { "primary-care": 2 },
        },
        { id: "sleepy", label: "Very sleepy during the day", score: { "sleep-clinic": 2 } },
      ],
    },
    {
      id: "drowsy-driving",
      prompt: "Have you nearly fallen asleep while driving?",
      kind: "single",
      showIf: { q: "main-concern", any: ["snoring", "sleepy"] },
      options: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "duration",
      prompt: "How long has this been going on?",
      kind: "single",
      options: [
        { id: "weeks", label: "A few weeks" },
        { id: "months", label: "More than 3 months", score: { "sleep-clinic": 1 } },
      ],
    },
  ],
  redFlags: [
    {
      id: "sleep-drowsy-driving",
      when: { q: "drowsy-driving", is: "yes" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Please don't drive until you've been seen",
      message:
        "Nearly falling asleep at the wheel is a safety risk. Avoid driving and contact a clinician today to be seen soon.",
      clinicalLabel: "Near-miss drowsy driving",
    },
  ],
  outcomes: [
    {
      id: "sleep-clinic",
      specialty: "sleep-medicine",
      urgency: "within-days",
      title: "See a sleep medicine clinician",
      explanation:
        "Snoring with pauses in breathing or strong daytime sleepiness are best assessed by a sleep specialist, who may suggest a sleep study.",
      prepare: [
        "Ask a bed partner what they notice at night",
        "Note your usual bed and wake times",
      ],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "Start with a primary care clinician",
      explanation:
        "Trouble sleeping has many everyday causes. A primary care clinician can review them with you and refer you on if needed.",
    },
  ],
  routing: [
    {
      when: { allOf: [{ q: "main-concern", is: "snoring" }, { age: { gte: 65 } }] },
      urgencyAtLeast: "within-days",
      reason: "Breathing pauses reported, age 65 or over",
    },
  ],
  fallbackOutcome: "primary-care",
});
```

Then register it in [`src/core/packs/index.ts`](../src/core/packs/index.ts) (the router pack stays
first) and, if it should be reachable from the front door, add a route to it in the `general`
pack.

Walking through it: someone who picks "Loud snoring" scores 3 for `sleep-clinic`, is asked about
drowsy driving (because of `showIf`), and answering "Yes" fires the urgent red flag. The result is
"See a sleep medicine clinician" with urgency raised to **Today**, and the summary lists the red
flag and the rationale.

## TriageBench vignettes

Add synthetic vignettes to [`src/core/bench/vignettes.ts`](../src/core/bench/vignettes.ts) for
**every** emergency and urgent red flag, plus a few routine cases:

```ts
{
  id: "sleep-drowsy-driving",
  packId: "sleep-example",
  description: "Snorer who nearly fell asleep driving",
  demographics: { age: 48 },
  answers: { "main-concern": ["snoring"], "drowsy-driving": ["yes"] },
  expect: { minUrgency: "same-day", specialty: "sleep-medicine" },
}
```

`npm test` fails if any vignette is under-triaged (a missed emergency, or less urgent than
`minUrgency`). Unlisted questions default to "None of these" / "No".

## Review and versioning

```ts
review: {
  status: "clinician-reviewed",
  reviewers: [{ name: "Dr. Jane Doe", credentials: "MD, board-certified sleep medicine" }],
  reviewedOn: "2026-11-20",
  sources: [{ title: "AASM guideline …", url: "https://…" }],
}
```

- Statuses: `draft` ("Draft: work in progress"), `released` ("Ready to use") and
  `clinician-reviewed` ("Clinician reviewed"). New community packs start as `draft`.
- A pack moves to `released` when it is complete, every outcome and red flag is backed by the
  published guidelines in `review.sources`, and its TriageBench vignettes pass. Clinics still
  review a released pack before going live.
- Bump `version` for any change to questions, options, scores, red flags, outcomes or routing
  (patch for wording, minor for new questions or outcomes, major for restructuring).
- A pack becomes `clinician-reviewed` only when a named, credentialed reviewer signs off on that
  exact version in the pull request, with `reviewedOn` set. Changing the pack afterwards drops it
  back to `released` (or `draft` if incomplete) until it is reviewed again.

## Checklist

- [ ] Multiple choice only; no identifiers; demographics limited to what routing needs.
- [ ] Wrapped with `withEmergencyScreen()`; pack-specific red flags ordered most urgent first.
- [ ] Every outcome says where to go and how soon, with no diagnosis and no treatment.
- [ ] `fallbackOutcome` is a safe, general destination (usually primary care).
- [ ] Sources listed; `review.status` is `draft` until complete and passing TriageBench
      (`released`), and `clinician-reviewed` only with a named sign-off.
- [ ] TriageBench vignettes for every red flag; `npm test` passes.
- [ ] Registered in `src/core/packs/index.ts`; `npm run lint` and `npm run typecheck` pass.
