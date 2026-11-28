/** Small fictional packs for bot UI tests. Not clinical content. */
import type { Pack } from "@/core/schema";

const review: Pack["review"] = {
  status: "draft",
  reviewers: [],
  sources: [{ title: "Test fixture (not clinical content)" }],
};

export const fixturePack: Pack = {
  schema: 1,
  id: "fixture-one",
  version: "1.0.0",
  title: "Fixture clinic",
  specialty: "dermatology",
  tagline: "Test pack.",
  audience: "adult",
  icon: "ScanFace",
  accent: "#f472b6",
  demographics: ["age"],
  review,
  questions: [
    {
      id: "concern",
      prompt: "What brings you in?",
      kind: "single",
      display: "cards",
      options: [
        { id: "rash", label: "Itchy rash", icon: "ScanFace", score: { skin: 5 } },
        { id: "joint", label: "Sore joint", icon: "Bone", score: { ortho: 5 } },
        { id: "crushing-pain", label: "Crushing chest pressure" },
      ],
    },
    {
      id: "symptoms",
      prompt: "Which of these do you have?",
      kind: "multi",
      display: "chips",
      options: [
        { id: "itch", label: "Itching" },
        { id: "swelling", label: "Swelling" },
        { id: "fever", label: "Fever" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "severity",
      prompt: "How much does it bother you?",
      kind: "single",
      display: "scale",
      options: [
        { id: "s0", label: "0", hint: "Not at all" },
        { id: "s1", label: "1" },
        { id: "s2", label: "2" },
        { id: "s3", label: "3", hint: "A lot" },
      ],
    },
  ],
  redFlags: [
    {
      id: "chest",
      when: { q: "concern", is: "crushing-pain" },
      level: "emergency",
      action: "call-911",
      title: "Please call 911 now",
      message: "Crushing chest pressure needs emergency care right away.",
      clinicalLabel: "Crushing chest pressure",
    },
    {
      id: "fever-flag",
      when: { q: "symptoms", any: ["fever"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Get seen today",
      message: "With a fever, it is best to be seen today.",
      clinicalLabel: "Fever",
    },
  ],
  outcomes: [
    {
      id: "skin",
      specialty: "dermatology",
      urgency: "routine",
      title: "See a dermatology clinician",
      explanation: "Skin concerns are best looked at by a skin specialist.",
      prepare: ["Photos of the area"],
      continueWith: "fixture-two",
    },
    {
      id: "ortho",
      specialty: "orthopedics",
      urgency: "within-days",
      title: "See an orthopedics clinician",
      explanation: "Joint concerns are best looked at by a bone and joint specialist.",
    },
  ],
  routing: [],
  fallbackOutcome: "skin",
};

export const fixtureTwo: Pack = {
  schema: 1,
  id: "fixture-two",
  version: "1.0.0",
  title: "Second fixture",
  specialty: "orthopedics",
  tagline: "Another test pack.",
  audience: "adult",
  icon: "Bone",
  accent: "#fbbf24",
  demographics: ["age", "sex"],
  review,
  questions: [
    {
      id: "where",
      prompt: "Where does it hurt?",
      kind: "single",
      display: "body-map",
      options: [
        { id: "knee", label: "Knee" },
        { id: "shoulder", label: "Shoulder" },
        { id: "several-places", label: "Several places" },
      ],
    },
  ],
  redFlags: [],
  outcomes: [
    {
      id: "ortho",
      specialty: "orthopedics",
      urgency: "routine",
      title: "See an orthopedics clinician",
      explanation: "A bone and joint specialist can help.",
    },
  ],
  routing: [],
  fallbackOutcome: "ortho",
};

export const FIXTURE_PACKS = [fixturePack, fixtureTwo] as const;
export const lookupFixture = (id: string) => FIXTURE_PACKS.find((p) => p.id === id);
