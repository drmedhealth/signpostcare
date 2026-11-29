import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const ophthalmologyPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "ophthalmology",
  version: "1.0.0",
  title: "Eyes & vision",
  specialty: "ophthalmology",
  tagline: "Red eye, eye pain, blurry vision, flashes or floaters: see who to go to and how soon.",
  audience: "any",
  icon: "Eye",
  accent: SPECIALTIES.ophthalmology.color,
  demographics: ["age"],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      {
        title:
          "American Academy of Ophthalmology Preferred Practice Pattern: Posterior Vitreous Detachment, Retinal Breaks, and Lattice Degeneration",
      },
      { title: "American Academy of Ophthalmology Preferred Practice Pattern: Conjunctivitis" },
      {
        title:
          "American Academy of Ophthalmology Preferred Practice Pattern: Primary Angle-Closure Disease",
      },
      { title: "American Academy of Ophthalmology: Recommended eye exam frequency for adults" },
      { title: "NICE CKS: Red eye" },
    ],
  },
  questions: [
    {
      id: "eye-sudden",
      prompt: "Did any of these start suddenly?",
      kind: "multi",
      options: [
        { id: "vision-loss", label: "Sudden loss of vision in one or both eyes" },
        { id: "curtain", label: "A dark curtain or shadow over part of your vision" },
        { id: "flashes-floaters", label: "New flashes of light or a shower of new floaters" },
        { id: "double-vision", label: "Sudden double vision" },
        { id: "chemical", label: "A chemical splashed in the eye" },
        { id: "penetrating", label: "An injury from something sharp or flying at high speed" },
        {
          id: "pain-halos",
          label: "Severe eye pain with headache, nausea, or halos around lights",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "eye-concern",
      prompt: "What is your main eye concern?",
      kind: "single",
      display: "cards",
      options: [
        { id: "red", label: "Red eye", score: { "eye-soon": 1, "primary-care": 1 } },
        { id: "pain", label: "Eye pain", score: { "eye-soon": 3 } },
        {
          id: "blurry-gradual",
          label: "Blurry vision that came on slowly",
          score: { "eye-routine": 3 },
        },
        {
          id: "reading",
          label: "Trouble reading up close or needing new glasses",
          score: { "eye-routine": 4 },
        },
        { id: "itchy-watery", label: "Itchy or watery eyes", score: { "primary-care": 3 } },
        { id: "foreign-body", label: "Something in my eye", score: { "eye-today": 3 } },
        {
          id: "eyelid",
          label: "Eyelid bump or swelling",
          score: { "eye-routine": 2, "primary-care": 1 },
        },
        {
          id: "old-floaters",
          label: "Floaters I've had for a long time, unchanged",
          score: { "eye-routine": 3 },
        },
        {
          id: "checkup",
          label: "Routine eye exam or diabetes eye check",
          score: { "eye-routine": 4 },
        },
      ],
    },
    {
      id: "red-eye-signs",
      prompt: "Along with the red or painful eye, do you have any of these?",
      kind: "multi",
      showIf: { q: "eye-concern", any: ["red", "pain", "foreign-body"] },
      options: [
        { id: "light-hurts", label: "Bright light hurts the eye" },
        { id: "vision-blurry", label: "Vision is blurry and doesn't clear with blinking" },
        { id: "contacts", label: "I wear contact lenses" },
        { id: "white-spot", label: "A white spot on the colored part of the eye" },
        { id: "sticky", label: "Sticky or crusty discharge", score: { "primary-care": 2 } },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "eyelid-signs",
      prompt: "Tell us about the eyelid swelling.",
      kind: "single",
      showIf: { q: "eye-concern", is: "eyelid" },
      options: [
        { id: "hard-to-move", label: "Hard or painful to move the eye, or vision has changed" },
        { id: "red-swollen-fever", label: "Very red, swollen and painful, or with fever" },
        { id: "small-bump", label: "A small bump on the lid only", score: { "eye-routine": 1 } },
      ],
    },
    {
      id: "eye-which",
      prompt: "Which eye?",
      kind: "single",
      options: [
        { id: "one", label: "One eye" },
        { id: "both", label: "Both eyes" },
      ],
    },
    {
      id: "eye-history",
      prompt: "Do any of these apply to you?",
      kind: "multi",
      options: [
        { id: "recent-surgery", label: "Eye surgery or eye injection in the last month" },
        { id: "diabetes", label: "Diabetes" },
        { id: "glaucoma", label: "Glaucoma" },
        { id: "high-myopia", label: "Very nearsighted (strong glasses for distance)" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "eye-duration",
      prompt: "How long has this been going on?",
      kind: "single",
      options: [
        { id: "today", label: "Started today" },
        { id: "days", label: "A few days" },
        { id: "weeks", label: "Weeks or longer" },
      ],
    },
  ],
  redFlags: [
    {
      id: "eye-chemical",
      when: { q: "eye-sudden", is: "chemical" },
      level: "emergency",
      action: "go-to-er",
      title: "Rinse the eye now, then go to the emergency room",
      message:
        "Rinse the eye with clean running water for at least 15 minutes. Then go to the nearest emergency room. Call 911 if you can't get there safely.",
      clinicalLabel: "Chemical eye exposure",
    },
    {
      id: "eye-double-vision",
      when: { q: "eye-sudden", is: "double-vision" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Sudden double vision can be a sign of a stroke. Call 911 now and note the time it started.",
      clinicalLabel: "Sudden diplopia",
    },
    {
      id: "eye-vision-loss",
      when: { q: "eye-sudden", any: ["vision-loss", "curtain", "flashes-floaters"] },
      level: "emergency",
      action: "go-to-er",
      title: "Get emergency eye care now",
      message:
        "Sudden vision loss, a curtain or shadow, or new flashes and floaters need to be checked right away. Go to an emergency room or an emergency eye clinic now.",
      clinicalLabel: "Sudden vision loss, curtain, or new flashes/floaters",
    },
    {
      id: "eye-penetrating",
      when: { q: "eye-sudden", is: "penetrating" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Don't rub or press on the eye, and don't try to remove anything stuck in it. Go to the emergency room now.",
      clinicalLabel: "Possible penetrating eye injury",
    },
    {
      id: "eye-angle-closure",
      when: { q: "eye-sudden", is: "pain-halos" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Severe eye pain with headache, nausea or halos needs care right away. Go to an emergency room or emergency eye clinic now.",
      clinicalLabel: "Severe eye pain with halos/nausea",
    },
    {
      id: "eye-orbital",
      when: { q: "eyelid-signs", is: "hard-to-move" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Eyelid swelling with pain moving the eye or a change in vision needs emergency care. Go now.",
      clinicalLabel: "Painful/restricted eye movement or vision change with lid swelling",
    },
    {
      id: "eye-keratitis",
      when: {
        anyOf: [
          { q: "red-eye-signs", any: ["light-hurts", "vision-blurry", "white-spot"] },
          {
            allOf: [
              { q: "red-eye-signs", is: "contacts" },
              { q: "eye-concern", any: ["red", "pain"] },
            ],
          },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "See an eye doctor today",
      message:
        "A red or painful eye with light sensitivity, blurry vision, or contact lens use should be checked by an eye doctor today. Take out contact lenses.",
      clinicalLabel: "Red eye with photophobia, reduced vision, corneal spot or contact lens wear",
    },
    {
      id: "eye-periorbital",
      when: { q: "eyelid-signs", is: "red-swollen-fever" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "A very red, swollen, painful eyelid should be checked today.",
      clinicalLabel: "Possible periorbital cellulitis",
    },
    {
      id: "eye-post-surgery",
      when: {
        allOf: [
          { q: "eye-history", is: "recent-surgery" },
          { q: "eye-concern", any: ["red", "pain", "blurry-gradual"] },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Call your eye surgeon today",
      message:
        "Pain, redness or blurry vision after recent eye surgery or injection should be checked today. Call your eye surgeon's office.",
      clinicalLabel: "Symptoms after recent eye surgery/injection",
    },
  ],
  outcomes: [
    {
      id: "eye-today",
      specialty: "ophthalmology",
      urgency: "same-day",
      title: "See an eye doctor today",
      explanation:
        "Your answers suggest your eye should be checked today by an eye doctor or an urgent eye clinic.",
      prepare: [
        "Bring your glasses or contact lens case.",
        "Don't wear contact lenses until you are checked.",
      ],
    },
    {
      id: "eye-soon",
      specialty: "ophthalmology",
      urgency: "within-days",
      title: "See an eye care clinician within a few days",
      explanation: "Your answers suggest an eye doctor should check this soon.",
      prepare: ["Bring a list of your eye drops and medicines."],
    },
    {
      id: "eye-routine",
      specialty: "ophthalmology",
      urgency: "routine",
      title: "Book a routine eye exam",
      explanation: "Your answers fit a regular eye exam with an optometrist or ophthalmologist.",
      prepare: ["Bring your current glasses and any past eye exam records."],
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Itchy, watery or sticky eyes without pain or vision change are often checked first by primary care.",
    },
  ],
  routing: [
    {
      when: {
        allOf: [
          { q: "eye-concern", is: "pain" },
          { q: "eye-duration", is: "today" },
        ],
      },
      outcome: "eye-today",
      reason: "New eye pain today.",
    },
    {
      when: {
        allOf: [
          { q: "eye-concern", is: "red" },
          { q: "eye-which", is: "one" },
          { q: "red-eye-signs", is: "none" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "One red eye without other signs.",
    },
    {
      when: { allOf: [{ age: { gte: 60 } }, { q: "eye-concern", is: "blurry-gradual" }] },
      urgencyAtLeast: "within-days",
      reason: "Age 60 or older with changing vision.",
    },
    {
      when: {
        allOf: [
          { q: "eye-history", is: "high-myopia" },
          { q: "eye-concern", is: "old-floaters" },
        ],
      },
      urgencyAtLeast: "within-days",
      reason: "Floaters with high nearsightedness.",
    },
    {
      when: {
        allOf: [{ age: { lt: 8 } }, { q: "eye-concern", any: ["blurry-gradual", "reading"] }],
      },
      urgencyAtLeast: "within-days",
      reason: "Young child with a vision concern.",
    },
  ],
  fallbackOutcome: "eye-routine",
});
