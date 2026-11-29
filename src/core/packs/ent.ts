import type { Pack } from "../schema";
import { SPECIALTIES } from "../specialties";
import { EMERGENCY_SCREEN_SOURCE, withEmergencyScreen } from "./shared";

export const entPack: Pack = withEmergencyScreen({
  schema: 1,
  id: "ent",
  version: "1.0.0",
  title: "Ear, nose & throat",
  specialty: "ent",
  tagline: "Ears, sinuses, throat, voice, dizziness or a neck lump: find the right care.",
  audience: "any",
  icon: "Ear",
  accent: SPECIALTIES.ent.color,
  demographics: [],
  review: {
    status: "clinician-reviewed",
    reviewers: [{ name: "Dr. Nilesh Panchal", credentials: "MBBS, MPH, DrPH" }],
    reviewedOn: "2026-11-29",
    sources: [
      EMERGENCY_SCREEN_SOURCE,
      { title: "AAO-HNS Clinical Practice Guideline: Sudden Hearing Loss (Update), 2019" },
      { title: "AAO-HNS Clinical Practice Guideline: Hoarseness (Dysphonia) (Update), 2018" },
      { title: "AAO-HNS Clinical Practice Guideline: Evaluation of the Neck Mass in Adults, 2017" },
      { title: "AAO-HNS Clinical Practice Guideline: Adult Sinusitis (Update), 2015" },
      { title: "NICE CKS: Sore throat - acute; Epistaxis (nosebleeds)" },
    ],
  },
  questions: [
    {
      id: "ent-airway",
      prompt: "Are you having any of these right now?",
      kind: "multi",
      options: [
        { id: "drooling", label: "Can't swallow your own spit, or drooling" },
        { id: "noisy-breathing", label: "Noisy or high-pitched breathing" },
        {
          id: "neck-swelling-fever",
          label: "Fast-growing swelling in the neck or under the jaw, with fever",
        },
        {
          id: "cant-open-mouth",
          label: "Can't open your mouth fully, or a muffled 'hot potato' voice",
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "ent-area",
      prompt: "What is the main problem?",
      kind: "single",
      display: "cards",
      options: [
        {
          id: "ear",
          label: "Ear pain, discharge or blocked ear",
          score: { "ent-routine": 1, "primary-care": 2 },
        },
        { id: "hearing", label: "Hearing loss", score: { "ent-routine": 3 } },
        { id: "ringing", label: "Ringing or buzzing in the ears", score: { "ent-routine": 3 } },
        {
          id: "nose-sinus",
          label: "Blocked nose, sinus pain or pressure",
          score: { "ent-routine": 1, "primary-care": 2 },
        },
        { id: "nosebleed", label: "Nosebleeds", score: { "ent-routine": 2 } },
        { id: "throat", label: "Sore throat or trouble swallowing", score: { "primary-care": 2 } },
        { id: "voice", label: "Hoarse voice or voice change", score: { "ent-routine": 3 } },
        { id: "neck-lump", label: "A lump in the neck", score: { "ent-soon": 3 } },
        {
          id: "dizzy",
          label: "Dizziness or spinning",
          score: { "ent-routine": 2, "primary-care": 1 },
        },
        { id: "snoring", label: "Snoring", score: { "ent-routine": 2 } },
      ],
    },
    {
      id: "hearing-sudden",
      prompt: "Did the hearing loss come on suddenly, over 3 days or less?",
      kind: "single",
      showIf: { q: "ent-area", is: "hearing" },
      options: [
        { id: "sudden", label: "Yes, suddenly" },
        { id: "gradual", label: "No, slowly over months or years" },
        { id: "not-sure", label: "I'm not sure" },
      ],
    },
    {
      id: "ear-signs",
      prompt: "Do you have any of these with your ear?",
      kind: "multi",
      showIf: { q: "ent-area", is: "ear" },
      options: [
        { id: "behind-ear", label: "Red, painful swelling behind the ear, pushing the ear out" },
        { id: "face-weak", label: "Weakness on one side of the face" },
        { id: "discharge", label: "Fluid or pus coming out", score: { "ent-soon": 1 } },
        { id: "pain", label: "Ear pain" },
        { id: "blocked", label: "Feels blocked or full" },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "nose-signs",
      prompt: "Do you have any of these?",
      kind: "multi",
      showIf: { q: "ent-area", any: ["nose-sinus", "nosebleed"] },
      options: [
        { id: "eye-swelling", label: "Swelling or redness around the eye, or vision changes" },
        { id: "bleed-20min", label: "A nosebleed that won't stop after 20 minutes of pressure" },
        { id: "blood-thinner", label: "I take a blood thinner" },
        {
          id: "over-10-days",
          label: "Blocked nose or sinus pain for more than 10 days",
          score: { "ent-routine": 2 },
        },
        {
          id: "one-side",
          label: "Blocked or bleeding on one side only, over weeks",
          score: { "ent-soon": 2 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "throat-signs",
      prompt: "Do you have any of these?",
      kind: "multi",
      showIf: { q: "ent-area", any: ["throat", "voice"] },
      options: [
        {
          id: "hoarse-3-weeks",
          label: "Hoarse voice for more than 3 weeks",
          score: { "ent-soon": 2 },
        },
        {
          id: "food-sticks",
          label: "Food gets stuck, or it hurts to swallow, for weeks",
          score: { "ent-soon": 2 },
        },
        { id: "coughing-blood", label: "Coughing or spitting up blood", score: { "ent-soon": 2 } },
        {
          id: "fever-tonsils",
          label: "Fever with very sore throat or swollen tonsils",
          score: { "primary-care": 2 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "lump-detail",
      prompt: "Tell us about the neck lump.",
      kind: "single",
      showIf: { q: "ent-area", is: "neck-lump" },
      options: [
        {
          id: "with-cold",
          label: "Appeared with a cold or sore throat in the last 2 weeks",
          score: { "primary-care": 4 },
        },
        { id: "over-2-weeks", label: "Has been there more than 2 weeks", score: { "ent-soon": 2 } },
        { id: "growing", label: "Growing quickly", score: { "ent-soon": 2 } },
      ],
    },
    {
      id: "dizzy-signs",
      prompt: "With the dizziness, do you have any of these?",
      kind: "multi",
      showIf: { q: "ent-area", is: "dizzy" },
      options: [
        {
          id: "neuro",
          label: "New double vision, trouble walking, talking or swallowing, or a bad headache",
        },
        { id: "hearing-loss", label: "New hearing loss in one ear" },
        {
          id: "head-movement",
          label: "Spinning only for seconds when I move my head",
          score: { "ent-routine": 2 },
        },
        { id: "none", label: "None of these", exclusive: true },
      ],
    },
    {
      id: "ent-tobacco",
      prompt: "Do you smoke, vape or use tobacco now, or did you in the past?",
      kind: "single",
      options: [
        { id: "now", label: "Yes, now" },
        { id: "past", label: "In the past" },
        { id: "never", label: "Never" },
      ],
    },
    {
      id: "ent-duration",
      prompt: "How long has this been going on?",
      kind: "single",
      options: [
        { id: "days", label: "A few days" },
        { id: "weeks", label: "1 to 4 weeks" },
        { id: "months", label: "More than a month", score: { "ent-routine": 1 } },
      ],
    },
  ],
  redFlags: [
    {
      id: "ent-airway-emergency",
      when: { q: "ent-airway", any: ["drooling", "noisy-breathing"] },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Not being able to swallow spit, or noisy breathing, can mean the airway is narrowing. Call 911 now. Sit upright and stay calm.",
      clinicalLabel: "Drooling or stridor (airway compromise)",
    },
    {
      id: "ent-deep-neck",
      when: { q: "ent-airway", is: "neck-swelling-fever" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Fast-growing neck swelling with fever needs emergency care. Go to the nearest emergency room now.",
      clinicalLabel: "Rapid neck swelling with fever (deep neck infection)",
    },
    {
      id: "ent-orbital",
      when: { q: "nose-signs", is: "eye-swelling" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "Sinus problems with swelling around the eye or vision changes need care right away. Go to the emergency room now.",
      clinicalLabel: "Periorbital swelling / vision change with sinusitis",
    },
    {
      id: "ent-central-vertigo",
      when: { q: "dizzy-signs", is: "neuro" },
      level: "emergency",
      action: "call-911",
      title: "Call 911 now",
      message:
        "Dizziness with these signs can be a stroke. Call 911 now and note the time it started.",
      clinicalLabel: "Vertigo with neurological signs",
    },
    {
      id: "ent-nosebleed-uncontrolled",
      when: { q: "nose-signs", is: "bleed-20min" },
      level: "emergency",
      action: "go-to-er",
      title: "Go to the emergency room now",
      message:
        "A nosebleed that won't stop after 20 minutes of firm pressure needs care now. Sit up, lean forward, keep pinching the soft part of the nose, and go to the emergency room.",
      clinicalLabel: "Uncontrolled epistaxis >20 min",
    },
    {
      id: "ent-peritonsillar",
      when: { q: "ent-airway", is: "cant-open-mouth" },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Trouble opening your mouth or a muffled voice with a sore throat should be checked today. If breathing gets hard, call 911.",
      clinicalLabel: "Trismus or muffled voice",
    },
    {
      id: "ent-sudden-hearing",
      when: {
        anyOf: [
          { q: "hearing-sudden", any: ["sudden", "not-sure"] },
          { q: "dizzy-signs", is: "hearing-loss" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today or tomorrow",
      message:
        "Sudden hearing loss is time-sensitive. Try to be checked today, or within 1 to 2 days at most.",
      clinicalLabel: "Sudden hearing loss",
    },
    {
      id: "ent-mastoid-facial",
      when: { q: "ear-signs", any: ["behind-ear", "face-weak"] },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message: "Swelling behind the ear or weakness of the face should be checked today.",
      clinicalLabel: "Postauricular swelling or facial weakness with ear symptoms",
    },
    {
      id: "ent-bleed-anticoag",
      when: {
        allOf: [
          { q: "ent-area", is: "nosebleed" },
          { q: "nose-signs", is: "blood-thinner" },
        ],
      },
      level: "urgent",
      action: "urgent-care-today",
      title: "Be seen today",
      message:
        "Nosebleeds while taking a blood thinner should be checked today. Don't stop your medicine without advice.",
      clinicalLabel: "Epistaxis on anticoagulation",
    },
  ],
  outcomes: [
    {
      id: "ent-soon",
      specialty: "ent",
      urgency: "within-days",
      title: "See an ENT clinician soon",
      explanation:
        "Your answers suggest an ear, nose and throat team should check this soon, for example a lump, a long-lasting hoarse voice or trouble swallowing.",
      prepare: ["Note when it started and whether it is changing."],
    },
    {
      id: "ent-routine",
      specialty: "ent",
      urgency: "routine",
      title: "Book an ENT visit",
      explanation: "Your answers fit a regular ear, nose and throat appointment.",
      prepare: ["Bring any past hearing test results."],
    },
    {
      id: "ent-today",
      specialty: "urgent-care",
      urgency: "same-day",
      title: "Be seen today",
      explanation:
        "Your answers suggest this should be checked today at urgent care or a same-day clinic.",
    },
    {
      id: "primary-care",
      specialty: "primary-care",
      urgency: "routine",
      title: "See your primary care clinician",
      explanation:
        "Many ear, sinus and throat problems are best checked by primary care first. They can refer you to ENT if needed.",
    },
  ],
  routing: [
    {
      when: { q: "ent-airway", is: "cant-open-mouth" },
      outcome: "ent-today",
      reason: "Possible throat abscess signs.",
    },
    {
      when: { q: "hearing-sudden", any: ["sudden", "not-sure"] },
      outcome: "ent-soon",
      reason: "Sudden hearing loss needs prompt ENT review.",
    },
    {
      when: {
        allOf: [
          { q: "ent-tobacco", any: ["now", "past"] },
          {
            anyOf: [
              { q: "throat-signs", any: ["hoarse-3-weeks", "food-sticks", "coughing-blood"] },
              { q: "lump-detail", any: ["over-2-weeks", "growing"] },
            ],
          },
        ],
      },
      outcome: "ent-soon",
      urgencyAtLeast: "within-days",
      reason: "Tobacco use with persistent throat symptoms or neck lump.",
    },
    {
      when: { q: "throat-signs", is: "fever-tonsils" },
      urgencyAtLeast: "within-days",
      reason: "Fever with severe sore throat.",
    },
  ],
  fallbackOutcome: "primary-care",
});
